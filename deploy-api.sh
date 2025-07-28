#!/bin/bash

# Fail on error
set -eu  # Fail on unset variables and any error

# Parse --version flag
IMAGE_VERSION=""
for arg in "$@"; do
  case $arg in
    --version=*)
      IMAGE_VERSION="${arg#*=}"
      shift
      ;;
    *)
      echo "❌ Unknown option: $arg"
      echo "Usage: $0 --version=IMAGE_VERSION"
      exit 1
      ;;
  esac
done

# Check if version is set and not empty
if [ -z "$IMAGE_VERSION" ]; then
  echo "❌ Error: --version flag is required (e.g. --version=v1)"
  exit 1
fi

# set the credentials for the deployment
# @IMPORTANT - in the real-world these credentials/ secrets will be coming from a secure place.
# for example, if we are using Github actions, they will be coming from the Github secrets.
# or they can be coming from the AWS secrets manager/ SSM parameter store. (the list goes on)
# But they will not be hardcoded here for sure.
export IMAGE_VERSION=$IMAGE_VERSION
export DB_USER=root
export DB_PASSWORD=password
export DB_NAME=root
export DB_HOST=postgres

create_secret() {
  local secret_name="$1"
  local env_key="$2"
  local env_value="$3"

  if [[ -z "$secret_name" || -z "$env_key" || -z "$env_value" ]]; then
    echo "❌ Usage: create_secret <secret_name> <env_var_name> <env_var_value>"
    return 1
  fi

  kubectl create secret generic "$secret_name" \
    --from-literal="$env_key=$env_value" \
    --dry-run=client -o yaml | kubectl apply -f -
}

DATABASE_URL="postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:5432/${DB_NAME}?sslmode=disable"

create_secret database-url DATABASE_URL "postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:5432/${DB_NAME}?sslmode=disable"
create_secret auth-token-private-key AUTH_TOKEN_PRIVATE_KEY "production-fake-jwt-token-private-key"
create_secret auth-token-expires-in AUTH_TOKEN_EXPIRES_IN "2592000"

kustomize build ./kustomize/overlay/local/api | envsubst | kubectl apply -f -

kubectl rollout restart deployment location-tracker-api postgres

echo "📂 Running Dbmate migration job..."
# Delete previous job if exists (Kubernetes won't re-run completed jobs by default)
kubectl delete job run-dbmate-migrations --ignore-not-found
envsubst < ./kustomize/base/data/dbmate-job.yaml | kubectl apply -f -

echo "✅ Changed applied to Kubernetes"
