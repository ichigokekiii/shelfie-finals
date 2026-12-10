# Shelfie

Group 3's ITELEC3C Laravel final project. Shelfie helps sellers turn one photo into several secondhand listings and helps buyers find, save, and ask about them.

## Stack

| Folder | What it is |
|---|---|
| `backend/` | Laravel: JSON API for the React app, Blade admin panel, migrations and tests |
| `frontend/` | React with Vite, in JavaScript, styled with Tailwind |
| `scripts/` | Check scripts for the code |

Supabase holds the Postgres database and the photos. Laravel handles registration, login and roles. A hosted Qwen vision model suggests items in a photo.

## Setup

You need PHP 8.4 or newer (with `pdo_pgsql`, `pdo_sqlite` and `gd`), Composer, and Node 22.22.2 or newer.

### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Fill in `backend/.env`. Ask the project owner for the values privately and never commit them.

- `DB_URL`: the Supabase **Session pooler** connection string, with `?sslmode=require` at the end.
- `SHELFIE_STORAGE`: set it to `supabase` to keep photos in Supabase Storage.
- `SUPABASE_*`: the Storage S3 connection settings and the public address of `listing-photos`.
- `QWEN_API_KEY`: only needed for photo detection.

The Supabase project needs a private bucket named `uploads` and a public bucket named `listing-photos`.

No Supabase values yet? Set `DB_CONNECTION=sqlite` in `.env`, leave `DB_URL` empty, keep `SHELFIE_STORAGE=local`, and run `touch database/database.sqlite`. Photos then stay in `backend/storage/`.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before seeding the admin account.

```bash
npm ci
npm run build
php artisan migrate
php artisan db:seed --class=CategorySeeder
php artisan db:seed --class=AdminSeeder
php artisan storage:link
php artisan serve
```

Open the [Blade admin login](http://localhost:8000/admin/login) and sign in with the seeded account.

### Frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open [Shelfie home](http://localhost:5173/) to see the public home page.
The [health check](http://localhost:5173/health) should say **Database connected**.

If you use different ports, set `APP_FRONTEND_URL` in `backend/.env` to the React address and include its host and port (for example, `localhost:5180`) in `SANCTUM_STATEFUL_DOMAINS`. Set `API_PROXY_TARGET` when starting Vite to point at Laravel. The demo launcher already sets the return address from `WEB_PORT`. Open both apps using `localhost` so they share the session cookie. For a separate production admin host, set `VITE_ADMIN_URL` to the full Laravel dashboard URL before building React.

## Checks

From the project root, this runs the backend and frontend tests and builds both apps' assets:

```bash
bash scripts/check.sh
```

## Demo without Qwen

No key, no network, no cost. Set this in `backend/.env`:

```
SHELFIE_DETECTOR=fake
```

Detection then returns four canned items (jacket, textbook, kettle, plant) whatever photo is uploaded. Their boxes match the sample shelf photo in `frontend/src/sample/shelf.svg`, so upload that picture for outlines that land on the objects. Set `SHELFIE_DETECTOR=qwen` (the default) to use the real model again. The canned items live in `backend/resources/demo/canned-items.json`.

## Photo detection test

Needs a Qwen key. Each run is a paid call. Use a JPEG or PNG under 10 MB that is saved upright. Photos in `backend/storage/app/private/` stay out of Git.

```bash
cd backend
php artisan shelfie:detect storage/app/private/spike/photo-1.jpg --raw | tee storage/app/private/spike/photo-1.json
```

`--raw` prints the corners exactly as the model gave them, which is what shows whether it uses pixels or a 0 to 1000 scale (set `QWEN_BOX_FORMAT` to `pixels` or `thousand`). `--raw` always calls the real model, so it needs a real key even when `SHELFIE_DETECTOR=fake`. Without `--raw` the boxes are fractions of the photo, as the app uses them.

To see the boxes on the photo (add `--thousand` if the `--raw` numbers are on a 0 to 1000 scale):

```bash
php ../scripts/draw-boxes.php storage/app/private/spike/photo-1.jpg storage/app/private/spike/photo-1.json storage/app/private/spike/photo-1-boxes.jpg
```
