#!/usr/bin/env bash
# Starts a safe demo of Shelfie with known logins and sample listings.
#
#   bash team-presentation/setup-demo.sh           fresh demo data, then start Laravel
#   bash team-presentation/setup-demo.sh --no-ai   photo detection fails on purpose
#   bash team-presentation/setup-demo.sh --keep    restart without wiping the demo data
#
# It uses a throwaway SQLite file. It never touches the real (Supabase) database
# and never calls a real AI. Change ports like this: API_PORT=8010 WEB_PORT=5180

# Stop at the first command that fails.
set -euo pipefail

no_ai=false
keep=false
for option in "$@"; do
  case "$option" in
    --no-ai) no_ai=true ;;
    --keep) keep=true ;;
    *) echo "Unknown option: $option (use --no-ai or --keep)"; exit 1 ;;
  esac
done

API_PORT="${API_PORT:-8000}"
WEB_PORT="${WEB_PORT:-5173}"
here="$(cd "$(dirname "$0")" && pwd)"
temp_folder="${TMPDIR:-/tmp}"

# Settings given here win over the ones in backend/.env, only while this script runs.
export DB_CONNECTION=sqlite
export DB_URL=
export DB_DATABASE="${temp_folder%/}/shelfie-demo-$API_PORT.sqlite"
export SHELFIE_STORAGE=local
export SHELFIE_DETECTOR=fake
export QWEN_API_KEY=
# An address on your own laptop where nothing is listening.
export QWEN_BASE_URL=http://127.0.0.1:9
export QWEN_MODEL=demo-no-model
export APP_ENV=local
export APP_URL="http://localhost:$API_PORT"
export SANCTUM_STATEFUL_DOMAINS="localhost:$WEB_PORT,127.0.0.1:$WEB_PORT"
export SESSION_DRIVER=database
export SESSION_DOMAIN=null
export SESSION_SECURE_COOKIE=false
export CACHE_STORE=database
export QUEUE_CONNECTION=sync
export FILESYSTEM_DISK=local
export ADMIN_EMAIL=admin@demo.test
export ADMIN_PASSWORD='ShelfieAdmin2026!'

if [ "$no_ai" = true ]; then
  # Use the "real" detector with a blank key, so it fails before sending anything.
  export SHELFIE_DETECTOR=qwen
fi

cd "$here/../backend"

stop() {
  echo "STOPPED: $1"
  exit 1
}

[ -f vendor/autoload.php ] || stop "Run 'composer install' in backend/ first."
[ -f .env ] || stop "Copy backend/.env.example to backend/.env, then run 'php artisan key:generate' in backend/."
[ -f public/build/manifest.json ] || stop "Run 'npm install' and then 'npm run build' in backend/ first."
[ ! -f bootstrap/cache/config.php ] || stop "Laravel has cached settings. Run 'php artisan config:clear' in backend/ and try again."

if lsof -nP -iTCP:"$API_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  stop "Port $API_PORT is already in use. Close the other server, or pick another port: API_PORT=8020 bash team-presentation/setup-demo.sh"
fi

# SAFETY CHECK: ask Laravel which database and photo storage it will really use.
# Nothing is migrated or seeded unless the answer is the throwaway file on this laptop.
actual="$(php artisan tinker --execute='echo implode("|", [
    config("database.default"),
    config("database.connections.sqlite.database"),
    config("database.connections.sqlite.url") ?: "no-url",
    config("filesystems.disks.uploads.driver"),
    config("filesystems.disks.supabase.driver"),
    app()->configurationIsCached() ? "cached" : "not-cached",
]);')"
expected="sqlite|$DB_DATABASE|no-url|local|local|not-cached"

[ "$actual" = "$expected" ] || stop "Laravel is not pointing at the demo database, so nothing was changed."

# Photos need this shortcut from public/storage to storage/app/public.
if [ ! -e public/storage ]; then
  php artisan storage:link
fi

if [ "$keep" = true ] && [ -f "$DB_DATABASE" ]; then
  echo "Keeping your demo data."
  php artisan migrate --force
else
  echo "Making fresh demo data..."
  : > "$DB_DATABASE" # create an empty file
  php artisan migrate:fresh --force
  php artisan db:seed --class=CategorySeeder --force
  php artisan db:seed --class=AdminSeeder --force
  php "$here/demo-data.php"
fi

cat <<TEXT

Shelfie demo is ready.

  Role      Email             Password
  Admin     admin@demo.test   ShelfieAdmin2026!
  Seller    ana@demo.test     ShelfieDemo2026!
  Buyer 1   ben@demo.test     ShelfieDemo2026!
  Buyer 2   cara@demo.test    ShelfieDemo2026!

  Admin panel:  http://localhost:$API_PORT/admin/login
  Member app:   http://localhost:$WEB_PORT

Open a SECOND terminal and run:

  cd frontend
  API_PROXY_TARGET=http://localhost:$API_PORT npm run dev -- --port $WEB_PORT --strictPort

TEXT

if [ "$no_ai" = true ]; then
  echo "AI is OFF: finding items in a photo will fail, so you can try drawing the boxes."
else
  echo "AI is FAKE: every photo gets the same four items. Use team-presentation/demo-shelf.png"
  echo "so the boxes land on the objects."
fi
echo "Leave this terminal open. Press Ctrl+C to stop."
echo

# --no-reload makes the server keep the settings exported above.
exec php artisan serve --no-reload --port="$API_PORT"
