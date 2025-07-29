#!/bin/bash

# Exit on error and undefined variable
set -eu

# ============================
# 🚀 Parse CLI flags
# ============================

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

if [ -z "$IMAGE_VERSION" ]; then
  echo "❌ Error: --version flag is required (e.g. --version=v1.0.0)"
  exit 1
fi

# ============================
# 🔐 Define secrets and credentials
# ============================

# These would normally come from GitHub Secrets, AWS SSM, Vault, etc.
export IMAGE_VERSION=$IMAGE_VERSION
export DB_USER=root
export DB_PASSWORD=password
export DB_NAME=root
export DB_HOST=postgres
export DB_PORT=5432
export DATABASE_URL="postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}?sslmode=disable"

# ============================
# 🔐 Helper: Create or update secrets
# ============================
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

# ============================
# 🔐 Create required Kubernetes secrets
# ============================
echo "🔐 Creating/updating secrets..."
create_secret database-url DATABASE_URL "$DATABASE_URL"
create_secret auth-token-private-key AUTH_TOKEN_PRIVATE_KEY "production-fake-jwt-token-private-key"
create_secret auth-token-expires-in AUTH_TOKEN_EXPIRES_IN "2592000"

# ============================
# 🚢 Deploy application via Kustomize
# ============================
echo "🚀 Deploying app with image version: $IMAGE_VERSION"
kustomize build ./kustomize/overlay/local/api | envsubst | kubectl apply -f -

# ============================
# 🔁 Restart Deployments
# ============================
echo "♻️ Restarting deployments..."
kubectl rollout restart deployment location-tracker-api postgres

# ============================
# ⏳ Wait for Postgres readiness
# ============================
echo "⏳ Waiting for Postgres pod to be ready..."
kubectl wait --for=condition=ready pod -l app=postgres --timeout=60s

# ============================
# 🛠️ Run dbmate migration job
# ============================
echo "📂 Running Dbmate migration job..."
kubectl delete job run-dbmate-migrations --ignore-not-found

envsubst < ./kustomize/base/data/dbmate-job.yaml | kubectl apply -f -

# Optional: Wait and stream logs (comment out if not needed)
echo "⏱️ Waiting for dbmate job to complete..."
kubectl wait --for=condition=complete job/run-dbmate-migrations --timeout=60s || {
  echo "❌ Dbmate job failed or timed out"
  exit 1
}

echo "📜 Dbmate job logs:"
kubectl logs -l job-name=run-dbmate-migrations --tail=100

# ============================
# ✅ Done
# ============================
echo "✅ Changes applied to Kubernetes successfully!"
