# Docker Deployment Guide for WhatsApp Translator API

This guide explains how to dockerize and deploy your Node.js application to AWS ECS using the provided Dockerfile and Terraform infrastructure.

## 📦 Files Created

- **Dockerfile** - Multi-stage build for optimized Node.js container
- **.dockerignore** - Excludes unnecessary files from Docker build
- **docker-compose.yml** - Local testing configuration
- **build-and-push.sh** - Script to build and push image to ECR

## 🚀 Quick Start

### 1. Local Testing with Docker

Build and run locally:

```bash
# Build the image
docker build -t whatsapp-translator-api .

# Run the container
docker run -p 8000:8000 \
  -e PORT=8000 \
  -e MONGODB_URI="your-mongodb-connection-string" \
  whatsapp-translator-api

# Or use docker-compose
docker-compose up
```

Test the API:
```bash
curl http://localhost:8000/api/health
```

### 2. Deploy to AWS ECS

#### Step 1: Create ECR Repository and ECS Infrastructure

```bash
cd src/infra/InfraTerraform/environments/dev

# Initialize Terraform (if not done)
terraform init

# Apply infrastructure (creates ECR, ECS, etc.)
terraform apply
```

#### Step 2: Build and Push Docker Image

```bash
# From project root
./build-and-push.sh dev
```

Or manually:

```bash
# Get ECR repository URL
cd src/infra/InfraTerraform/environments/dev
ECR_REPO=$(terraform output -raw ecr_repository_url)

# Login to ECR
aws ecr get-login-password --region us-east-2 --profile ticotalk-aws | \
  docker login --username AWS --password-stdin ${ECR_REPO%%/*}

# Build and tag
docker build -t ticotalk-dev-api:latest .
docker tag ticotalk-dev-api:latest ${ECR_REPO}:latest

# Push
docker push ${ECR_REPO}:latest
```

#### Step 3: Configure Environment Variables

The ECS task definition needs `MONGODB_URI` and `PORT` environment variables:

**Option A: Using AWS Secrets Manager (Recommended)**

1. Create a secret in AWS Secrets Manager:
```bash
aws secretsmanager create-secret \
  --name ticotalk-dev-mongodb-uri \
  --secret-string "mongodb+srv://user:pass@cluster.mongodb.net/whatsapp_translator?retryWrites=true&w=majority" \
  --profile ticotalk-aws \
  --region us-east-2
```

2. Update Terraform to use the secret (add to `main.tf` ECS module):
```hcl
secrets = {
  "MONGODB_URI" = "arn:aws:secretsmanager:us-east-2:356630932852:secret:ticotalk-dev-mongodb-uri"
}
environment_variables = {
  "PORT" = "8000"
  "NODE_ENV" = "production"
}
```

**Option B: Using Environment Variables Directly**

Update the ECS module in `main.tf`:
```hcl
environment_variables = {
  "PORT" = "8000"
  "MONGODB_URI" = "mongodb+srv://user:pass@cluster.mongodb.net/whatsapp_translator?retryWrites=true&w=majority"
  "NODE_ENV" = "production"
}
```

## 🔧 Configuration Details

### Port Configuration

- **ECS expects**: Port `8000` (configured in Terraform `app_port`)
- **Container listens on**: Port from `PORT` environment variable (defaults to 3000 if not set)
- **Solution**: Always set `PORT=8000` in ECS environment variables

### Environment Variables Required

- **PORT**: Application port (should be `8000` for ECS)
- **MONGODB_URI**: MongoDB Atlas connection string (should be in Secrets Manager)

### Health Check

The container includes a health check endpoint:
- **Path**: `/api/health`
- **Interval**: 30 seconds
- **Timeout**: 3 seconds
- **Start period**: 40 seconds

## 📝 Dockerfile Details

The Dockerfile uses:
- **Base Image**: `node:18-alpine` (lightweight)
- **Multi-stage build**: Separates build and runtime dependencies
- **Non-root user**: Runs as `nodejs` user for security
- **Health check**: Built-in container health monitoring
- **Optimized layers**: Caches dependencies separately

## 🐛 Troubleshooting

### Image not found in ECR
- Ensure ECR repository exists: `aws ecr describe-repositories --profile ticotalk-aws`
- Verify image was pushed: `aws ecr list-images --repository-name ticotalk-dev-api --profile ticotalk-aws`

### Container fails to start
- Check CloudWatch logs: `/ecs/ticotalk-dev-api-cluster-task`
- Verify environment variables are set correctly
- Check MongoDB connection string is valid

### Health check failing
- Ensure PORT environment variable matches the container port mapping
- Check that `/api/health` endpoint is accessible
- Review container logs in CloudWatch

## 🔄 Updating the Application

1. Make code changes
2. Build and push new image:
   ```bash
   ./build-and-push.sh dev
   ```
3. ECS will automatically deploy the new image (if auto-deployment is enabled)
   OR manually force new deployment:
   ```bash
   aws ecs update-service \
     --cluster ticotalk-dev-api-cluster \
     --service ticotalk-dev-api-ecs-service \
     --force-new-deployment \
     --profile ticotalk-aws \
     --region us-east-2
   ```

## 📊 Monitoring

- **CloudWatch Logs**: `/ecs/ticotalk-dev-api-cluster-task`
- **ECS Service**: Check service events in AWS Console
- **Application Health**: Monitor `/api/health` endpoint

## 🔐 Security Best Practices

1. ✅ Use Secrets Manager for sensitive data (MONGODB_URI)
2. ✅ Run container as non-root user
3. ✅ Use multi-stage builds to reduce image size
4. ✅ Keep dependencies up to date
5. ✅ Scan images for vulnerabilities (consider ECR image scanning)

---

**Last Updated**: Docker deployment setup completed

