# Build it from the repository root: docker build -f apps/admin/Dockerfile .

FROM node:24-slim AS build
ENV NX_DAEMON=false NG_CLI_ANALYTICS=false
# Corepack installs the pnpm version named in package.json.
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm nx build admin

# This nginx image runs without root and listens on 8080.
FROM nginxinc/nginx-unprivileged:stable-alpine
# Where the browser finds the API. Set it when the container starts; no rebuild is needed.
ENV API_URL=http://localhost:8000
# At startup, nginx fills in API_URL, and only that, in the template.
ENV NGINX_ENVSUBST_FILTER=^API_URL$
COPY apps/admin/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/apps/admin/browser /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/"]
