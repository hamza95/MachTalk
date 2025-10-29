# Fix Route 53 Certificate Validation Issue

## 🔍 Problem Identified

You have **TWO hosted zones** for `tico-talk.com`:

1. **Original Zone** (Z099279336O36KK84FWE3) - Created by Route53 Registrar
   - This is the zone your domain actually uses (via nameservers)
   - Contains only NS and SOA records

2. **Terraform Zone** (Z079044810I7NAXGIP89A) - Created by Terraform
   - Contains the ACM validation records
   - **NOT used by your domain!**

**Result**: ACM validation records are in the wrong zone, so AWS can't validate the certificate.

## ✅ Solution Applied

Updated Terraform to use the **existing hosted zone** via a `data` source instead of creating a new one.

## 🔧 Steps to Fix

### Step 1: Remove the Terraform-created zone from state

```bash
cd src/infra/InfraTerraform/environments/dev

# Remove the zone resource from state (don't delete the actual zone yet)
terraform state rm aws_route53_zone.main
```

### Step 2: Import the existing hosted zone

```bash
# Import the ORIGINAL hosted zone that your domain uses
terraform import data.aws_route53_zone.main Z099279336O36KK84FWE3
```

**Note**: You can't directly import a data source. Instead, run:

```bash
# First, plan to see what Terraform wants to do
terraform plan -target=data.aws_route53_zone.main

# The data source will automatically find the zone, so you don't need to import it
```

### Step 3: Remove and recreate Route 53 records in the correct zone

```bash
# Remove the records from the wrong zone
terraform state rm 'aws_route53_record.api_acm_certificate_records["dev.api.tico-talk.com"]'
terraform state rm 'aws_route53_record.api_acm_certificate_records["www.dev.api.tico-talk.com"]'

# Recreate them in the correct zone
terraform apply -target=data.aws_route53_zone.main
terraform apply -target=aws_route53_record.api_acm_certificate_records
```

### Step 4: Verify records are created

```bash
# Check Route 53 records in the CORRECT zone
aws route53 list-resource-record-sets \
  --hosted-zone-id Z099279336O36KK84FWE3 \
  --profile ticotalk-aws \
  --query "ResourceRecordSets[?Type=='CNAME' && contains(Name, 'acm-validations')]"
```

You should see the validation CNAME records.

### Step 5: Verify certificate validation

```bash
# Check certificate status (should change to ISSUED within a few minutes)
aws acm describe-certificate \
  --certificate-arn "arn:aws:acm:us-east-2:356630932852:certificate/ad10887e-4dbd-4dc2-8bcc-e552bde979ea" \
  --region us-east-2 \
  --profile ticotalk-aws \
  --query "Certificate.DomainValidationOptions[*].[DomainName,ValidationStatus]"
```

### Step 6: (Optional) Delete the duplicate hosted zone

**IMPORTANT**: Only do this after validation works!

```bash
# Delete the Terraform-created zone (Z079044810I7NAXGIP89A)
# This will also delete any records in it
aws route53 delete-hosted-zone \
  --id Z079044810I7NAXGIP89A \
  --profile ticotalk-aws

# Or use Terraform to destroy it
terraform destroy -target=aws_route53_zone.main
```

## 🔄 Quick Fix Command Sequence

```bash
cd src/infra/InfraTerraform/environments/dev

# 1. Remove wrong zone from state
terraform state rm aws_route53_zone.main

# 2. Remove wrong records from state
terraform state rm 'aws_route53_record.api_acm_certificate_records["dev.api.tico-talk.com"]'
terraform state rm 'aws_route53_record.api_acm_certificate_records["www.dev.api.tico-talk.com"]'

# 3. Apply to create records in correct zone
terraform apply -target=aws_route53_record.api_acm_certificate_records

# 4. Verify
aws route53 list-resource-record-sets \
  --hosted-zone-id Z099279336O36KK84FWE3 \
  --profile ticotalk-aws \
  --query "ResourceRecordSets[?Type=='CNAME']"
```

## ✅ Expected Result

After running these commands:

1. ✅ Route 53 records will be in the **correct** hosted zone (Z099279336O36KK84FWE3)
2. ✅ ACM will be able to find the validation records
3. ✅ Certificate status will change from `PENDING_VALIDATION` to `ISSUED` within 5-15 minutes

## 🚨 Important Notes

- **Don't delete the original hosted zone** (Z099279336O36KK84FWE3) - your domain uses it!
- The duplicate zone (Z079044810I7NAXGIP89A) can be deleted after validation works
- DNS propagation may take a few minutes
- ACM checks validation records every few minutes

## 🔍 Verification

Check that validation is working:

```bash
# Check certificate status
terraform output acm_certificate_status

# Should show "ISSUED" instead of "PENDING_VALIDATION"
```

---

**After fixing, your certificate validation should complete successfully!**

