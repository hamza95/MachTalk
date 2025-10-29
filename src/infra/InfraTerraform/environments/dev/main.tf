# Terraform setup
terraform {
  required_version = ">= 0.13"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 6.4.0"
    }
  }
}
# Provider
provider "aws" {
  region  = var.region
  profile = "ticotalk-aws"
}

locals {
  app_name               = "${var.name}-${var.environment}-api"
  app_port               = 8000
  logs_retention_in_days = 3
}
# #####################################
# # VPC & Subnets
# #####################################
module "network" {
  source = "../../modules/network"

  name        = var.name
  environment = var.environment

  # VPC vars
  cidr_block                                = var.cidr_block
  default_security_group_deny_all           = var.default_security_group_deny_all
  dns_hostnames_enabled                     = var.dns_hostnames_enabled
  dns_support_enabled                       = var.dns_support_enabled
  instance_tenancy                          = var.instance_tenancy
  internet_gateway_enabled                  = var.internet_gateway_enabled
  ipv6_egress_only_internet_gateway_enabled = var.ipv6_egress_only_internet_gateway_enabled
  ipv6_enabled                              = var.ipv6_enabled
  vpc_logs_retention_in_days                = local.logs_retention_in_days

  # Subnets vars
  availability_zones      = var.availability_zones
  map_public_ip_on_launch = var.map_public_ip_on_launch
  max_nats                = var.max_nats
  nat_elastic_ips         = var.nat_elastic_ips
  nat_gateway_enabled     = var.nat_gateway_enabled
  nat_instance_enabled    = var.nat_instance_enabled
  nat_instance_type       = var.nat_instance_type
}

# ################################################
# ## Backend API
# ################################################
module "alb_api" {
  source     = "../../modules/alb"
  depends_on = [module.network]

  name        = var.name
  environment = var.environment

  alb_name                   = join("", [var.name, "-", var.environment, "-", "alb-device-api"])
  vpc_id                     = module.network.vpc_id
  public_subnet_ids          = module.network.public_subnet_ids
  security_group_ids         = [aws_security_group.alb.id]
  alb_tls_cert_arn           = var.acm_certificate_arn
  health_check_url           = "/api/health"
  enable_deletion_protection = true
}


# 
# #############################################################
# ## Backend API 
# #############################################################
module "ecr_api" {
  source     = "../../modules/ecr"
  depends_on = [module.network]

  name            = var.name
  environment     = var.environment
  repository_name = join("", [var.name, "-", var.environment, "-", "api"])
  image_names     = [join("", [var.name, "-", var.environment, "-", "api"])]
  max_image_count = 5
}

# #############################################################
# ## MongoDB/DocumentDB
# #############################################################
# module "mongodb" {
#   count  = var.enable_mongodb ? 1 : 0
#   source = "../../modules/mongo_db"
# 
#   name               = var.name
#   environment        = var.environment
#   engine_version     = var.mongodb_engine_version
#   instance_class     = var.mongodb_instance_class
#   instance_count     = var.mongodb_instance_count
#   master_username    = var.mongodb_master_username
#   master_password    = var.mongodb_master_password
#   subnet_ids         = module.network.private_subnet_ids
#   security_group_ids = [module.mongodb_security_group[0].id]
#   apply_immediately  = var.mongodb_apply_immediately
# 
#   # Backup Configuration
#   backup_retention_period      = var.mongodb_backup_retention_period
#   preferred_backup_window      = var.mongodb_preferred_backup_window
#   preferred_maintenance_window = var.mongodb_preferred_maintenance_window
#   skip_final_snapshot          = var.mongodb_skip_final_snapshot
# 
#   # Security
#   storage_encrypted               = var.mongodb_storage_encrypted
#   enabled_cloudwatch_logs_exports = var.mongodb_cloudwatch_logs
# 
#   # Secrets Manager
#   create_secret = var.mongodb_create_secret
# 
#   tags = merge(local.common_tags, {
#     Name      = "${var.name}-${var.environment}-mongodb"
#     Component = "MongoDB"
#   })
# 
#   depends_on = [
#     module.network,
#     module.mongodb_security_group
#   ]
# }
# 
module "ecs_api" {
  source = "../../modules/ecs"

  depends_on = [
    module.network,
    module.ecr_api,
    module.alb_api
  ]

  name             = var.name
  region           = var.region
  environment      = var.environment
  cluster_name     = join("", [var.name, "-", var.environment, "-", "api-cluster"])
  family           = join("", [var.name, "-", var.environment, "-", "api-task-def"])
  ecs_service_name = join("", [var.name, "-", var.environment, "-", "api-ecs-service"])

  app_name           = local.app_name
  private_subnet_ids = module.network.private_subnet_ids
  security_group_ids = [
    module.network.vpc_default_security_group_id,
    aws_security_group.ecs_tasks.id,
    aws_security_group.alb.id
  ]
  fargate_cpu            = 1024
  fargate_memory         = 2048
  app_port               = local.app_port
  ecr_repository_url     = module.ecr_api.repository_url
  target_group_arn       = module.alb_api.target_group_arn
  logs_retention_in_days = local.logs_retention_in_days
  enable_ssl             = true
  enable_auto_scaling    = true
  min_capacity           = 1
  max_capacity           = 3

  environment_variables = {
    PORT     = "8000"
    NODE_ENV = "production"
  }

  secrets = {}

  # Optional: Add MongoDB URI from Secrets Manager when available
  # secrets = {
  #   MONGODB_URI = aws_secretsmanager_secret.mongodb_uri.arn
  # }
}