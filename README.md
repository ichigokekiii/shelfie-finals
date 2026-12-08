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

## Checks

From the project root, this runs the backend and frontend tests and builds both apps' assets:

```bash
bash scripts/check.sh
```

## Photo detection test

Needs a Qwen key. Each run is a paid call. Use a JPEG or PNG under 10 MB that is saved upright. Photos in `backend/storage/app/private/` stay out of Git.

```bash
cd backend
php artisan shelfie:detect storage/app/private/spike/photo-1.jpg | tee storage/app/private/spike/photo-1.json
```

To see the boxes on the photo (add `--thousand` if the numbers are on a 0 to 1000 scale):

```bash
php ../scripts/draw-boxes.php storage/app/private/spike/photo-1.jpg storage/app/private/spike/photo-1.json storage/app/private/spike/photo-1-boxes.jpg
```
