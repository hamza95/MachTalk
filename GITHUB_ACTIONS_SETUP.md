# GitHub Actions CI/CD Setup Guide

This guide explains how to set up and use the GitHub Actions CI/CD pipeline for deploying your WhatsApp Translator API to AWS ECS.

## 📋 Overview

The CI/CD pipeline includes:

1. **CI Pipeline** (`.github/workflows/ci.yml`)
   - Runs tests on pull requests
   - Builds Docker images to verify they work
   - Performs code quality checks

2. **Dev Deployment** (`.github/workflows/deploy-dev.yml`)
   - Auto-deploys on push to `main`, `develop`, or `feature/**` branches
   - Builds and pushes Docker image to ECR
   - Updates ECS service in dev environment

3. **Production Deployment** (`.github/workflows/deploy-prod.yml`)
   - Requires manual confirmation
   - Deploys on push to `production` or `main` branch
   - Creates tagged images for production

## 🔐 Prerequisites: GitHub Secrets Setup

Before using the workflows, you need to configure AWS credentials as GitHub secrets.

### Step 1: Create AWS IAM User for GitHub Actions

Create a dedicated IAM user for CI/CD (recommended for security):

```bash
# Create IAM user
aws iam create-user --user-name github-actions-deployer --profile ticotalk-aws

# Create access key
aws iam create-access-key --user-name github-actions-deployer --profile ticotalk-aws
```

### Step 2: Attach Required IAM Policies

The IAM user needs permissions to:
- Push to ECR
- Update ECS services
- Describe ECS clusters/services

**Option A: Attach AWS Managed Policies**
```bash
aws iam attach-user-policy \
  --user-name github-actions-deployer \
  --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryFullAccess \
  --profile ticotalk-aws

aws iam attach-user-policy \
  --user-name github-actions-deployer \
  --policy-arn arn:aws:iam::aws:policy/AmazonECS_FullAccess \
  --profile ticotalk-aws
```

**Option B: Create Custom Policy (More Secure)**

Create a custom policy `github-actions-deploy-policy.json`:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage",
        "ecr:PutImage",
        "ecr:InitiateLayerUpload",
        "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ecs:DescribeClusters",
        "ecs:DescribeServices",
        "ecs:UpdateService",
        "ecs:DescribeTasks",
        "ecs:ListTasks"
      ],
      "Resource": [
        "arn:aws:ecs:us-east-2:356630932852:cluster/ticotalk-*",
        "arn:aws:ecs:us-east-2:356630932852:service/ticotalk-*/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "ecr:DescribeRepositories"
      ],
      "Resource": [
        "arn:aws:ecr:us-east-2:356630932852:repository/ticotalk-*"
      ]
    }
  ]
}
```

Then attach it:
```bash
aws iam create-policy \
  --policy-name github-actions-deploy-policy \
  --policy-document file://github-actions-deploy-policy.json \
  --profile ticotalk-aws

aws iam attach-user-policy \
  --user-name github-actions-deployer \
  --policy-arn arn:aws:iam::356630932852:policy/github-actions-deploy-policy \
  --profile ticotalk-aws
```

### Step 3: Add Secrets to GitHub

1. Go to your GitHub repository
2. Navigate to **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add these secrets:

| Secret Name | Value | Description |
|------------|-------|-------------|
| `AWS_ACCESS_KEY_ID` | Your IAM user access key ID | From Step 1 |
| `AWS_SECRET_ACCESS_KEY` | Your IAM user secret access key | From Step 1 |

## 🚀 Workflow Details

### CI Pipeline (ci.yml)

**Triggers:**
- Pull requests to `main`, `develop`, or `production`
- Pushes to `main`, `develop`, `feature/**`, or `fix/**`

**Jobs:**
1. **Test**: Runs `npm test`
2. **Build**: Builds Docker image (no push)
3. **Lint**: Basic syntax and package checks

### Dev Deployment (deploy-dev.yml)

**Triggers:**
- Push to `main`, `develop`, or `feature/**` branches
- Manual workflow dispatch
- Only when files in these paths change: `server.js`, `package.json`, `Dockerfile`, `src/**`

**Jobs:**
1. Build Docker image
2. Tag with commit SHA and `latest`
3. Push to ECR: `ticotalk-dev-api`
4. Update ECS service to force new deployment
5. Wait for service to stabilize

**Manual Trigger:**
```bash
# In GitHub Actions tab, click "Run workflow"
# Optionally enable "Force deployment even if no changes"
```

### Production Deployment (deploy-prod.yml)

**Triggers:**
- Push to `production` or `main` branch
- Manual workflow dispatch (requires confirmation)

**Safety Feature:**
- Manual deployments require typing `"DEPLOY"` to confirm

**Jobs:**
1. Confirm deployment (if manual)
2. Build Docker image
3. Tag with:
   - Commit SHA
   - `latest`
   - `prod-{run_number}` (e.g., `prod-42`)
4. Push to ECR: `ticotalk-prod-api`
5. Update ECS production service

## 📝 Usage Examples

### Automatic Dev Deployment

```bash
# Make changes and push to main branch
git add .
git commit -m "Update API endpoint"
git push origin main

# GitHub Actions will automatically:
# 1. Run tests
# 2. Build Docker image
# 3. Push to ECR
# 4. Deploy to dev ECS
```

### Manual Production Deployment

1. Go to GitHub Actions tab
2. Select "Deploy to Production" workflow
3. Click "Run workflow"
4. Type `DEPLOY` in the confirmation field
5. Click "Run workflow"

### Check Deployment Status

- View workflow runs in GitHub Actions tab
- Check deployment summary at the end of each run
- View logs for detailed information

## 🔍 Troubleshooting

### Workflow fails with "Credentials not found"
- Ensure `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are set in GitHub secrets
- Verify the secrets are spelled correctly (case-sensitive)

### "ECR repository not found"
- Ensure ECR repository exists in AWS
- Run Terraform to create infrastructure first:
  ```bash
  cd src/infra/InfraTerraform/environments/dev
  terraform apply
  ```

### "ECS cluster not found"
- The workflow will skip ECS deployment if cluster doesn't exist
- This is not an error - infrastructure must be created first
- Create infrastructure with Terraform:
  ```bash
  terraform apply
  ```

### "Permission denied" errors
- Check IAM user has required permissions
- Verify IAM policies are attached correctly
- Consider using custom policy for least privilege

### Docker build fails
- Check Dockerfile syntax
- Verify all dependencies are in package.json
- Review build logs in GitHub Actions

### ECS service update timeout
- This is usually not critical - service may update in background
- Check ECS service directly in AWS Console
- Review CloudWatch logs for container issues

## 🔄 Workflow Customization

### Change Deployment Branch

Edit `.github/workflows/deploy-dev.yml`:
```yaml
on:
  push:
    branches:
      - your-branch-name
```

### Add Environment Variables

Add to workflow file:
```yaml
env:
  CUSTOM_VAR: value
```

### Skip ECS Deployment

Comment out the "Update ECS service" step in the workflow file.

### Add Slack/Discord Notifications

Add notification step after deployment:
```yaml
- name: Notify deployment
  uses: 8398a7/action-slack@v3
  with:
    status: ${{ job.status }}
    text: 'Deployment completed'
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

## 📊 Monitoring Deployments

### GitHub Actions Dashboard
- View all workflow runs
- See deployment history
- Download logs for debugging

### AWS CloudWatch
- ECS service events
- Container logs: `/ecs/ticotalk-dev-api-cluster-task`
- Service metrics

### ECR Console
- View pushed images
- Check image tags
- Scan for vulnerabilities

## ✅ Best Practices

1. **Always test in dev before production**
   - Use feature branches for development
   - Test thoroughly in dev environment

2. **Use manual production deployments**
   - Don't auto-deploy to production
   - Require confirmation for production

3. **Monitor deployments**
   - Check GitHub Actions logs
   - Verify ECS service health
   - Test API endpoints after deployment

4. **Keep secrets secure**
   - Use dedicated IAM user for CI/CD
   - Rotate credentials regularly
   - Never commit secrets to code

5. **Tag images properly**
   - Commit SHA for traceability
   - Semantic versioning for production
   - `latest` tag for convenience

## 🆘 Support

If you encounter issues:
1. Check GitHub Actions logs
2. Verify AWS credentials and permissions
3. Ensure Terraform infrastructure is deployed
4. Review CloudWatch logs in AWS
5. Check ECS service status in AWS Console

---

**Last Updated**: GitHub Actions CI/CD setup completed

