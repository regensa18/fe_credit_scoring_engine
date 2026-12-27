# Stage 1: build the static files.
FROM node:26-slim AS build
WORKDIR /app

# Dependencies first, so code changes don't reinstall them.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: serve them with nginx. This image already runs as a non-root user.
FROM nginxinc/nginx-unprivileged:stable-alpine

# Where nginx forwards API calls. Override with -e or in compose.
ENV ENGINE_URL=http://host.docker.internal:8000 \
    GENERATOR_URL=http://host.docker.internal:8001

# The base image fills in both URLs when the container starts.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1