module "acm" {
  source                    = "terraform-aws-modules/acm/aws"
  domain_name               = var.domain_name
  subject_alternative_names = var.alternate_domain_name
  create_route53_records    = false
  wait_for_validation       = false
  validation_method         = "DNS"
  
  # DNS validation records should be created manually in GoDaddy
  # using the domain_validation_options output from this module
  
  tags = {
    Name        = "${var.name}-${var.environment}-acm"
    Environment = var.environment
    Terraform   = "yes"
  }
}
