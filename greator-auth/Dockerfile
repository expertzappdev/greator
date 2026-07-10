# This Dockerfile supports different platforms:
# - ARM64 for local development on MacBooks
# - AMD64 for AWS Fargate deployments

# Build arguments to control platform and environment
ARG PLATFORM=linux/arm64
ARG ENVIRONMENT=local
ARG KEYCLOAK_VERSION=26.2.4

# Set platform based on environment (ARM64 for local, AMD64 for others)
FROM --platform=${PLATFORM} quay.io/keycloak/keycloak:${KEYCLOAK_VERSION} as builder

# Build-time environment variables
ENV KC_HEALTH_ENABLED=true
ENV KC_METRICS_ENABLED=true
ENV KC_DB=postgres
ENV KC_FEATURES=admin-fine-grained-authz,ciba,client-policies,docker,impersonation,token-exchange,preview
ENV KC_HTTP_RELATIVE_PATH=/auth
ENV KC_SPI_CONTENT_SECURITY_POLICY_PROVIDER=hardcoded
ENV KC_SPI_CONTENT_SECURITY_POLICY_HARDCODED_POLICY="default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; frame-ancestors * data:; frame-src * data:;"

# Copy configuration files
COPY greator-realm.json /opt/keycloak/data/import/realm.json

# Build optimized Keycloak
RUN /opt/keycloak/bin/kc.sh build \
    --features=admin-fine-grained-authz,ciba,client-policies,docker,impersonation,token-exchange,preview \
    --http-relative-path=/auth \
    --spi-content-security-policy-provider=hardcoded \
    --spi-content-security-policy-hardcoded-policy="default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; frame-ancestors * data:; frame-src * data:;"

FROM --platform=${PLATFORM} quay.io/keycloak/keycloak:${KEYCLOAK_VERSION}

# Copy from builder stage
COPY --from=builder /opt/keycloak/lib/quarkus/ /opt/keycloak/lib/quarkus/
COPY --from=builder /opt/keycloak/providers/ /opt/keycloak/providers/

# Ensure realm import works
USER root
RUN mkdir -p /opt/keycloak/data/import
COPY greator-realm.json /opt/keycloak/data/import/realm.json
RUN chmod -R 755 /opt/keycloak/data

# Add config files
COPY keycloak.conf /opt/keycloak/conf/

# Copy our custom entrypoint script and make it executable
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh
USER 1000

# Runtime environment variables
ENV KC_PROXY_ADDRESS_FORWARDING=true
ENV KC_PROXY=edge
ENV KC_HOSTNAME_STRICT_HTTPS=false
ENV KC_HOSTNAME_STRICT_BACKCHANNEL=false
ENV KC_HOSTNAME_URL_STRICT_HTTPS=false
ENV KC_SPI_CONTENT_SECURITY_POLICY_PROVIDER=hardcoded
ENV KC_SPI_CONTENT_SECURITY_POLICY_HARDCODED_POLICY="default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; frame-ancestors * data:; frame-src * data:;"
ENV KC_IMPORT_REALM_IMPORT=true
ENV KC_IMPORT_REALM_IMPORT_DIR=/opt/keycloak/data/import

# Set environment variable from the build arg
ENV ENVIRONMENT=${ENVIRONMENT}

# Default admin credentials (can be overridden at runtime)
ENV KEYCLOAK_ADMIN=admin
ENV KEYCLOAK_ADMIN_PASSWORD=admin

ENTRYPOINT ["/docker-entrypoint.sh"]
