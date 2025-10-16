resource "aws_docdb_subnet_group" "main" {
  name       = "${var.name}-${var.environment}-subnet-group"
  subnet_ids = var.subnet_ids

  tags = merge(var.tags, {
    Name = "${var.name}-${var.environment}-subnet-group"
  })
}

resource "aws_docdb_cluster_parameter_group" "main" {
  count       = var.create_parameter_group ? 1 : 0
  family      = var.parameter_group_family
  name        = "${var.name}-${var.environment}-params"
  description = var.parameter_group_description

  dynamic "parameter" {
    for_each = var.parameters
    content {
      name  = parameter.value.name
      value = parameter.value.value
    }
  }

  tags = merge(var.tags, {
    Name = "${var.name}-${var.environment}-params"
  })
}

# DocumentDB Cluster
resource "aws_docdb_cluster" "main" {
  cluster_identifier              = "${var.name}-${var.environment}"
  engine                          = "docdb"
  engine_version                  = var.engine_version
  master_username                 = var.master_username
  master_password                 = var.master_password
  db_subnet_group_name            = aws_docdb_subnet_group.main.name
  db_cluster_parameter_group_name = var.create_parameter_group ? aws_docdb_cluster_parameter_group.main[0].name : var.parameter_group_name
  vpc_security_group_ids          = var.security_group_ids
  port                            = var.port
  backup_retention_period         = var.backup_retention_period
  preferred_backup_window         = var.preferred_backup_window
  preferred_maintenance_window    = var.preferred_maintenance_window
  skip_final_snapshot             = var.skip_final_snapshot
  final_snapshot_identifier       = var.skip_final_snapshot ? null : "${var.name}-${var.environment}-final-snapshot"
  apply_immediately               = var.apply_immediately
  storage_encrypted               = var.storage_encrypted
  kms_key_id                      = var.kms_key_id
  enabled_cloudwatch_logs_exports = var.enabled_cloudwatch_logs_exports

  tags = merge(var.tags, {
    Name = "${var.name}-${var.environment}-mongodb"
  })

  depends_on = [aws_docdb_subnet_group.main]
}

# DocumentDB Cluster Instances
resource "aws_docdb_cluster_instance" "main" {
  count              = var.instance_count
  identifier         = "${var.name}-${var.environment}-${count.index + 1}"
  cluster_identifier = aws_docdb_cluster.main.id
  instance_class     = var.instance_class
  apply_immediately  = var.apply_immediately

  tags = merge(var.tags, {
    Name = "${var.name}-${var.environment}-mongodb-${count.index + 1}"
  })
}

# Random password for master user (if not provided)
resource "random_password" "master_password" {
  count   = var.master_password == null ? 1 : 0
  length  = 16
  special = true
}

# Store password in Secrets Manager
resource "aws_secretsmanager_secret" "docdb_credentials" {
  count = var.create_secret ? 1 : 0
  name  = "${var.name}-${var.environment}-mongodb-credentials"

  tags = merge(var.tags, {
    Name = "${var.name}-${var.environment}-mongodb-credentials"
  })
}

resource "aws_secretsmanager_secret_version" "docdb_credentials" {
  count     = var.create_secret ? 1 : 0
  secret_id = aws_secretsmanager_secret.docdb_credentials[0].id
  secret_string = jsonencode({
    username = var.master_username
    password = var.master_password != null ? var.master_password : random_password.master_password[0].result
    host     = aws_docdb_cluster.main.endpoint
    port     = var.port
    database = "admin"
  })
}