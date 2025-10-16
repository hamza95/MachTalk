# Manual DNS Records for ACM Certificate Validation

## 🎯 What You Need to Do

Add these CNAME records to GoDaddy DNS to validate your SSL certificate.

---

## 📝 DNS Records to Add

### Record 1: dev.api.ticotalk.com

```
Type:  CNAME
Name:  _4e45dda0aac978fe1c823747016a81f0.dev.api
Value: _2704087ae345b93efe94281db8c87bf3.xlfgrmvvlj.acm-validations.aws.
TTL:   600 (or 3600)
```

### Record 2: www.dev.api.ticotalk.com

```
Type:  CNAME
Name:  _90b875953ecd45c96d5956f0bcd5d8d0.www.dev.api
Value: _09fcb29c4e3a943d3aba288315dd5fc1.xlfgrmvvlj.acm-validations.aws.
TTL:   600 (or 3600)
```

---

## 🔧 How to Add in GoDaddy

### Step 1: Login to GoDaddy

1. Go to: https://dcc.godaddy.com/domains
2. Sign in with the account that owns `ticotalk.com`

### Step 2: Access DNS Management

1. Click on `ticotalk.com`
2. Click "DNS" or "Manage DNS"

### Step 3: Add CNAME Record 1

```
Click: [Add] or [Add Record]

Type:     CNAME
Name:     _4e45dda0aac978fe1c823747016a81f0.dev.api
Value:    _2704087ae345b93efe94281db8c87bf3.xlfgrmvvlj.acm-validations.aws.
TTL:      600 (or 1 Hour)

Click: [Save]
```

### Step 4: Add CNAME Record 2

```
Click: [Add] or [Add Record]

Type:     CNAME
Name:     _90b875953ecd45c96d5956f0bcd5d8d0.www.dev.api
Value:    _09fcb29c4e3a943d3aba288315dd5fc1.xlfgrmvvlj.acm-validations.aws.
TTL:      600 (or 1 Hour)

Click: [Save]
```

---

## ⏱️ DNS Propagation

- Records take **5-15 minutes** to propagate
- AWS checks every few minutes
- Certificate validates automatically once DNS records are found

---

## ✅ Verify Validation

After adding the records, check the status:

```bash
cd src/infra/InfraTerraform/environments/dev
terraform output acm_certificate_status
```

Should change from:
- ❌ `"PENDING_VALIDATION"` → ✅ `"ISSUED"`

---

## 📸 Visual Guide

When in GoDaddy DNS Management, you'll see something like:

```
┌────────────────────────────────────────────────────┐
│  DNS Management for ticotalk.com                   │
├────────────────────────────────────────────────────┤
│                                                     │
│  [+ Add] Record                                    │
│                                                     │
│  Type:  [CNAME ▼]                                  │
│                                                     │
│  Name:  [_4e45dda0aac978fe1c823747016a81f0.dev.api]│
│                                                     │
│  Value: [_2704087ae345b93efe94281db8c87bf3...    ] │
│                                                     │
│  TTL:   [600  ▼] seconds                           │
│                                                     │
│  [Cancel]  [Save]                                  │
│                                                     │
└────────────────────────────────────────────────────┘
```

---

## 🔍 Important Notes

### Name Field:
- **DON'T include `.ticotalk.com`** at the end
- GoDaddy adds it automatically
- Use: `_4e45dda0aac978fe1c823747016a81f0.dev.api`
- NOT: `_4e45dda0aac978fe1c823747016a81f0.dev.api.ticotalk.com`

### Value Field:
- Copy EXACTLY as shown
- Include the trailing dot (`.`) if GoDaddy allows it
- Some interfaces remove it automatically (that's OK)

### TTL:
- 600 seconds = 10 minutes (recommended)
- Or use 3600 (1 hour)
- Lower TTL = faster propagation

---

## 🚨 Troubleshooting

### Problem: Can't find where to add records

**Solution:** 
1. Go to https://account.godaddy.com/products
2. Find `ticotalk.com` in the list
3. Click the menu (⋮) next to it
4. Select "Manage DNS" or "DNS"

### Problem: Name field doesn't accept the value

**Solution:**
- GoDaddy may have strict subdomain rules
- Try removing `.dev.api` and just use the hash part
- Or try adding as `_4e45dda0aac978fe1c823747016a81f0` only

### Problem: Record not propagating

**Solution:**
```bash
# Check DNS propagation
dig _4e45dda0aac978fe1c823747016a81f0.dev.api.ticotalk.com CNAME

# Or use online tool:
# https://dnschecker.org/
```

---

## 🎉 After Validation

Once the certificate status changes to **"ISSUED"**, you can:

1. ✅ Use the certificate with your ALB
2. ✅ Uncomment other infrastructure modules
3. ✅ Deploy the full application stack

---

**Last Updated:** October 15, 2025  
**Certificate ARN:** arn:aws:acm:us-east-2:356630932852:certificate/7d440447-2374-4ec9-844a-a179c7ce50a2

