#!/usr/bin/env bash
# Runs every check and stops at the first failure.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "== Backend tests"
(cd "$root/backend" && php artisan test)

echo "== Admin assets build"
(cd "$root/backend" && npm run build)

echo "== Frontend tests"
(cd "$root/frontend" && npm run test -- --run)

echo "== Frontend build"
(cd "$root/frontend" && npm run build)

echo "All checks passed"
