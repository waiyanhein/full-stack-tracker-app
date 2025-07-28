#!/bin/bash
set -e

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

minikube service location-tracker-api