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
  profile = ""
}
resource "random_password" "random_password" {
  count       = 5
  length      = 24
  min_upper   = 1
  min_lower   = 1
  min_numeric = 1
  numeric     = true
  special     = false
}

resource "random_password" "random_keys" {
  length      = 36
  min_upper   = 1
  min_lower   = 1
  min_numeric = 1
  numeric     = true
  special     = true
}

resource "random_string" "rnd" {
  length      = 8
  min_numeric = 4
  special     = false
  lower       = true
}

locals {
  app_name               = "${var.name}-${var.environment}-api"
  app_port               = 8000
  logs_retention_in_days = 3
}
#####################################
# VPC & Subnets
#####################################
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
##############################################
## Backend API 
##############################################
module "acm_api" {
  source = "../../modules/acm"

  name                  = var.name
  environment           = var.environment
  cloudflare_zone_id    = local.cloudflare_zone_id
  domain_name           = "${var.api_domain}.${var.site_domain}"
  alternate_domain_name = ["www.${var.api_domain}.${var.site_domain}"]
}

resource "cloudflare_record" "api_acm_certificate_records" {
  depends_on = [module.api_acm]

  for_each = {
    for item in module.api_acm.acm_certificate_domain_validation_options : item.domain_name => {
      name   = item.resource_record_name
      record = item.resource_record_value
      type   = item.resource_record_type
    }
  }

  zone_id         = local.cloudflare_zone_id
  name            = each.value.name
  type            = each.value.type
  value           = each.value.record
  ttl             = 3600
  priority        = 0
  proxied         = false
  allow_overwrite = true
  comment         = "Cloudflare records for  , Terraform"
}
# ################################################
## Backend API
# ################################################
module "alb_api" {
  source     = "../../modules/alb"
  depends_on = [module.network, module.api_acm]

  name        = var.name
  environment = var.environment

  alb_name                   = join("", [var.name, "-", var.environment, "-", "alb-device-api"])
  vpc_id                     = module.network.vpc_id
  public_subnet_ids          = module.network.public_subnet_ids
  security_group_ids         = [aws_security_group.alb.id]
  alb_tls_cert_arn           = module.api_acm.acm_certificate_arn
  health_check_url           = "/health"
  enable_deletion_protection = true
}

resource "cloudflare_record" "firefly_device_api_alb_cloudflare_redirect" {
  depends_on = [module.api_acm, module.alb_firefly_device_api]
  zone_id    = local.cloudflare_zone_id
  name       = var.api_domain
  value      = module.alb_firefly_device_api.aws_lb_dns
  type       = "CNAME"
  ttl        = 1
  proxied    = false
  comment    = "ALB records for dev-firefly-device-api.cosmotogether.com , Terraform"
}

#############################################################
## Backend API 
#############################################################
module "ecr_api" {
  source     = "../../modules/ecr"
  depends_on = [module.network]

  name            = var.name
  environment     = var.environment
  repository_name = join("", [var.name, "-", var.environment, "-", "api"])
  image_names     = [join("", [var.name, "-", var.environment, "-", "api"])]
  max_image_count = 5
}

#############################################################
## MongoDB/DocumentDB
#############################################################
module "mongodb" {
  count  = var.enable_mongodb ? 1 : 0
  source = "./modules/mongodb"

  name               = var.name
  environment        = var.environment
  engine_version     = var.mongodb_engine_version
  instance_class     = var.mongodb_instance_class
  instance_count     = var.mongodb_instance_count
  master_username    = var.mongodb_master_username
  master_password    = var.mongodb_master_password
  subnet_ids         = module.network.private_subnet_ids
  security_group_ids = [module.mongodb_security_group[0].id]
  apply_immediately  = var.mongodb_apply_immediately

  # Backup Configuration
  backup_retention_period      = var.mongodb_backup_retention_period
  preferred_backup_window      = var.mongodb_preferred_backup_window
  preferred_maintenance_window = var.mongodb_preferred_maintenance_window
  skip_final_snapshot          = var.mongodb_skip_final_snapshot

  # Security
  storage_encrypted               = var.mongodb_storage_encrypted
  enabled_cloudwatch_logs_exports = var.mongodb_cloudwatch_logs

  # Secrets Manager
  create_secret = var.mongodb_create_secret

  tags = merge(local.common_tags, {
    Name      = "${var.name}-${var.environment}-mongodb"
    Component = "MongoDB"
  })

  depends_on = [
    module.network,
    module.mongodb_security_group
  ]
}