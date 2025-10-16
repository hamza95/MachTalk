# Basic Configuration
variable "name" {
  description = "Name of the DocumentDB cluster"
  type        = string
}

variable "environment" {
  description = "Environment name (e.g., dev, staging, prod)"
  type        = string
}

# Engine Configuration
variable "engine_version" {
  description = "DocumentDB engine version"
  type        = string
  default     = "5.0.0"
}

variable "port" {
  description = "Port number on which the database accepts connections"
  type        = number
  default     = 27017
}

# Instance Configuration
variable "instance_class" {
  description = "Instance class for DocumentDB cluster instances"
  type        = string
  default     = "db.t3.medium"
}

variable "instance_count" {
  description = "Number of instances in the cluster"
  type        = number
  default     = 1
}

# Authentication
variable "master_username" {
  description = "Master username for the DocumentDB cluster"
  type        = string
  default     = "admin"
}

variable "master_password" {
  description = "Master password for the DocumentDB cluster. If not provided, will be auto-generated"
  type        = string
  default     = null
  sensitive   = true
}

# Network Configuration
variable "subnet_ids" {
  description = "List of subnet IDs where the DocumentDB subnet group will be created"
  type        = list(string)
}

variable "security_group_ids" {
  description = "List of security group IDs to associate with the DocumentDB cluster"
  type        = list(string)
}

# Parameter Group Configuration
variable "create_parameter_group" {
  description = "Whether to create a new parameter group"
  type        = bool
  default     = false
}

variable "parameter_group_name" {
  description = "Name of the parameter group to use if not creating one"
  type        = string
  default     = "default.docdb5.0"
}

variable "parameter_group_family" {
  description = "Family of the DocumentDB parameter group"
  type        = string
  default     = "docdb5.0"
}

variable "parameter_group_description" {
  description = "Description of the DocumentDB parameter group"
  type        = string
  default     = "Managed by Terraform"
}

variable "parameters" {
  description = "List of parameters to apply to the parameter group"
  type = list(object({
    name  = string
    value = string
  }))
  default = []
}

# Backup Configuration
variable "backup_retention_period" {
  description = "Number of days to retain backups"
  type        = number
  default     = 7
}

variable "preferred_backup_window" {
  description = "Daily time range during which backups happen"
  type        = string
  default     = "03:00-05:00"
}

variable "preferred_maintenance_window" {
  description = "Weekly time range during which system maintenance can occur"
  type        = string
  default     = "sun:05:00-sun:09:00"
}

variable "skip_final_snapshot" {
  description = "Skip final snapshot when cluster is deleted"
  type        = bool
  default     = false
}

# Security
variable "storage_encrypted" {
  description = "Enable encryption at rest"
  type        = bool
  default     = true
}

variable "kms_key_id" {
  description = "ARN of the KMS key to use for encryption"
  type        = string
  default     = null
}

# Logging
variable "enabled_cloudwatch_logs_exports" {
  description = "List of log types to export to CloudWatch"
  type        = list(string)
  default     = ["audit", "profiler"]
}

# Secrets Manager
variable "create_secret" {
  description = "Create secret in AWS Secrets Manager for database credentials"
  type        = bool
  default     = true
}

# Advanced Configuration
variable "apply_immediately" {
  description = "Apply changes immediately or during maintenance window"
  type        = bool
  default     = false
}

# Tags
variable "tags" {
  description = "A map of tags to assign to the resource"
  type        = map(string)
  default     = {}
}