#!/bin/bash
# Build and push Docker image to ECR
# Usage: ./build-and-push.sh [environment]
# Example: ./build-and-push.sh dev

set -e

ENVIRONMENT=${1:-dev}
REGION=${AWS_REGION:-us-east-2}
PROFILE=${AWS_PROFILE:-ticotalk-aws}
APP_NAME="ticotalk"
IMAGE_NAME="${APP_NAME}-${ENVIRONMENT}-api"

echo "========================================="
echo "Building and Pushing Docker Image"
echo "========================================="
echo "Environment: ${ENVIRONMENT}"
echo "Region: ${REGION}"
echo "Profile: ${PROFILE}"
echo "Image: ${IMAGE_NAME}"
echo "========================================="

# Get ECR repository URL from Terraform
echo "Getting ECR repository URL..."
cd src/infra/InfraTerraform/environments/${ENVIRONMENT}
ECR_REPO=$(terraform output -raw ecr_repository_url 2>/dev/null || echo "")

if [ -z "$ECR_REPO" ]; then
    echo "⚠️  ECR repository URL not found in Terraform outputs"
    echo "Please run 'terraform apply' first to create the ECR repository"
    exit 1
fi

echo "ECR Repository: ${ECR_REPO}"
echo ""

# Login to ECR
echo "Logging in to Amazon ECR..."
aws ecr get-login-password --region ${REGION} --profile ${PROFILE} | \
    docker login --username AWS --password-stdin ${ECR_REPO%%/${IMAGE_NAME}*}

# Build Docker image
echo "Building Docker image..."
cd ../../../../..
docker build -t ${IMAGE_NAME}:latest .

# Tag image
echo "Tagging image..."
docker tag ${IMAGE_NAME}:latest ${ECR_REPO}:latest

# Push to ECR
echo "Pushing image to ECR..."
docker push ${ECR_REPO}:latest

echo ""
echo "========================================="
echo "✅ Successfully pushed ${ECR_REPO}:latest"
echo "========================================="

