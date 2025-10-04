######################################
## AWS ECS
######################################
data "aws_caller_identity" "current" {}


resource "aws_ecs_cluster" "main" {
  name = var.cluster_name

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Name        = var.cluster_name
    Environment = var.environment
    Terraform   = "Yes"
  }
}

resource "aws_cloudwatch_log_group" "main-cw-lg" {
  name              = "/ecs/${var.cluster_name}-task"
  retention_in_days = var.logs_retention_in_days

  tags = {
    Name        = "${var.cluster_name}-task"
    Environment = var.environment
  }
}

############ Service Task Definition ###########################
resource "aws_iam_role" "main-ecs-task-def-iam-role" {
  assume_role_policy = jsonencode({
    "Version" : "2008-10-17", "Statement" : [
      {
        "Action" : "sts:AssumeRole", "Principal" : {
          "Service" : "ecs-tasks.amazonaws.com"
        }, "Effect" : "Allow"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "main-ecs-task-def-iam-role-policy" {
  role       = aws_iam_role.main-ecs-task-def-iam-role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}
resource "aws_iam_role_policy" "main-ecs-task-def-secret-manager-policy" {
  name = "main_ecs_task_secret_manager_policy"
  role = aws_iam_role.main-ecs-task-def-iam-role.id

  policy = jsonencode({
    "Version" : "2012-10-17",
    "Statement" : [
      {
        "Effect" : "Allow",
        "Action" : [
          "secretsmanager:GetResourcePolicy",
          "secretsmanager:GetSecretValue",
          "secretsmanager:DescribeSecret",
          "secretsmanager:ListSecretVersionIds"
        ],
        "Resource" : "*"
      },
      {
        "Effect" : "Allow",
        "Action" : "secretsmanager:ListSecrets",
        "Resource" : "*"
      }
    ]
  })
}

resource "aws_iam_role_policy" "dynamodb_access_policy" {
  name = "dynamodb_access_policy"
  role = aws_iam_role.main-ecs-task-def-iam-role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:Scan"
        ]
        Resource = "arn:aws:dynamodb:${var.region}:${data.aws_caller_identity.current.account_id}:table/*"
      }
    ]
  })
}

resource "aws_ecs_task_definition" "main-ecs-task-def" {
  container_definitions = jsonencode([
    {
      name : var.app_name, image : "${var.ecr_repository_url}:latest", essential : true, cpu : var.fargate_cpu,
      memory : var.fargate_memory, networkMode : "awsvpc", logConfiguration : {
        "logDriver" : "awslogs", "options" : {
          "awslogs-group" : aws_cloudwatch_log_group.main-cw-lg.name
          "awslogs-region" : var.region, "awslogs-stream-prefix" : "ecs-logs"
        }
        }, portMappings : concat(
        [
          {
            "protocol" : "tcp"
            "containerPort" : var.app_port, "hostPort" : var.app_port,
          }
          ], var.node_exporter_port != null ? [
          {
            "protocol" : "tcp",
            "containerPort" : var.node_exporter_port, "hostPort" : var.node_exporter_port,
          }
        ] : []
      ),
      environment : [
        for name, value in var.environment_variables : {
          name  = name,
          value = value
        }
      ],
      secrets : [
        for secret_name, secret_arn in var.secrets : {
          name      = secret_name,
          valueFrom = secret_arn
        }
      ]
    }
  ])
  cpu                      = var.fargate_cpu
  execution_role_arn       = aws_iam_role.main-ecs-task-def-iam-role.arn
  task_role_arn            = var.task_role_arn != null ? var.task_role_arn : null
  family                   = var.family
  memory                   = var.fargate_memory
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]

  depends_on = [
    aws_ecs_cluster.main,
  ]

  tags = {
    Name        = "${var.cluster_name}-ecstask"
    Environment = var.environment
  }

}

# ECS API Service
resource "aws_ecs_service" "main-ecs-service" {
  name                               = var.ecs_service_name
  cluster                            = aws_ecs_cluster.main.id
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200
  desired_count                      = 1
  enable_ecs_managed_tags            = false
  health_check_grace_period_seconds  = var.enable_ssl ? var.health_check_grace_period_seconds : 0
  launch_type                        = "FARGATE"
  platform_version                   = "1.4.0"
  scheduling_strategy                = "REPLICA"
  task_definition                    = aws_ecs_task_definition.main-ecs-task-def.arn

  dynamic "load_balancer" {
    for_each = var.enable_ssl ? [1] : []
    content {
      container_name   = var.app_name
      container_port   = var.app_port
      target_group_arn = var.target_group_arn
    }
  }
  network_configuration {
    assign_public_ip = var.enable_ssl ? false : true
    security_groups  = var.security_group_ids
    subnets          = var.private_subnet_ids
  }

  depends_on = [
    aws_ecs_cluster.main, aws_ecs_task_definition.main-ecs-task-def
  ]

  tags = {
    Name        = "${var.cluster_name}-ecs-service"
    Environment = var.environment
    Terraform   = "Yes"
  }
}

# ECS AutoScaling
resource "aws_appautoscaling_target" "ecs_target" {
  count              = var.enable_auto_scaling ? 1 : 0
  max_capacity       = var.max_capacity
  min_capacity       = var.min_capacity
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.main-ecs-service.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}
resource "aws_appautoscaling_policy" "ecs_policy_memory" {
  count              = var.enable_auto_scaling ? 1 : 0
  name               = "memory-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.ecs_target[count.index].resource_id
  scalable_dimension = aws_appautoscaling_target.ecs_target[count.index].scalable_dimension
  service_namespace  = aws_appautoscaling_target.ecs_target[count.index].service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageMemoryUtilization"
    }

    target_value       = 80
    scale_in_cooldown  = 300
    scale_out_cooldown = 300
  }
}
resource "aws_appautoscaling_policy" "ecs_policy_cpu" {
  count              = var.enable_auto_scaling ? 1 : 0
  name               = "cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.ecs_target[count.index].resource_id
  scalable_dimension = aws_appautoscaling_target.ecs_target[count.index].scalable_dimension
  service_namespace  = aws_appautoscaling_target.ecs_target[count.index].service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }

    target_value       = 60
    scale_in_cooldown  = 300
    scale_out_cooldown = 300
  }
}