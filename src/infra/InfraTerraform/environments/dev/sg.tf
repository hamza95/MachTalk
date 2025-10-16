# # AWS Load Balancer Security Group
# resource "aws_security_group" "alb" {
#   name = "${var.name}-${var.environment}-sg-alb"
# 
#   vpc_id     = module.network.vpc_id
#   depends_on = [module.network]
# 
#   ingress {
#     protocol         = "tcp"
#     from_port        = 80
#     to_port          = 80
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
# 
#   ingress {
#     protocol         = "tcp"
#     from_port        = 443
#     to_port          = 443
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
# 
#   egress {
#     protocol         = "-1"
#     from_port        = 0
#     to_port          = 0
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
# 
#   tags = {
#     Name        = "${var.name}-${var.environment}-sg-alb"
#     Environment = var.environment
#     Terraform   = "Yes"
#   }
# }
# 
# # /envs/dev/sg.tf
# # ECS Tasks Security Group (Enhanced for IoT and MSK)
# resource "aws_security_group" "ecs_tasks" {
#   name       = "${var.name}-${var.environment}-sg-task"
#   vpc_id     = module.network.vpc_id
#   depends_on = [module.network]
# 
#   # Existing ingress rules (keep as-is)
#   ingress {
#     description      = "Allow all TCP from anywhere"
#     from_port        = 0
#     to_port          = 65535
#     protocol         = "tcp"
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
# 
#   ingress {
#     protocol         = "tcp"
#     from_port        = local.app_port
#     to_port          = local.app_port
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
# 
#   ingress {
#     description = "RDS"
#     from_port   = 5432
#     to_port     = 5432
#     protocol    = "tcp"
#     cidr_blocks = ["0.0.0.0/0"]
#   }
# 
#   ingress {
#     description = "ElastiCache"
#     from_port   = 6379
#     to_port     = 6379
#     protocol    = "tcp"
#     cidr_blocks = ["0.0.0.0/0"]
#   }
# 
#   # General egress rule (allows all outbound traffic)
#   egress {
#     protocol         = "-1"
#     from_port        = 0
#     to_port          = 0
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
# 
#   tags = {
#     Name        = "${var.name}-${var.environment}-sg-task"
#     Environment = var.environment
#     Component   = "ECS-Tasks"
#     Terraform   = "Yes"
#   }
# }
# 
# # Security Group for EKS Cluster
# resource "aws_security_group" "cluster_sg" {
#   name       = "${var.name}-${var.environment}-eks-sg"
#   vpc_id     = module.network.vpc_id
#   depends_on = [module.network]
# 
#   ingress {
# 
#     description      = "HTTPS from allowed CIDRs"
#     from_port        = 443
#     to_port          = 443
#     protocol         = "tcp"
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
#   ingress {
#     description      = "Allow all TCP from anywhere"
#     from_port        = 0
#     to_port          = 65535
#     protocol         = "tcp"
#     cidr_blocks      = ["0.0.0.0/0"]
#     ipv6_cidr_blocks = ["::/0"]
#   }
#   ingress {
#     description = "RDS"
#     from_port   = 5432
#     to_port     = 5432
#     protocol    = "tcp"
#     cidr_blocks = ["0.0.0.0/0"]
#   }
#   egress {
#     from_port   = 0
#     to_port     = 0
#     protocol    = "-1"
#     cidr_blocks = ["0.0.0.0/0"]
#   }
# 
#   tags = {
#     Name        = "${var.name}-${var.environment}-eks-sg"
#     Environment = var.environment
#     Terraform   = "Yes"
#   }
# }
# 
# # MongoDB/DocumentDB Security Group
# resource "aws_security_group" "mongodb" {
#   count       = var.enable_mongodb ? 1 : 0
#   name        = "${var.name}-${var.environment}-sg-mongodb"
#   description = "Security group for MongoDB/DocumentDB"
#   vpc_id      = module.network.vpc_id
# 
#   ingress {
#     description = "MongoDB from VPC"
#     from_port   = 27017
#     to_port     = 27017
#     protocol    = "tcp"
#     cidr_blocks = [module.network.vpc_cidr_block]
#   }
# 
#   egress {
#     description = "All outbound traffic"
#     from_port   = 0
#     to_port     = 0
#     protocol    = "-1"
#     cidr_blocks = ["0.0.0.0/0"]
#   }
# 
#   tags = merge(local.common_tags, {
#     Name      = "${var.name}-${var.environment}-sg-mongodb"
#     Component = "MongoDB"
#   })
# 
#   depends_on = [module.network]
# }

