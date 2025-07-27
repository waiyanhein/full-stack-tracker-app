#!/bin/bash

# Fail on error
set -e

export DB_USER=root
export DB_PASSWORD=password
export DB_NAME=root
export DB_HOST=postgres

DATABASE_URL="postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:5432/${DB_NAME}?sslmode=disable"

kubectl create secret generic "database-url" \
    --from-literal=DATABASE_URL="${DATABASE_URL}" \
    --dry-run=client -o yaml | kubectl apply -f -

# kubectl apply -k kuztomize/overlays/minikube/
kustomize build kustomize/overlay/local/ | envsubst | kubectl apply -f -

kubectl rollout restart deployment location-tracker

echo "📂 Running Dbmate migration job..."
# Delete previous job if exists (Kubernetes won't re-run completed jobs by default)
kubectl delete job run-dbmate-migrations --ignore-not-found
kubectl apply -f kustomize/base/dbmate-job.yaml

echo "✅ Changed applied to Kubernetes"
