#!/bin/bash
# Test GoDaddy API Credentials
# Usage: ./test-godaddy-credentials.sh YOUR_API_KEY YOUR_API_SECRET

if [ $# -ne 2 ]; then
    echo "Usage: $0 <API_KEY> <API_SECRET>"
    echo "Example: $0 'abc123...' 'xyz789...'"
    exit 1
fi

API_KEY="$1"
API_SECRET="$2"
DOMAIN="ticotalk.com"

echo "========================================="
echo "Testing GoDaddy API Credentials"
echo "========================================="
echo "Domain: $DOMAIN"
echo ""

echo "Test 1: List all domains..."
RESULT=$(curl -s -X GET "https://api.godaddy.com/v1/domains" \
  -H "Authorization: sso-key $API_KEY:$API_SECRET" \
  -H "Accept: application/json")

if echo "$RESULT" | grep -q "UNABLE_TO_AUTHENTICATE"; then
    echo "❌ FAILED: Invalid credentials"
    echo "   Make sure you're using PRODUCTION keys from:"
    echo "   https://developer.godaddy.com/keys"
    exit 1
elif echo "$RESULT" | grep -q "ACCESS_DENIED"; then
    echo "❌ FAILED: Access denied"
    echo "   Make sure you're using the GoDaddy account that owns $DOMAIN"
    exit 1
fi

echo "✅ PASSED: Credentials are valid"
echo ""

echo "Test 2: Access domain $DOMAIN..."
RESULT=$(curl -s -X GET "https://api.godaddy.com/v1/domains/$DOMAIN" \
  -H "Authorization: sso-key $API_KEY:$API_SECRET" \
  -H "Accept: application/json")

if echo "$RESULT" | grep -q "error"; then
    echo "❌ FAILED: Cannot access domain"
    echo "   Response: $RESULT"
    exit 1
fi

echo "✅ PASSED: Domain $DOMAIN is accessible"
echo ""

echo "Test 3: Get DNS records..."
RESULT=$(curl -s -X GET "https://api.godaddy.com/v1/domains/$DOMAIN/records" \
  -H "Authorization: sso-key $API_KEY:$API_SECRET" \
  -H "Accept: application/json")

if echo "$RESULT" | grep -q "error"; then
    echo "❌ FAILED: Cannot read DNS records"
    echo "   Response: $RESULT"
    exit 1
fi

echo "✅ PASSED: Can read DNS records"
echo ""
echo "========================================="
echo "✅ ALL TESTS PASSED!"
echo "========================================="
echo ""
echo "Your credentials are valid and can manage $DOMAIN"
echo ""
echo "Next steps:"
echo "1. Add these credentials to terraform.tfvars:"
echo "   GODADDY_API_KEY=\"$API_KEY\""
echo "   GODADDY_API_SECRET=\"$API_SECRET\""
echo ""
echo "2. Uncomment the godaddy_domain_record resource in main.tf"
echo "3. Run: terraform plan"

