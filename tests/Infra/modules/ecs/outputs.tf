output "cluster_id" {
  description = "The ID of the created ECS cluster."
  value       = aws_ecs_cluster.main.id
}
output "cluster_name" {
  description = "The name of the created ECS cluster."
  value       = aws_ecs_cluster.main.name
}
output "cluster_arn" {
  description = "The ARN of the created ECS cluster."
  value       = aws_ecs_cluster.main.arn
}
output "ecs_service_name" {
  description = "The name of the ECS service"
  value       = aws_ecs_service.main-ecs-service.name
}
output "ecs_service_id" {
  description = "The name of the ECS service"
  value       = aws_ecs_service.main-ecs-service.id
}
output "task_definition_arn" {
  value = aws_ecs_task_definition.main-ecs-task-def.arn
}
output "aws_cloudwatch_log_group_name" {
  value = aws_cloudwatch_log_group.main-cw-lg.name
}