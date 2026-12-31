#!/bin/sh
# Builds the admin portal for Vercel, where it is served under /admin on the shop's own domain.
set -eu
pnpm nx build admin --baseHref=/admin/
rm -rf dist/vercel-admin
mkdir -p dist/vercel-admin/admin
cp -R dist/apps/admin/browser/. dist/vercel-admin/admin/
# Point the portal at the API on the same domain, and fail if the tag has changed.
page=dist/vercel-admin/admin/index.html
sed -i 's#name="api-url" content="http://localhost:8000"#name="api-url" content="/api"#' "$page"
grep -q 'name="api-url" content="/api"' "$page"
