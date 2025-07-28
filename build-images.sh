#!/bin/bash

set -eu  # Fail on unset variables and any error

# Parse --version flag
VERSION=""
for arg in "$@"; do
  case $arg in
    --version=*)
      VERSION="${arg#*=}"
      shift
      ;;
    *)
      echo "❌ Unknown option: $arg"
      echo "Usage: $0 --version=VERSION"
      exit 1
      ;;
  esac
done

# Check if version is set and not empty
if [ -z "$VERSION" ]; then
  echo "❌ Error: --version flag is required (e.g. --version=v1)"
  exit 1
fi

echo ""
echo "🚀 Using version: $VERSION"
echo "============================"

# =============================
# 📦 Build & load API image
# =============================
API_IMAGE_NAME="location-tracker-api:${VERSION}"

echo ""
echo "📁 Building API image: $API_IMAGE_NAME"
cd ./api/
docker build -t "$API_IMAGE_NAME" .
echo "🐳 Loading API image into Minikube..."
minikube image load "$API_IMAGE_NAME"
cd ../

# =============================
# 📦 Build & load Migrations image
# =============================
MIGRATIONS_IMAGE_NAME="location-tracker-migrations:${VERSION}"

echo ""
echo "📁 Building Migrations image: $MIGRATIONS_IMAGE_NAME"
cd ./migrations/
docker build -t "$MIGRATIONS_IMAGE_NAME" .
echo "🐳 Loading Migrations image into Minikube..."
minikube image load "$MIGRATIONS_IMAGE_NAME"
cd ../

# =============================
# 📦 Build & load ui image
# =============================
UI_IMAGE_NAME="location-tracker-ui:${VERSION}"

echo ""
echo "📁 Building Migrations image: $UI_IMAGE_NAME"
cd ./ui/
docker build -t "$UI_IMAGE_NAME" .
echo "🐳 Loading UI image into Minikube..."
minikube image load "$UI_IMAGE_NAME"
cd ../

echo ""
echo "✅ All images built and loaded into Minikube successfully!"
