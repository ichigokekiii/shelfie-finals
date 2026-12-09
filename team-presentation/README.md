# Team presentation pack

Files for the two teammates who build the PowerPoint.

| File | What it is |
|---|---|
| [SLIDE-FLOW.md](SLIDE-FLOW.md) | 14 slides (about 12 minutes). Each has a title, what it is about, speaker text to paste, and what to show with the steps to reach it. Starts with a rubric map. |
| [SLIDE-FLOW.pdf](SLIDE-FLOW.pdf) | The same slide flow as a PDF, with the screenshots and simple diagrams placed on each slide and colored status tags. Rebuild with `python3 build-slideflow-pdf.py`. |
| [SHELFIE-HANDBOOK.pdf](SHELFIE-HANDBOOK.pdf) | A handbook of the whole system for readers new to Laravel and React. Read it before the slide flow. |
| `handbook/handbook.md` | The source of the PDF. |
| `build-pdf.sh` | Rebuilds the PDF after you edit `handbook/handbook.md`. Needs pandoc and Google Chrome. |
| `screenshots/` | Existing screenshots named by slide number. |

## About the screenshots

Most files in `screenshots/` are small (400 px wide) reference images taken during development. The register, login and 403 images are 1280 px wide and good for slides. For a sharp slide image, recapture the screen at 1280 px wide by following the steps in the matching slide. The `s15-*` admin images show the `ph7-admin` branch, which is not merged into `main` yet. Screens marked **[SAMPLE DATA]** in the slide flow show fixed sample content, so say so when you present them.

## Demo data without touching Supabase

Never point a demo or screenshot run at the real Supabase database. Use a throwaway SQLite file. From the `backend/` folder, in one terminal:

```bash
export DB_URL= DB_CONNECTION=sqlite DB_DATABASE=/tmp/shelfie-demo.sqlite SHELFIE_STORAGE=local
export ADMIN_EMAIL=admin@demo.test ADMIN_PASSWORD=choose-a-password
touch "$DB_DATABASE"
php artisan migrate --force
php artisan db:seed --class=CategorySeeder
php artisan db:seed --class=AdminSeeder
php artisan serve
```

In a second terminal run the React app from `frontend/` with `npm run dev`. The handbook, chapter 10, has the full setup and a command that adds sample listings.

## Status

Written 9 December 2026. Marketplace routes were still being built by Remiel and Glenn. Before presenting, ask the owner which slides moved from sample data to real, and update the tags.
