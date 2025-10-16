# Cluster Information
output "cluster_id" {
  description = "ID of the DocumentDB cluster"
  value       = aws_docdb_cluster.main.id
}

output "cluster_arn" {
  description = "ARN of the DocumentDB cluster"
  value       = aws_docdb_cluster.main.arn
}

output "cluster_resource_id" {
  description = "Resource ID of the DocumentDB cluster"
  value       = aws_docdb_cluster.main.cluster_resource_id
}

# Connection Information
output "endpoint" {
  description = "Endpoint of the DocumentDB cluster"
  value       = aws_docdb_cluster.main.endpoint
}

output "reader_endpoint" {
  description = "Reader endpoint of the DocumentDB cluster"
  value       = aws_docdb_cluster.main.reader_endpoint
}

output "port" {
  description = "Port on which the DocumentDB cluster accepts connections"
  value       = aws_docdb_cluster.main.port
}

output "connection_string" {
  description = "MongoDB connection string"
  value       = "mongodb://${var.master_username}:${var.master_password != null ? var.master_password : random_password.master_password[0].result}@${aws_docdb_cluster.main.endpoint}:${aws_docdb_cluster.main.port}/?tls=true&tlsCAFile=global-bundle.pem&replicaSet=rs0&readPreference=secondaryPreferred&retryWrites=false"
  sensitive   = true
}

# Instance Information
output "instance_ids" {
  description = "IDs of the DocumentDB cluster instances"
  value       = aws_docdb_cluster_instance.main[*].id
}

output "instance_arns" {
  description = "ARNs of the DocumentDB cluster instances"
  value       = aws_docdb_cluster_instance.main[*].arn
}

output "instance_endpoints" {
  description = "Endpoints of the DocumentDB cluster instances"
  value       = aws_docdb_cluster_instance.main[*].endpoint
}

# Subnet Group Information
output "subnet_group_name" {
  description = "Name of the DocumentDB subnet group"
  value       = aws_docdb_subnet_group.main.name
}

output "subnet_group_arn" {
  description = "ARN of the DocumentDB subnet group"
  value       = aws_docdb_subnet_group.main.arn
}

# Parameter Group Information
output "parameter_group_name" {
  description = "Name of the DocumentDB parameter group"
  value       = var.create_parameter_group ? aws_docdb_cluster_parameter_group.main[0].name : var.parameter_group_name
}

output "parameter_group_arn" {
  description = "ARN of the DocumentDB parameter group"
  value       = var.create_parameter_group ? aws_docdb_cluster_parameter_group.main[0].arn : null
}

# Security Information
output "security_group_ids" {
  description = "List of security group IDs associated with the cluster"
  value       = var.security_group_ids
}

# Authentication Information
output "master_username" {
  description = "Master username for the DocumentDB cluster"
  value       = var.master_username
  sensitive   = true
}

output "master_password" {
  description = "Master password for the DocumentDB cluster"
  value       = var.master_password != null ? var.master_password : random_password.master_password[0].result
  sensitive   = true
}

# Secrets Manager
output "secret_arn" {
  description = "ARN of the Secrets Manager secret containing database credentials"
  value       = var.create_secret ? aws_secretsmanager_secret.docdb_credentials[0].arn : null
}

output "secret_name" {
  description = "Name of the Secrets Manager secret containing database credentials"
  value       = var.create_secret ? aws_secretsmanager_secret.docdb_credentials[0].name : null
}

# Engine Information
output "engine_version" {
  description = "Engine version of the DocumentDB cluster"
  value       = aws_docdb_cluster.main.engine_version
}

# Backup Information
output "backup_retention_period" {
  description = "Number of days backups are retained"
  value       = aws_docdb_cluster.main.backup_retention_period
}

output "preferred_backup_window" {
  description = "Daily time range for backups"
  value       = aws_docdb_cluster.main.preferred_backup_window
}

output "preferred_maintenance_window" {
  description = "Weekly time range for maintenance"
  value       = aws_docdb_cluster.main.preferred_maintenance_window
}