#!/bin/sh
set -e

# Write runtime config file from environment variables
cat <<EOF > /app/dist/env-config.js
window.env = {
  REACT_APP_API_URL: "${REACT_APP_API_URL}",
  VITE_API_BASE_URL: "${VITE_API_BASE_URL}",
  ENV_VAR_SOURCE: "${ENV_VAR_SOURCE}"
};
EOF

exec "$@"