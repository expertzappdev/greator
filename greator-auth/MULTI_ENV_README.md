# Multi-Environment Docker Configuration

This project has been configured to support multiple environments (local, dev, stage, prod) using the same Docker image with environment-specific configurations.

## Overview

The setup consists of:

- Environment-agnostic Dockerfile with build-time configuration via ARG
- Custom entrypoint script that adapts based on environment variables
- Docker Compose for local development
- GitHub Actions workflow for CI/CD
- Terraform configurations for AWS ECS deployment

## Environment Configuration Flow

1. **Build Time**: The ENVIRONMENT is set as a build argument (ARG) in the Dockerfile with a default value of "local"
2. **Container Creation**: The build ARG is converted to an ENV variable in the container
3. **Runtime**: The entrypoint script reads the ENVIRONMENT variable to determine the appropriate startup configuration

## Local Development

To run the application locally:

```bash
# Start the service using Docker Compose
docker-compose up -d

# Access Keycloak at http://localhost:8080
# Default admin credentials:
# Username: admin
# Password: admin
```

## Environment Variables

The following environment variables can be set to control the behavior:

- `ENVIRONMENT`: Sets the environment (local, dev, stage, prod). Default is "local".
  - In the Dockerfile: Set via build ARG with default "local"
  - In docker-compose.yml: Set explicitly to "local"
  - In GitHub Actions: Set from workflow input with default "dev"
  - In ECS (via Terraform): Set in container definition
- `KEYCLOAK_ADMIN`: Admin username for Keycloak.
- `KEYCLOAK_ADMIN_PASSWORD`: Admin password for Keycloak.

## Docker Build Arguments

When building the Docker image directly:

```bash
# Build for a specific environment
docker build --build-arg ENVIRONMENT=dev -t auth-service:dev .

# Run with the build-time environment
docker run -p 8080:8080 auth-service:dev

# Override the environment at runtime
docker run -p 8080:8080 -e ENVIRONMENT=stage auth-service:dev
```

## GitHub Actions Workflow

The CI/CD pipeline is configured to build and deploy images for different environments. You can trigger a workflow manually with the following parameters:

- `version`: The version tag for the image.
- `environment`: The target environment (dev, stage, prod). This is passed as a build arg to the Docker image.
- `aws_role_to_assume`: The AWS IAM role to assume.
- `aws_region`: The AWS region to deploy to.

## Terraform Deployment

To deploy using Terraform:

1. Navigate to the terraform directory:

   ```bash
   cd terraform
   ```

2. Initialize Terraform:

   ```bash
   terraform init
   ```

3. Create a tfvars file for your environment (e.g., `dev.tfvars`):

   ```
   environment = "dev"
   execution_role_arn = "arn:aws:iam::123456789012:role/ecsTaskExecutionRole"
   task_role_arn = "arn:aws:iam::123456789012:role/ecsTaskRole"
   ecr_repository_url = "123456789012.dkr.ecr.eu-central-1.amazonaws.com/auth-service"
   keycloak_admin_password = "my-secure-password"
   ecs_cluster_id = "my-ecs-cluster"
   subnet_ids = ["subnet-12345", "subnet-67890"]
   security_group_ids = ["sg-12345"]
   target_group_arn = "arn:aws:elasticloadbalancing:eu-central-1:123456789012:targetgroup/auth-service/abcdef"
   ```

4. Apply the Terraform configuration:
   ```bash
   terraform apply -var-file=dev.tfvars
   ```

## Environment-Specific Configurations

The entrypoint script in `docker-entrypoint.sh` handles different startup configurations based on the `ENVIRONMENT` variable:

- `local` & `dev`: Uses development mode (`start-dev`) with realm import
- `stage`: Uses optimized mode with realm import
- `prod` & `live`: Uses optimized mode with HTTPS certificates
