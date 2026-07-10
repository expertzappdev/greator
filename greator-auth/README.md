# Greator Auth

This project sets up a Keycloak authentication server for the Greator application.

## Prerequisites

- Ensure you have Docker and Docker Compose installed on your machine.

## Setup

### Keycloak Configuration

The Keycloak server is configured using the `greator-realm.json` file, which defines the realm, clients, and users. Should be used only for local development.

### Dockerfile

The Dockerfile for the Keycloak server uses the latest Keycloak image and sets up the environment variables and realm configuration:

```dockerfile
# Use the latest Keycloak image which might contain additional utilities
FROM keycloak/keycloak:latest

# Optionally, omit jq installation if it's not necessary for your Keycloak setup
# Uncomment the following lines only if jq is needed and microdnf is present in the latest image
# USER root
# RUN microdnf install -y jq && microdnf clean all

# Copy Keycloak realm configuration file if necessary
COPY [greator-realm.json](http://_vscodecontentref_/0) /opt/keycloak/data/import/

# Set environment variables for Keycloak
ENV KEYCLOAK_ADMIN=admin
ENV KEYCLOAK_ADMIN_PASSWORD=admin

# Start Keycloak with realm import option
ENTRYPOINT ["/opt/keycloak/bin/kc.sh", "start-dev", "--import-realm"]
```

## How the Realm Import Works

The Keycloak container is configured to:

1. Copy the `greator-realm.json` file into the container at `/opt/keycloak/data/import/realm.json`
2. Use Keycloak's built-in import functionality to import the realm at startup
3. The realm will be available immediately after the container starts

## Verifying Import Success

After deployment, you can verify the realm was imported correctly by:

1. Accessing the Keycloak admin console at `https://your-keycloak-url/auth/admin/`
2. Logging in with the admin credentials
3. Checking that the Greator realm appears in the realm dropdown list

## Troubleshooting

If the realm import fails:

1. Check the Keycloak logs in CloudWatch (`/ecs/auth-service`)
2. Verify that the realm JSON file is valid
3. Manually import the realm through the admin console if needed

## Additional Documentation

For more information on Keycloak realm configuration, see:

- [Keycloak Docker Documentation](https://www.keycloak.org/server/containers)
- [Keycloak Realm Import Documentation](https://www.keycloak.org/docs/latest/server_admin/#_export_import)
