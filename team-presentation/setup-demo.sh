#!/usr/bin/env bash
# Starts a safe demo of Shelfie with known logins and sample listings.
#
#   bash team-presentation/setup-demo.sh           fresh demo data and live OpenRouter detection
#   bash team-presentation/setup-demo.sh --fake    canned detection without a provider key
#   bash team-presentation/setup-demo.sh --no-ai   photo detection fails on purpose
#   bash team-presentation/setup-demo.sh --keep    restart without wiping the demo data
#
# It uses a throwaway SQLite file. It never touches the real (Supabase) database.
# Change ports like this: API_PORT=8010 WEB_PORT=5180

# Stop at the first command that fails.
set -euo pipefail

no_ai=false
fake=false
keep=false
for option in "$@"; do
  case "$option" in
    --no-ai) no_ai=true ;;
    --fake) fake=true ;;
    --keep) keep=true ;;
    *) echo "Unknown option. Use --fake, --no-ai or --keep."; exit 1 ;;
  esac
done
if [ "$fake" = true ] && [ "$no_ai" = true ]; then
  echo "Choose either --fake or --no-ai."
  exit 1
fi

API_PORT="${API_PORT:-8000}"
WEB_PORT="${WEB_PORT:-5173}"
here="$(cd "$(dirname "$0")" && pwd)"
temp_folder="${TMPDIR:-/tmp}"

# Settings given here win over the ones in backend/.env, only while this script runs.
export DB_CONNECTION=sqlite
export DB_URL=
export DB_DATABASE="${temp_folder%/}/shelfie-demo-$API_PORT.sqlite"
export SHELFIE_STORAGE=local
export SHELFIE_DETECTOR=qwen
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

mode=live
if [ "$fake" = true ]; then
  mode=fake
  export SHELFIE_DETECTOR=fake
elif [ "$no_ai" = true ]; then
  mode=off
  # The live detector checks these settings before sending anything.
  export QWEN_API_KEY=
  export QWEN_BASE_URL=http://127.0.0.1:9
  export QWEN_MODEL=demo-no-model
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

# Check Laravel's effective settings before any demo data or storage writes.
actual="$(SHELFIE_DEMO_MODE="$mode" php artisan tinker --execute='
    if (config("database.default") !== "sqlite"
        || config("database.connections.sqlite.database") !== getenv("DB_DATABASE")
        || config("database.connections.sqlite.url")
        || config("filesystems.disks.uploads.driver") !== "local"
        || config("filesystems.disks.supabase.driver") !== "local"
        || app()->configurationIsCached()) {
        echo "database";
    } elseif (config("services.qwen.detector") !== getenv("SHELFIE_DETECTOR")) {
        echo "detector";
    } elseif (getenv("SHELFIE_DEMO_MODE") === "off") {
        echo blank(config("services.qwen.key")) ? "ready" : "off";
    } elseif (getenv("SHELFIE_DEMO_MODE") === "fake") {
        echo "ready";
    } else {
        echo match (true) {
            blank(config("services.qwen.key")) => "key",
            rtrim((string) config("services.qwen.base_url"), "/") !== "https://openrouter.ai/api/v1" => "url",
            config("services.qwen.model") !== "meta/muse-ember-1.1:free" => "model",
            config("services.qwen.box_format") !== "thousand" => "box",
            default => "ready",
        };
    }
' 2>/dev/null)" || stop "Could not check the Laravel demo settings."
case "$actual" in
  ready) ;;
  database) stop "Laravel is not pointing at the demo database, so nothing was changed." ;;
  detector) stop "Laravel did not load the selected SHELFIE_DETECTOR." ;;
  off) stop "Laravel did not clear QWEN_API_KEY for --no-ai." ;;
  key) stop "Set QWEN_API_KEY for live OpenRouter detection, or use --fake." ;;
  url) stop "Set QWEN_BASE_URL to https://openrouter.ai/api/v1, or use --fake." ;;
  model) stop "Set QWEN_MODEL to meta/muse-ember-1.1:free, or use --fake." ;;
  box) stop "Set QWEN_BOX_FORMAT to thousand, or use --fake." ;;
  *) stop "Could not check the Laravel demo settings." ;;
esac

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

case "$mode" in
  live) echo "AI is LIVE: photos go to Meta Muse Ember through OpenRouter." ;;
  fake) echo "AI is FAKE: every photo gets the same four items. Use team-presentation/demo-shelf.png so the boxes land on the objects." ;;
  off) echo "AI is OFF: finding items in a photo will fail, so you can try drawing the boxes." ;;
esac
echo "Leave this terminal open. Press Ctrl+C to stop."
echo

# --no-reload makes the server keep the settings exported above.
exec php artisan serve --no-reload --port="$API_PORT"
