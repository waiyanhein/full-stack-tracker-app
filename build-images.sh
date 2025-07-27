#!/bin/bash

set -e

# 🔍 Check if Minikube is running
if ! minikube status | grep -q "host: Running"; then
  echo "❌ Minikube is not running. Please start it first:"
  echo "   minikube start --driver=docker"
  exit 1
fi

cd api/

# 🧩 Config
API_IMAGE_PREFIX="location-tracker-api"
# 👤 Prompt for version input
read -p "Enter image version (e.g. v1, v2, local): " VERSION
VERSION=${VERSION:-local}  # Default to "local" if user presses Enter

IMAGE_NAME="${API_IMAGE_PREFIX}:${VERSION}"
echo "📦 Building Docker image: $IMAGE_NAME"
docker build -t "$IMAGE_NAME" .

echo "📦 Loading image into Minikube..."
minikube image load "$IMAGE_NAME"

cd ../