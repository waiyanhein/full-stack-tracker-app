#!/bin/bash

# Fail on any error or unset variable
set -eu

is_tunnel_running() {
  IP=$(kubectl get svc location-tracker-api -o=jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null)
  if [[ "$IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    return 0  # tunnel is working
  else
    return 1  # no IP = tunnel not running
  fi
}

if is_tunnel_running; then
  echo "✅ Minikube tunnel is running. LoadBalancer IP is available."
else
  echo ""
  echo "❌ Minikube tunnel is NOT running or LoadBalancer IP not assigned."
  echo "👉 Run this in a separate terminal: sudo minikube tunnel"
  echo ""
  exit 1
fi

# Initialize variables
RAW_URL=""
IMAGE_VERSION=""

# Parse flags
for arg in "$@"; do
  case $arg in
    --api-url=*)
      RAW_URL="${arg#*=}"
      ;;
    --version=*)
      IMAGE_VERSION="${arg#*=}"
      ;;
    *)
      echo "❌ Unknown argument: $arg"
      echo "Usage: $0 --api-url=URL --version=VERSION"
      exit 1
      ;;
  esac
done

# ❌ Validate inputs
if [[ -z "$RAW_URL" ]]; then
  echo "❌ Error: --api-url is required (e.g. --api-url=http://127.0.0.1:58383)"
  exit 1
fi

if [[ -z "$IMAGE_VERSION" ]]; then
  echo "❌ Error: --version is required (e.g. --version=v1.0.0)"
  exit 1
fi

# ✅ Set environment variables
export IMAGE_VERSION
export VITE_API_BASE_URL="\"$RAW_URL\""
export VITE_APP_ENV="production"

echo "✅ Using LoadBalancer URL: $RAW_URL"
echo "✅ Using image version: $IMAGE_VERSION"

# 🔧 Build and deploy with Kustomize
kustomize build kustomize/overlay/local/ui | envsubst | kubectl apply -f -

# 🔁 Restart deployment
kubectl rollout restart deployment location-tracker-ui

echo "✅ Changes applied to Kubernetes"
