variable "name" {
  description = "The name of your application"
  default     = "ticotalk"
}
variable "site_domain" {
  description = "The name of your domain"
  default     = "ticotalk.com"
}
variable "api_domain" {
  description = "The name of your api"
  default     = "dev.api"
}
variable "GODADDY_API_KEY" {
  type      = string
  sensitive = true
}

variable "GODADDY_API_SECRET" {
  type      = string
  sensitive = true
}
variable "account_id" {
  description = "Your AWS account ID"
  type        = number
  default     = "356630932852"
}
variable "aws_cli_profile" {
  description = "AWS CLI profile name"
  type        = string
  default     = "ticotalk-aws"
}
variable "environment" {
  description = "The deployment environment (e.g., dev,qa,stage,prod)"
  default     = "dev"
}
variable "region" {
  description = "The AWS region for deployment"
  default     = "us-east-2"
}
###### Network/VPC ####################
variable "cidr_block" {
  description = "The CIDR block for the VPC"
  default     = "10.0.0.0/16"
}
variable "availability_zones" {
  description = "List of availability zones for the VPC"
  default     = ["us-east-2a", "us-east-2b", "us-east-2c"]
}
variable "dns_hostnames_enabled" {
  description = "A boolean flag to enable/disable DNS hostnames for the VPC"
  default     = true
}
variable "dns_support_enabled" {
  description = "A boolean flag to enable/disable DNS support for the VPC"
  default     = true
}
variable "default_security_group_deny_all" {
  description = "A boolean flag to deny all traffic by default in the default security group"
  default     = false
}
variable "instance_tenancy" {
  description = "The tenancy of instances launched into the VPC"
  default     = "default"
}
variable "internet_gateway_enabled" {
  description = "A boolean flag to enable/disable the internet gateway for the VPC"
  default     = true
}
variable "ipv6_egress_only_internet_gateway_enabled" {
  description = "A boolean flag to enable/disable IPv6 egress only internet gateway for the VPC"
  default     = false
}
variable "ipv6_enabled" {
  description = "A boolean flag to enable/disable IPv6 for the VPC"
  default     = false
}
variable "map_public_ip_on_launch" {
  description = "A boolean flag to automatically map public IP on launch for instances in the default subnet"
  default     = true
}
variable "max_nats" {
  description = "The maximum number of NAT gateways for the VPC"
  default     = 2
}
variable "nat_elastic_ips" {
  description = "List of Elastic IPs to associate with NAT gateways"
  default     = []
}
variable "nat_gateway_enabled" {
  description = "A boolean flag to enable/disable NAT gateway for the VPC"
  type        = bool
  default     = true
}
variable "nat_instance_enabled" {
  description = "A boolean flag to enable/disable NAT instances for the VPC"
  type        = bool
  default     = false
}
variable "nat_instance_type" {
  description = "The EC2 instance type for NAT instances"
  default     = "t3.micro"
}
# MongoDB/DocumentDB Configuration Variables

variable "enable_mongodb" {
  description = "Enable MongoDB/DocumentDB cluster"
  type        = bool
  default     = true
}

variable "mongodb_engine_version" {
  description = "DocumentDB engine version"
  type        = string
  default     = "5.0.0"
}

variable "mongodb_instance_class" {
  description = "Instance class for DocumentDB cluster instances"
  type        = string
  default     = "db.t3.medium"
}

variable "mongodb_instance_count" {
  description = "Number of instances in the cluster"
  type        = number
  default     = 1
}

variable "mongodb_master_username" {
  description = "Master username for DocumentDB"
  type        = string
  default     = "admin"
}

variable "mongodb_master_password" {
  description = "Master password for DocumentDB (if not set, will be auto-generated)"
  type        = string
  default     = null
  sensitive   = true
}

variable "mongodb_backup_retention_period" {
  description = "Number of days to retain backups"
  type        = number
  default     = 7
}

variable "mongodb_preferred_backup_window" {
  description = "Daily time range for backups"
  type        = string
  default     = "03:00-05:00"
}

variable "mongodb_preferred_maintenance_window" {
  description = "Weekly time range for maintenance"
  type        = string
  default     = "sun:05:00-sun:09:00"
}

variable "mongodb_skip_final_snapshot" {
  description = "Skip final snapshot when cluster is deleted"
  type        = bool
  default     = false
}

variable "mongodb_storage_encrypted" {
  description = "Enable encryption at rest for MongoDB"
  type        = bool
  default     = true
}

variable "mongodb_cloudwatch_logs" {
  description = "List of log types to export to CloudWatch"
  type        = list(string)
  default     = ["audit", "profiler"]
}

variable "mongodb_create_secret" {
  description = "Create secret in AWS Secrets Manager for MongoDB credentials"
  type        = bool
  default     = true
}

variable "mongodb_apply_immediately" {
  description = "Apply MongoDB changes immediately"
  type        = bool
  default     = false
}