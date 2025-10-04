variable "name" {
  type        = string
  description = "Solution name, which could be your organization name, e.g. 'eg' or 'cp'"
}
variable "environment" {
  type        = string
  description = "Stage, e.g. 'prod', 'staging', 'dev', or 'test'"
}
variable "cluster_name" {}
variable "app_name" {}
variable "family" {}
variable "ecs_service_name" {}
variable "max_capacity" {
  type    = number
  default = 1
}
variable "min_capacity" {
  type    = number
  default = 1
}
variable "fargate_cpu" {}
variable "fargate_memory" {}
variable "region" {}
variable "app_port" {}
variable "ecr_repository_url" {}
variable "target_group_arn" {
  description = "ARN of the Load Balancer to use in the ECS service. If provided, this module will not create a load balancer and will use the one provided in this variable"
  type        = string
  default     = null
}
variable "security_group_ids" {}
variable "private_subnet_ids" {}
variable "logs_retention_in_days" {}
variable "enable_ssl" {
  description = "Enable SSL"
  type        = bool
  default     = true
}
variable "enable_auto_scaling" {
  description = "Enable Auto Scaling"
  type        = bool
  default     = true
}
variable "max_size" {
  description = "Max Size"
  type        = number
  default     = 2
}
variable "min_size" {
  description = "Min Size"
  type        = number
  default     = 1
}
variable "desired_capacity" {
  description = "Desired Capacity"
  type        = number
  default     = 1
}
variable "scale_up_cooldown" {
  description = "Cooldown Period"
  type        = number
  default     = 300
}
variable "scale_down_cooldown" {
  description = "Cooldown Period"
  type        = number
  default     = 300
}
variable "health_check_grace_period_seconds" {
  description = "Cooldown Period"
  type        = number
  default     = 60
}
variable "secrets" {
  description = "A map of secret names to ARNs."
  type        = map(string)
}
variable "node_exporter_port" {
  description = "Node Exporter port"
  type        = number
  default     = null
}
variable "task_role_arn" {
  description = "Optional IAM role ARN for ECS Task Role"
  type        = string
  default     = null
}
variable "environment_variables" {
  description = "Environment variables for the ECS task"
  type        = map(string)
  default     = {}
}