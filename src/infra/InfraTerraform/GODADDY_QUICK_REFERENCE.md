# GoDaddy API Setup - Quick Reference Card

## 🎯 TL;DR - What You Need to Do

```
1. Go to: https://developer.godaddy.com/keys
2. Sign in with the account that owns ticotalk.com
3. Click: [+ Create New API Key]
4. Name: Terraform DNS Management
5. Environment: ● Production  ← MUST BE PRODUCTION!
6. Click: [Create]
7. IMMEDIATELY COPY BOTH:
   - API Key (long string)
   - API Secret (shorter string)
8. Test them before updating Terraform
```

## ✅ The Key Difference

```
❌ WRONG (Will NOT work):
┌──────────────────────────────┐
│ Environment:                 │
│ ● OTE - Testing              │  ← DON'T SELECT THIS
│ ○ Production                 │
└──────────────────────────────┘

✅ CORRECT (Will work):
┌──────────────────────────────┐
│ Environment:                 │
│ ○ OTE - Testing              │
│ ● Production                 │  ← SELECT THIS!
└──────────────────────────────┘
```

## 🧪 Test Your Keys

```bash
cd src/infra/InfraTerraform/environments/dev
./test-godaddy-credentials.sh "YOUR_KEY" "YOUR_SECRET"
```

**Success looks like:**
```
✅ ALL TESTS PASSED!
Your credentials are valid and can manage ticotalk.com
```

**Failure looks like:**
```
❌ FAILED: Invalid credentials
```

## 📋 What Good Keys Look Like

```
API Key (Production):
- Length: ~40 characters
- Format: Letters, numbers, underscores
- Example: 3mM44YwfE5GWJC_WYuDejRirg4zqo8cEZopAS

API Secret (Production):
- Length: ~20-25 characters  
- Format: Letters, numbers
- Example: YUt358boV6DGt95L3AbjjN
```

## 🔍 How to Check if Your Current Keys Are Production

Run this test:
```bash
cd src/infra/InfraTerraform/environments/dev
./test-godaddy-credentials.sh \
  "3mM44YwfE5GWJC_BAnZuuYxD8oeW53Dhfd6H3" \
  "2Whv4WgJFrNzftY9EbRqR2"
```

**If you see "UNABLE_TO_AUTHENTICATE":**
→ Keys are OTE (test) or invalid
→ Create new PRODUCTION keys

**If you see "ACCESS_DENIED":**
→ Keys are valid but from wrong GoDaddy account
→ Sign into correct account and create new keys

**If you see "ALL TESTS PASSED":**
→ Keys are valid production keys
→ Use them in terraform.tfvars

## 📱 Mobile Screenshot Alternative

If you're on mobile or can't see the full page:

1. **Look for the word "Production" or "OTE"** when creating the key
2. **Make sure "Production" is selected**
3. That's the most important thing!

## ⚠️ Common Mistakes

```
Mistake #1: Selecting OTE instead of Production
Fix: Delete the OTE key, create new Production key

Mistake #2: Using wrong GoDaddy account
Fix: Sign out, sign in with account that owns ticotalk.com

Mistake #3: Not copying the secret immediately
Fix: Delete the key, create new one, copy BEFORE clicking Done

Mistake #4: Copying with extra spaces
Fix: Use the copy button (📋) instead of manually selecting
```

## 🆘 Still Having Issues?

**Check List:**
- [ ] Signed into correct GoDaddy account (owns ticotalk.com)?
- [ ] Selected "Production" not "OTE"?
- [ ] Copied both Key AND Secret?
- [ ] No extra spaces when pasting?
- [ ] Domain ticotalk.com is active (not expired)?

**Get Help:**
- Full Guide: See `GODADDY_API_SETUP_GUIDE.md`
- Test Script: `./test-godaddy-credentials.sh`
- GoDaddy Support: https://www.godaddy.com/contact-us

