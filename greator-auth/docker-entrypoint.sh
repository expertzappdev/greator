#!/bin/bash
set -e

# Set default environment if not explicitly set (fallback to "local")
# This allows for the environment to be set either in the Dockerfile (ENV) or at runtime
export ENVIRONMENT=${ENVIRONMENT:-local}
echo "Starting Keycloak in $ENVIRONMENT environment"

# Apply environment-specific configurations
case "$ENVIRONMENT" in
    local)
        echo "Using local development configuration"
        exec /opt/keycloak/bin/kc.sh start-dev --import-realm
        ;;
    dev)
        echo "Using development environment configuration"
        exec /opt/keycloak/bin/kc.sh start --import-realm
        ;;
    stage)
        echo "Using staging environment configuration"
        exec /opt/keycloak/bin/kc.sh start --optimized --import-realm
        ;;
    prod|live)
        echo "Using production environment configuration"
        exec /opt/keycloak/bin/kc.sh start --optimized --https-certificate-file=/opt/keycloak/conf/tls.crt --https-certificate-key-file=/opt/keycloak/conf/tls.key
        ;;
    *)
        echo "Unknown environment: $ENVIRONMENT, using default configuration"
        exec /opt/keycloak/bin/kc.sh start-dev --import-realm
        ;;
esac 