# Shelfie

Group 3's ITELEC3C Laravel final project. Shelfie helps sellers turn one photo into several secondhand listings and helps buyers find, save, and ask about them.

## Stack

| Folder | What it is |
|---|---|
| `backend/` | Laravel: JSON API for the React app, Blade admin panel, migrations and tests |
| `frontend/` | React with Vite, in JavaScript, styled with Tailwind |
| `scripts/` | Check scripts for the code |

Supabase holds the Postgres database and the photos. Laravel handles registration, login and roles. A hosted Qwen vision model suggests items in a photo. Setup steps are added in phase PH1 after they are tested from a fresh clone.
