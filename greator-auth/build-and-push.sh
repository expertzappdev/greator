#!/bin/bash
set -e

# Configuration 
AWS_REGION=${AWS_REGION:-"eu-central-1"}
ECR_REPOSITORY="auth-service"
IMAGE_TAG="latest"
ECS_CLUSTER=${ECS_CLUSTER:-"auth-service-cluster"}
ECS_SERVICE=${ECS_SERVICE:-"auth-service"}

# Build for linux/amd64 (required for Fargate)
docker buildx create --use --name multi-platform-builder || true
docker buildx build --platform linux/amd64 --no-cache -t ${ECR_REPOSITORY}:${IMAGE_TAG} -f Dockerfile --load .

# Push to ECR
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query "Account" --output text)
ECR_REPO_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}"
docker tag ${ECR_REPOSITORY}:${IMAGE_TAG} ${ECR_REPO_URI}:${IMAGE_TAG}

aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com

# Create repo if it doesn't exist
aws ecr describe-repositories --repository-names ${ECR_REPOSITORY} --region ${AWS_REGION} || \
    aws ecr create-repository --repository-name ${ECR_REPOSITORY} --region ${AWS_REGION}

docker push ${ECR_REPO_URI}:${IMAGE_TAG}

# Force ECS service update
aws ecs update-service --cluster ${ECS_CLUSTER} --service ${ECS_SERVICE} --force-new-deployment --region ${AWS_REGION}

echo "Image pushed and ECS service updated." 