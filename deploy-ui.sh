#!/bin/bash

# Fail on error
set -e

# 🌐 Prompt for LoadBalancer URL
read -p "🌐 Enter LoadBalancer URL (e.g., http://127.0.0.1:58383): " RAW_URL

# ❌ Check if empty
if [[ -z "$RAW_URL" ]]; then
  echo "❌ LoadBalancer URL is required. Aborting."
  exit 1
fi

# 📦 Prompt for image version
read -p "📦 Enter image version to deploy (e.g., v1.0.0): " IMAGE_VERSION
if [[ -z "$IMAGE_VERSION" ]]; then
  echo "❌ IMAGE_VERSION is required. Aborting."
  exit 1
fi

# Set the environment variables for the FE.
# @NOTE - FE is a SPA application and the environment variables values are not sensitive.
export IMAGE_VERSION
# ✅ Wrap in double quotes
export VITE_API_BASE_URL="\"$RAW_URL\""
# This can be set as part of CICD pipeline in the real-world deployment.
export VITE_APP_ENV="production"

echo "✅ Using LoadBalancer URL: $RAW_URL"

# kustomize build kustomize/overlay/local/frontend | envsubst | tee /tmp/rendered.yaml

kustomize build kustomize/overlay/local/ui | envsubst | kubectl apply -f -

kubectl rollout restart deployment location-tracker-ui

echo "✅ Changed applied to Kubernetes"
