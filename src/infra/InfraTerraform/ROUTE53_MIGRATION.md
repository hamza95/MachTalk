# Route 53 Migration Guide

## ✅ Migration Complete: GoDaddy → Route 53

Your Terraform infrastructure has been migrated from GoDaddy DNS to AWS Route 53.

## 🔄 What Changed

### Removed
- ❌ GoDaddy provider (`n3integration/godaddy`)
- ❌ GoDaddy API credentials (`GODADDY_API_KEY`, `GODADDY_API_SECRET`)
- ❌ `godaddy_domain_record` resources
- ❌ GoDaddy test script (`test-godaddy-credentials.sh`)

### Added
- ✅ Route 53 hosted zone (`aws_route53_zone.main`)
- ✅ Route 53 DNS records (`aws_route53_record.api_acm_certificate_records`)
- ✅ Route 53 outputs (zone ID and name servers)

## 📋 Next Steps

### 1. Apply Terraform Changes

```bash
cd src/infra/InfraTerraform/environments/dev
terraform init  # Remove GoDaddy provider
terraform plan  # Review changes
terraform apply # Create Route 53 hosted zone
```

### 2. Update Domain Nameservers

**IMPORTANT:** After Terraform creates the Route 53 hosted zone, you must update your domain registrar to use Route 53 name servers.

1. **Get Route 53 Name Servers:**
   ```bash
   terraform output route53_name_servers
   ```
   You'll see something like:
   ```
   [
     "ns-123.awsdns-12.com",
     "ns-456.awsdns-45.net",
     "ns-789.awsdns-78.org",
     "ns-012.awsdns-01.co.uk"
   ]
   ```

2. **Update in GoDaddy (or your domain registrar):**
   - Log into your domain registrar account (where `tico-talk.com` is registered)
   - Navigate to DNS management
   - Replace the existing name servers with the Route 53 name servers from step 1
   - Save changes

### 3. Wait for DNS Propagation

- DNS changes can take **24-48 hours** to fully propagate
- Route 53 typically propagates faster (within a few hours)
- You can check propagation status using: https://www.whatsmydns.net/

## 🔍 Verification

After updating name servers, verify:

```bash
# Check certificate validation status
terraform output acm_certificate_status

# Should show: "ISSUED" (instead of "PENDING_VALIDATION")

# Check Route 53 zone
aws route53 get-hosted-zone --id $(terraform output -raw route53_zone_id)
```

## 📝 Important Notes

### If Domain Is Already Using Route 53

If `tico-talk.com` already has a Route 53 hosted zone:

1. **Option 1:** Import existing hosted zone
   ```bash
   terraform import aws_route53_zone.main Z1234567890ABC
   ```

2. **Option 2:** Use data source instead
   ```hcl
   data "aws_route53_zone" "main" {
     name = var.site_domain
   }
   ```
   Then update all references from `aws_route53_zone.main` to `data.aws_route53_zone.main`

### DNS Record Management

All DNS records are now managed through Terraform:
- ACM certificate validation records are created automatically
- ALB CNAME records can be uncommented in `main.tf` when ready

### Cost Considerations

Route 53 pricing:
- **Hosted Zone:** $0.50/month per hosted zone
- **DNS Queries:** $0.40 per million queries (first 1 billion per month)
- **Health Checks:** Additional costs if enabled

## 🚨 Rollback Plan

If you need to rollback to GoDaddy:

1. Restore GoDaddy provider configuration
2. Restore GoDaddy API credentials in `terraform.tfvars`
3. Uncomment GoDaddy DNS record resources
4. Remove Route 53 resources
5. Update name servers back to GoDaddy

## 📚 Documentation

- [AWS Route 53 Documentation](https://docs.aws.amazon.com/route53/)
- [Route 53 Pricing](https://aws.amazon.com/route53/pricing/)
- [Terraform AWS Route 53 Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/route53_zone)

---

**Last Updated:** Migration completed on Route 53 migration date

