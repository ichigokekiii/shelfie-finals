#!/usr/bin/env bash
# Rebuilds SHELFIE-HANDBOOK.pdf from handbook/handbook.md.
# Needs pandoc and Google Chrome. Set CHROME to use another Chrome or Chromium binary.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

pandoc "$here/handbook/handbook.md" --standalone --toc --toc-depth=2 \
  --css "$here/handbook/style.css" --embed-resources \
  --metadata pagetitle="Shelfie handbook" -o "$tmp/handbook.html"

"$chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$here/SHELFIE-HANDBOOK.pdf" "file://$tmp/handbook.html" >/dev/null 2>&1

echo "Built SHELFIE-HANDBOOK.pdf"
