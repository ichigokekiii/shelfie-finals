# Start here

This handbook is for you if you have never used Laravel or React and you need to explain Shelfie in the Q&A.

## What Shelfie is

Shelfie is a website for selling secondhand things. You take **one** photo of a shelf, closet or table. The system suggests the items it can see. You pick the ones you want to sell, give each a price, and publish them as separate listings. A **listing** is one item for sale, with its own photo, price and description.

Buyers browse the listings, save the ones they like, message the seller and ask to buy.

It is made of two programs that talk to each other:

| Part | What it does | Folder |
|---|---|---|
| Laravel (written in PHP) | The **backend**: the program on the server. It checks who you are, checks what you type, and reads and writes the database. | `backend/` |
| React (written in JavaScript) | The **frontend**: the pages you see and click in the browser. | `frontend/` |

The two talk through a **REST API**. An API is a list of addresses that one program offers to another. For example, React asks `GET /api/listings` and Laravel answers with the list of items as text in a format called **JSON**.

The admin panel is different. Laravel draws those pages itself with **Blade**, its template language.

> **Say this in the Q&A:** Shelfie turns one photo into several secondhand listings. Laravel is the REST API backend, React is the frontend for members, and the admin panel is built with Blade.

## Who uses it

| Who | Meaning |
|---|---|
| Guest | Someone who has not signed in. Can look but not act. |
| Member | Someone with an account. The same account can sell and buy, so "seller" and "buyer" are two things a member does. |
| Admin | Runs the site: categories, hiding or deleting listings, blocking members. |

The database stores only two roles, `member` and `admin`.

## The problem we solve

People keep usable things they no longer need, because photographing and describing each one takes too long. Shelfie cuts that work down to one photo.

## The link to the Sustainable Development Goals

The course asks every project to support at least one Sustainable Development Goal (SDG), a goal set by the United Nations. Our proposal names two targets.

| Target | What it is about | How Shelfie relates |
|---|---|---|
| SDG 12.5 (main one) | Reduce waste through prevention, reduction, recycling and reuse | Reselling an item keeps it in use instead of throwing it away |
| SDG 11.6 | Reduce the environmental impact of cities, including waste | Local resale can keep usable goods out of city waste |

These are the benefits we **intend**. We have not measured any reduction in waste, so do not claim one.

> **Say this in the Q&A:** Shelfie supports SDG target 12.5 by making it quick to resell things instead of throwing them away. It is an intended benefit that we have not measured.

## What works today

Checked on 10 December 2026.

| Feature | State |
|---|---|
| Register, log in, log out | Works |
| One photo to several listings | Works |
| Add, edit and delete a listing by hand | Works |
| Browse, search, filter, save | Works |
| Messages between buyer and seller | Works |
| Purchase requests: ask, accept, decline, cancel | Works |
| Admin panel: categories, hide or delete listings, block members, API docs page | Works |
| Automated tests | 454 backend tests and 373 frontend tests passed |

### About the AI

Be honest about this if asked.

- The code and settings are named "Qwen" (for example the file `QwenVision.php`), because we first planned to use the Qwen model.
- We had no free Qwen access, so the team switched to **Meta Muse Ember**, a free model reached through a service called **OpenRouter**. Only the private settings file changed.
- The real model was tried on one photo, three times, and found all 9 items each time. One photo is a very small test. A free model can also be slow or find nothing.
- The demo uses **live OpenRouter detection** by default. Start it with `--fake` for offline practice. The fake detector returns the same jacket, textbook, kettle, and plant for every photo.
- If detection fails, the seller draws the boxes by hand and can still publish.

### What is not finished or not tested

- The real AI was tested on one photo only. The plan asked for three.
- We have not tested two Accept clicks on the same item arriving at the exact same moment on the real database (Postgres).
- No automated test checks the layout on phone screens. That was checked by hand.
- The final sign-off of our own acceptance checklist is still open.
- There is no online payment or delivery. A purchase request only records that the two people agreed.

## How to run it on your laptop

You will use a **terminal**: a window where you type commands. The practice setup uses a throwaway database on your own laptop, so you cannot break anything.

### What you need first

| Tool | Version | Check it with |
|---|---|---|
| PHP, with the `gd` and `pdo_sqlite` extensions | 8.4 or newer | `php -v` and `php -m` |
| Composer (installs PHP libraries) | any recent | `composer --version` |
| Node.js (runs the JavaScript tools) | 22.22.2 or newer | `node -v` |

The scripts are written for a Mac or Linux terminal. We have not tried them on Windows.

### The first time only

Start in the project folder.

1. Install the backend and build the admin styles.

    ```bash
    cd backend
    composer install
    npm install
    npm run build
    ```

2. Create your settings file, only if you do not already have one. `cp -n` will not overwrite an existing file.

    ```bash
    cp -n .env.example .env
    php artisan key:generate
    ```

    Skip `key:generate` if somebody gave you a filled-in `.env`.

3. Install the frontend.

    ```bash
    cd ../frontend
    npm install
    cd ..
    ```

### Every time

1. In the first terminal, from the project folder, start Laravel with demo data. Leave this window open.

    ```bash
    bash team-presentation/setup-demo.sh
    ```

    Live detection needs the team's OpenRouter settings in `backend/.env`. Use `--fake` if you do not have them.

2. In a second terminal, start React.

    ```bash
    cd frontend
    npm run dev
    ```

3. Open the member app at <http://localhost:5173>.
4. Open the admin panel at <http://localhost:8000/admin/login>.

To stop, press `Ctrl+C` in both terminals.

| Add this to the setup command | What changes |
|---|---|
| (nothing) | Starts with fresh demo data and live OpenRouter detection |
| `--keep` | Keeps the data from last time. Works with any detection mode. |
| `--fake` | Returns the same four items for every photo without a provider key |
| `--no-ai` | Photo detection fails on purpose, so you can practise drawing boxes |

When practising with `--fake`, upload `team-presentation/demo-shelf.png`. The fake detector's boxes are placed to match it.

## Logins

These accounts exist only in the practice database.

| Role | Email | Password | Where |
|---|---|---|---|
| Admin | admin@demo.test | ShelfieAdmin2026! | <http://localhost:8000/admin/login> |
| Seller (Ana) | ana@demo.test | ShelfieDemo2026! | <http://localhost:5173> |
| Buyer 1 (Ben) | ben@demo.test | ShelfieDemo2026! | <http://localhost:5173> |
| Buyer 2 (Cara) | cara@demo.test | ShelfieDemo2026! | <http://localhost:5173> |

Ana already has six listings: a denim jacket (₱450), a programming textbook (₱250), an electric kettle (₱380), a snake plant (₱180), a wireless mouse (₱300) and a scientific calculator (₱350).

To be two people at once, use a normal window for one and a private window for the other.

## How to read this handbook

| If you want to... | Read |
|---|---|
| See who may do what | The chapter on roles |
| Explain one kind of user | The guest, seller, buyer and admin chapters |
| Explain how a click reaches the database | The chapter on how a request travels |
| Explain the code | The React chapter and the Laravel chapter |
| Look up a library, command, table or word | Reference, at the end |
| Practise for questions | "Questions we may be asked", in Reference |

Green boxes marked **Say this in the Q&A** are short answers you can say out loud. Put them in your own words.

If you have only 30 minutes, read this chapter, run the practice setup, publish items from one photo, and then read the questions in Reference.
