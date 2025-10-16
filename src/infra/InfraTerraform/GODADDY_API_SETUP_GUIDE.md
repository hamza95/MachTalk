# GoDaddy Production API Keys Setup Guide

## 📍 Visual Step-by-Step Guide

---

## STEP 1: Navigate to GoDaddy Developer Portal

**URL:** https://developer.godaddy.com/keys

**What You'll See:**

```
┌────────────────────────────────────────────────────────────────┐
│  GoDaddy Developer                          [Sign In] [Sign Up]│
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  🔑 API Keys                                                   │
│                                                                 │
│  Manage your GoDaddy API Keys                                  │
│                                                                 │
│  [+ Create New API Key]                                        │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ You must sign in to manage API keys                      │ │
│  │                                                            │ │
│  │ [Sign In with GoDaddy Account]                           │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

**Action:** Click **"Sign In with GoDaddy Account"**

---

## STEP 2: Sign In

**What You'll See:**

```
┌────────────────────────────────────────────────────────────────┐
│  Sign in to your GoDaddy account                               │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Username or Customer #                                        │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ your-email@example.com                                  │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Password                                                       │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ ••••••••••••                                            │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  [Sign In]                                                     │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

**IMPORTANT:** Use the account that owns **ticotalk.com**

---

## STEP 3: API Keys Dashboard (After Sign In)

**What You'll See:**

```
┌────────────────────────────────────────────────────────────────┐
│  GoDaddy Developer                      Welcome, [Your Name] ▼ │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  🔑 API Keys                                                   │
│                                                                 │
│  [+ Create New API Key]                                        │
│                                                                 │
│  Your API Keys:                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ Name          Environment    Created       Actions        │ │
│  ├──────────────────────────────────────────────────────────┤ │
│  │ (Your existing keys will appear here if any)             │ │
│  │                                                            │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

**Action:** Click **"[+ Create New API Key]"**

---

## STEP 4: Create API Key Form

**What You'll See:**

```
┌────────────────────────────────────────────────────────────────┐
│  Create a new API Key                                          │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Name *                                                         │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ Terraform DNS Management                                │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Environment *                                                  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ ○ OTE - Testing Environment                            │   │
│  │   Use with test domains (*.test)                       │   │
│  │                                                          │   │
│  │ ● Production - Live Environment                        │   │ ← SELECT THIS!
│  │   Use with real domains                                │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  [Cancel]  [Create]                                            │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

**CRITICAL:** Make sure **"Production"** is selected (● filled circle)

**Action:** Click **"Create"**

---

## STEP 5: API Key Created - COPY IMMEDIATELY!

**What You'll See:**

```
┌────────────────────────────────────────────────────────────────┐
│  ✓ API Key Created Successfully                                │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ⚠️  IMPORTANT: Copy these values now!                         │
│  The secret will not be shown again.                           │
│                                                                 │
│  API Key                                                        │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ 3mM44YwfE5GWJC_WYuDejRirg4zqo8cEZopAS               📋  │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  API Secret                                                     │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ YUt358boV6DGt95L3AbjjN                              📋  │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  [Done]                                                        │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

**CRITICAL ACTIONS:**

1. Click 📋 next to **API Key** to copy it
2. Paste it somewhere safe (TextEdit, Notes, etc.)
3. Click 📋 next to **API Secret** to copy it
4. Paste it somewhere safe
5. **DO NOT** click "Done" until you've copied both!

---

## STEP 6: Verify Keys List

**After clicking "Done", you'll see:**

```
┌────────────────────────────────────────────────────────────────┐
│  🔑 API Keys                                                   │
│                                                                 │
│  [+ Create New API Key]                                        │
│                                                                 │
│  Your API Keys:                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ Name                    Environment    Created     Actions│ │
│  ├──────────────────────────────────────────────────────────┤ │
│  │ Terraform DNS Mgmt      Production    Today       [Delete]│ │ ← VERIFY "Production"!
│  └──────────────────────────────────────────────────────────┘ │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

**Verify:** The "Environment" column says **"Production"** (NOT "OTE")

---

## ✅ STEP 7: Test Your Keys

Open Terminal and run:

```bash
cd /Users/hamzaazmat/Mach\ Talk/MachTalk/src/infra/InfraTerraform/environments/dev
./test-godaddy-credentials.sh "YOUR_API_KEY" "YOUR_API_SECRET"
```

**Expected Output if Successful:**

```
=========================================
Testing GoDaddy API Credentials
=========================================
Domain: ticotalk.com

Test 1: List all domains...
✅ PASSED: Credentials are valid

Test 2: Access domain ticotalk.com...
✅ PASSED: Domain ticotalk.com is accessible

Test 3: Get DNS records...
✅ PASSED: Can read DNS records

=========================================
✅ ALL TESTS PASSED!
=========================================

Your credentials are valid and can manage ticotalk.com
```

---

## 📝 STEP 8: Update Terraform

If tests pass, update your `terraform.tfvars`:

```hcl
GODADDY_API_KEY="3mM44YwfE5GWJC_WYuDejRirg4zqo8cEZopAS"
GODADDY_API_SECRET="YUt358boV6DGt95L3AbjjN"
```

---

## 🚨 Common Issues

### Issue 1: Don't See "Environment" Option

**What you see:**
```
┌──────────────────────────────────┐
│  Create a new API Key            │
│  Name: [____________]            │
│  [Create]                        │
└──────────────────────────────────┘
```

**Problem:** You're in the wrong section or using old UI
**Solution:** Make sure you're at: https://developer.godaddy.com/keys

---

### Issue 2: Only See "OTE" Option

**Problem:** Your account might not have access to Production keys
**Solution:** 
1. Make sure you're signed into the account that OWNS ticotalk.com
2. Contact GoDaddy support if issue persists

---

### Issue 3: Secret Not Shown

**Problem:** You clicked "Done" without copying the secret
**Solution:** 
1. Delete the key you just created
2. Create a new one
3. Copy BOTH values before clicking "Done"

---

## 📞 Need Help?

If you encounter issues:

1. **GoDaddy Support:** https://www.godaddy.com/contact-us
2. **Developer Documentation:** https://developer.godaddy.com/doc
3. **API Status:** https://status.godaddy.com/

---

## 🔐 Security Reminder

- ✅ Keep API keys secure
- ✅ Never commit them to Git
- ✅ Rotate keys periodically
- ✅ Delete unused keys
- ❌ Never share keys publicly
- ❌ Never post them in screenshots

---

## Next Steps After Getting Valid Keys

1. ✅ Test credentials with `test-godaddy-credentials.sh`
2. ✅ Update `terraform.tfvars` with working credentials
3. ✅ Uncomment the `godaddy_domain_record` resource in `main.tf`
4. ✅ Run `terraform plan`
5. ✅ Run `terraform apply`

---

**Last Updated:** October 15, 2025

