# GitHub Actions Workflows

This directory contains CI/CD workflows for automated testing and deployment.

## Workflows

### `ci.yml`
Continuous Integration pipeline that runs on pull requests and pushes:
- Runs unit tests
- Builds Docker images (validation)
- Performs code quality checks

### `deploy-dev.yml`
Deploys to development environment:
- Triggers on push to `main`, `develop`, or `feature/**` branches
- Builds and pushes Docker image to ECR
- Updates ECS service in dev environment

### `deploy-prod.yml`
Deploys to production environment:
- Triggers on push to `production` or `main` branch
- Requires manual confirmation for safety
- Creates production-tagged images
- Updates ECS production service

## Setup Required

Before using these workflows, configure GitHub secrets:
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

See `GITHUB_ACTIONS_SETUP.md` for detailed setup instructions.

