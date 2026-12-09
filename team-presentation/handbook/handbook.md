---
title: "Shelfie handbook"
subtitle: "How the whole system works, for teammates new to Laravel and React"
---

# 1. Read this first

This handbook explains Shelfie from the ground up. You do not need to know Laravel or React before you start. Every technical word is explained in the glossary at the end (chapter 14).

It was written on 9 December 2026 from the code on the `main` branch and the unmerged `ph7-admin` branch. Where something is not finished, the text says so, and a status tag marks it.

| Tag | Meaning |
|---|---|
| **Real** | Works end to end today. |
| **Real on ph7-admin** | Built and tested on the `ph7-admin` branch. It is not on `main` until the owner merges it. |
| **Sample data** | The screen exists and looks finished, but it shows fixed sample content. Nothing is saved. |
| **Not built** | Planned. The server route exists and answers HTTP 501 (not implemented). |

## The shortest summary

Shelfie is a secondhand marketplace for one idea: **one photo, many listings.** A seller photographs a cluttered shelf. The system suggests the items it can see. The seller keeps some, edits each one, and publishes. Each item becomes its own listing. Buyers browse, save items, message the seller and send a purchase request.

## Where the project stands today

| Area | State |
|---|---|
| Accounts, roles, sessions (register, login, logout) | **Real** |
| Database tables and test data tools | **Real** |
| Blade admin: login, dashboard, category, listing and user pages | **Real** (read only on `main`) |
| Blade admin actions: add, rename and delete categories, hide, unhide and delete listings, block and unblock members | **Real on ph7-admin** |
| Every member screen except sign-in and register (feed, listing page, sell flow, profile, messages and the rest) | **Sample data** |
| The 24 marketplace API routes (listings, uploads, saves, messages, purchase requests, profile, categories, feed) | **Not built** (being built by two teammates) |
| Qwen photo detection | Code and tests exist with faked replies. **The first real call has not been made.** |
| Full system testing (levels L3 and L4) | Not done yet (phase PH8) |

# 2. What Shelfie does and who uses it

## The problem

People own usable things they never sell, because listing each one takes a photo, a title, a description and a price. Shelfie cuts that work. Buyers get an easy way to find affordable pre-loved goods and contact the owner.

## The people

| Person | What they do |
|---|---|
| **Seller** (main user) | Uploads a photo, picks items, edits and publishes, manages listings, answers messages, accepts a purchase request |
| **Buyer** (second user) | Browses and searches the feed, opens listings, saves items, messages sellers, sends purchase requests |
| **Admin** | Uses the Blade admin pages to manage categories, hide or delete listings and block members |

One account does both buying and selling. The user's `role` column holds either `member` or `admin`. Registering always creates a `member`. The admin account comes only from a seeder.

## Why it matters (the SDG link)

Reuse keeps goods in use. The proposal links Shelfie to SDG 12 (Responsible Consumption and Production), target 12.5, and SDG 11 (Sustainable Cities and Communities), target 11.6. These are intended benefits. Shelfie has not measured any waste reduction, and the presentation must not claim it has.

## What the course asks for

The course sheet (ITELEC3C final project guidelines) asks for a Laravel app with these parts. The right column says where Shelfie meets each.

| Course requirement | How Shelfie meets it |
|---|---|
| Same concept as the proposal, with an SDG | Shelfie, SDG 12 and 11 |
| Routes, controllers, models, migrations, Eloquent | The `backend/` folder (chapters 6 and 8) |
| Registration, login, role-based access | Sanctum cookie sessions, `member` and `admin` roles, an `admin` gate |
| CRUD on a key resource | Listings |
| Server-side validation with friendly errors | Form Requests and field errors |
| Responsive interface with Blade and a CSS framework | Blade admin and React member app, both with Tailwind |
| RESTful API | `/api/...` routes with a documented contract |
| Secure data handling | Hashed passwords, policies, validated uploads |

The grading is: presentation 40%, web application 50% (the sheet's rubric table says 60%, and the group has not asked which is right), and peer evaluation with Q&A 10%. The presentation items are introduction (5), live demonstration (20), challenges and solutions (10), testing and quality assurance (10), future enhancements (5), Q&A (15) and overall presentation (20). The application items are scope and objectives (10), interface design (20), user interaction (20), persistent data (30), forms and validation (15), error handling (5), and a separate REST API row.

# 3. The main flows

Each flow shows what the user does, what the system does, and the status.

## 3.1 Seller: one photo to several listings

1. The seller opens **Sell an item** (`/sell`) and uploads one photo (JPEG or PNG, up to 10 MB).
2. Laravel stores the photo privately and calls the Qwen vision model, which returns each item's name and box.
3. Laravel converts each box to fractions from 0 to 1 and saves them as detection candidates.
4. The seller sees the photo with numbered outlines and a checklist. They tick the items to sell. If Qwen fails or finds nothing, they will draw boxes by hand (the button is disabled today).
5. For each chosen item the seller edits the crop, title, description, category, condition and price.
6. **Publish** creates one listing per chosen item, in one database transaction. Each listing gets its own cropped photo. A key sent with the request prevents duplicates if the seller retries.
7. Unchosen items and the original photo stay private.

**Status: Sample data.** The two React screens exist (`/sell` and `/sell/details`) and run on a sample shelf drawing with four sample boxes. The upload, detect and publish routes return 501. The Qwen service (`backend/app/Services/QwenVision.php`) and the test command `php artisan shelfie:detect` exist, tested with faked replies only.

## 3.2 Buyer: browse and open a listing

1. The home page (`/`) shows the landing page to guests and the feed to signed-in members. The feed is also at `/browse`.
2. The buyer searches by text, picks a category tab, and opens Filters for condition, price range and sort order (newest, cheapest, priciest).
3. If nothing matches, the screen says so and offers to clear the filters.
4. Clicking a card opens the listing page (`/listings/<id>`) with photo, peso price, condition, description, seller, location and availability. **View profile** opens the seller's public profile (`/users/<id>`).
5. Sold, hidden and deleted listings never appear in the feed or the public API, and neither do listings of a blocked seller.

**Status: Sample data.** The feed filters run in the browser over 15 sample listings. The API routes (`GET /api/listings`, `GET /api/listings/{listing}`, `GET /api/users/{user}`, `GET /api/categories`) return 501.

## 3.3 Buyer: save an item

A member taps the bookmark on a card, or the Save button on a listing page. A save is private to the member. Saving the same item twice does nothing new. The member finds saved items under **Saved** (`/me/saved`) and can remove them.

**Status: Sample data.** The bookmark toggles on the screen only, with a note that nothing is kept. The save routes return 501.

## 3.4 Buyer and seller: message each other

1. On a listing, the buyer writes a message. This starts a conversation tied to that listing and that buyer.
2. The seller sees it in **Messages** (`/messages`) and replies in the thread (`/messages/<id>`).
3. Each buyer has a separate conversation for the same listing. A third member cannot open it.
4. Messages are plain text, up to 2000 characters. The thread refreshes by polling, not by live sockets.

**Status: Sample data.** The inbox and thread screens exist. The conversation and message routes return 501.

## 3.5 Buyer and seller: the purchase request

1. The buyer sends a purchase request on a listing. Only one pending request per buyer and listing is allowed.
2. The seller sees incoming requests under **Requests** (`/me/requests`) and accepts or declines each. The buyer may cancel their own.
3. Accepting runs in one database transaction. It locks the listing row (`lockForUpdate()`), checks the listing is still available, marks it sold, and declines every other pending request. Two buyers can never both get one item.
4. Payment and delivery happen outside the app.

**Status: Sample data** for the screen. The decision to use a transaction is recorded, and the code is **Not built** yet. The purchase-request routes return 501.

## 3.6 Admin: moderation

1. The admin signs in at `http://localhost:8000/admin/login` with the seeded admin account.
2. **Categories:** add, rename (on a separate edit page) and delete. A category that still has listings cannot be deleted.
3. **Listings:** hide, unhide or delete. A listing that has conversations or purchase requests is soft deleted, so history stays. Others are deleted for good with their photo files.
4. **Users:** block or unblock a member. A blocked member cannot sign in, an open session ends on its next request, and their listings are hidden. Unblocking brings the listings back.
5. **API docs:** a page that documents the REST routes with example requests and responses.

**Status: Real on ph7-admin.** On `main`, the admin pages show the lists, and the buttons are disabled. The `ph7-admin` branch has the actions, with 255 passing Pest tests. The branch is pushed and not yet merged. Before this code runs against Supabase, the new `users.blocked_at` migration must run there, with the owner's approval.

# 4. Tech stack and why

| Part | Tool | Why we chose it |
|---|---|---|
| Server | **Laravel 13** on PHP 8.5 | The course requires Laravel. It gives routing, controllers, Eloquent, migrations, validation and testing. |
| Login | **Laravel Sanctum** | Cookie-based sessions for the React app. Laravel keeps ownership of accounts and roles, which the course requires. |
| Member screens | **React 19** with **Vite** and **React Router** | Quick, app-like screens such as selecting items on a photo. The course allows React as an enhancement. |
| Admin screens | **Blade** templates | Laravel's own template language. It keeps the course's Blade requirement in the graded app. |
| Styling | **Tailwind CSS 4** | One utility-first CSS framework for both React and Blade, so they look like one product. |
| HTTP from React | **axios** | One shared client that sends the login cookie on every request. |
| Database | **Supabase Postgres** (SQLite for local work) | A hosted database for the team. Local SQLite lets anyone run the app without keys. |
| Photo storage | **Supabase Storage**, through Laravel's S3 disk | A private bucket (`uploads`) for original photos and a public bucket (`listing-photos`) for published crops. |
| Photo detection | **Qwen vision model** (hosted API) | Returns item names and boxes from one photo. If it fails, the seller draws boxes. |
| Backend tests | **Pest** | Readable Laravel tests that call real routes. |
| Frontend tests | **Vitest** and **React Testing Library** | Fast component tests. |

Versions installed: PHP 8.5.2, Composer 2.9.3, Node 22.22.3, Laravel 13.45, Sanctum 4.5, Pest 5.4, React 19.3, Vite 8.4, React Router 8.5, Tailwind 4.3, axios 1.22, Vitest 5.1.

Decisions that shape the stack (in `handoff/DECISIONS.md`): D06 (React frontend with a Blade admin), D07 (Supabase for data and photos, Laravel for login), D08 (Qwen for detection with a manual fallback), D09 (member and admin roles), D10 (purchase requests with a seller decision).

# 5. How a request travels

```
Browser (React app, localhost:5173)
   |  calls /api/...  (with the session cookie)
   v
Vite dev server  --proxy-->  Laravel (localhost:8000)
                                |
                  Route  ->  Controller
                                |
                  Form Request   (validates the input)
                                |
                  Gate (policies are planned) (may this user do this?)
                                |
                  Eloquent model (reads or writes the database)
                                |
                  API Resource   (shapes the JSON reply)
                                v
                          JSON back to React
```

Key points:

- **One origin.** The browser only talks to port 5173. Vite forwards `/api` and `/sanctum` to port 8000. Because the browser sees one site, cookies work and no CORS setup is needed.
- **Login.** Before registering or logging in, React calls `/sanctum/csrf-cookie`. Sanctum then keeps the member signed in with a session cookie. A login without a session returns 419.
- **The server decides who you are.** The seller, buyer and sender always come from the signed-in user. The server ignores any such ID the browser sends.
- **Multi-step writes use a transaction.** Publishing several listings or accepting a purchase request either fully succeeds or does nothing.
- **Errors.** Invalid input returns 422 with field messages. Not signed in returns 401. Not allowed returns 403. A missing or hidden item returns 404. A changed state (such as an item already sold) returns 409. Logs never hold passwords, keys, raw photos or message text.
- **Admin.** The Blade admin pages live at `http://localhost:8000/admin`. They share the same cookie session as React. Logging out in one logs out the other on its next check.

# 6. Folder and file map

```
shelfie-finals/
  backend/          The Laravel application
  frontend/         The React application
  scripts/          check.sh runs every test and build
  handoff/          The team's working notes (not in Git)
  TEAMMATE-GUIDE.md Setup and API contract for the two API teammates
  README.md         Setup steps
  team-presentation/  This pack
```

## 6.1 `backend/` (Laravel)

| Path | What it holds |
|---|---|
| `routes/api.php` | The 29 API routes under `/api`. Lane A and lane B each have a commented block. |
| `routes/web.php` | The Blade admin routes under `/admin`. |
| `app/Http/Controllers/Api/` | One controller per area, such as `ListingController`, `UploadController`, `SaveController`, `ConversationController`, `PurchaseRequestController`. Most still answer 501. The working ones are `RegisteredUserController`, `AuthenticatedSessionController`, `CurrentUserController` and `HealthController`. |
| `app/Http/Controllers/Admin/` | Controllers for the Blade pages: dashboard, categories, listings, users, API docs, admin login. |
| `app/Http/Requests/` | Form Requests that validate input: `RegisterRequest`, `LoginRequest` (and `CategoryRequest` on `ph7-admin`). |
| `app/Http/Resources/` | API Resources that shape JSON: `UserResource`, `PublicUserResource`, `ListingResource`, `CategoryResource`. |
| `app/Http/Middleware/` | `EnsureUserIsAdmin` guards the admin pages. `EnsureUserIsNotBlocked` (on `ph7-admin`) ends a blocked member's session. |
| `app/Models/` | One Eloquent model per table: `User`, `Category`, `Listing`, `ListingImage`, `Upload`, `DetectionCandidate`, `Save`, `Conversation`, `Message`, `PurchaseRequest`. |
| `app/Services/QwenVision.php` | All talking to the Qwen API: sends the photo, reads and checks the reply. |
| `app/Console/Commands/DetectItems.php` | `php artisan shelfie:detect <photo>` runs detection from the command line. |
| `app/Rules/BcryptPassword.php` | A validation rule that rejects passwords the hasher cannot store. |
| `app/Providers/AppServiceProvider.php` | Defines the `admin` gate, route ID patterns and the login rate limit (5 tries a minute). |
| `bootstrap/app.php` | Wires routes, Sanctum's session mode and the `admin` middleware alias. |
| `config/` | Settings. `shelfie.php` reads the admin email and password. `filesystems.php` defines the storage disks. `services.php` holds the Qwen settings. |
| `database/migrations/` | One file per table change (14 on `main`, 15 on `ph7-admin`). |
| `database/factories/` | Make fake users, listings and more for tests and demos. |
| `database/seeders/` | `CategorySeeder` (six categories), `AdminSeeder` (the admin account). |
| `resources/views/admin/` | Blade pages for the admin. The shared layout, button and table live in `resources/views/components/`. |
| `resources/css/app.css` and `resources/js/app.js` | Admin styles and script, built with Vite. |
| `tests/Feature/` | Pest tests that call real routes. Subfolders: `Admin/`, `Api/`, `Models/`. |
| `tests/Unit/` | Pest tests for single pieces, such as Qwen reply parsing. |
| `.env` | Private settings (database, keys). **Never share or commit it.** |

## 6.2 `frontend/` (React)

| Path | What it holds |
|---|---|
| `src/main.jsx` and `src/App.jsx` | The entry point and the route table (`/`, `/browse`, `/listings/:id`, `/sell`, `/me/...`, `/messages`, `/login`, `/register` and so on). |
| `src/pages/` | One file per screen: `FeedPage`, `ListingPage`, `SellerPage`, `SellPage`, `SellDetailsPage`, `ListingFormPage`, `MyProfilePage`, `EditProfilePage`, `InboxPage`, `ThreadPage`, `LoginPage`, `RegisterPage`, `LandingPage`, `HomePage`, `NotFoundPage`. |
| `src/components/` | Reusable pieces, in subfolders: `discovery/` (feed), `selling/` (sell flow), `messages/`, `profile/`. Also `Header`, `Button`, `TextField`, `ProtectedRoute` and others. |
| `src/auth/` | `AuthProvider` keeps the signed-in user in one place. `useAuth` reads it. With the health page, this is the only part that calls the real API today. |
| `src/lib/api.js` | The shared axios client. |
| `src/lib/formatPeso.js` | Turns centavos into a peso label. |
| `src/sample/` | The fixed sample data behind every marketplace screen. |
| `src/index.css` | Tailwind theme (colors and fonts). |
| `public/sample-photos/` | Sample product photos for the sample screens. |
| `vite.config.js` | The Vite proxy and test settings. |

## 6.3 Other files

- `scripts/check.sh` runs the backend tests, builds the admin assets, runs the frontend tests and builds the frontend. It stops at the first failure.
- `scripts/draw-boxes.php` draws detected boxes on a photo, for the Qwen spike.
- `TEAMMATE-GUIDE.md` is the guide for Remiel (lane A) and Glenn (lane B).

# 7. Database tables

The database has ten application tables plus Laravel's own (sessions, cache, jobs, personal access tokens). Migrations in `backend/database/migrations/` create them.

| Table | Key columns and rules |
|---|---|
| **users** | `name`, unique `email`, hashed `password`, `role` (`member` or `admin`, default `member`, never mass assignable), `location`, `avatar_path`, and `blocked_at` (set only by the admin; added on `ph7-admin`) |
| **categories** | `name`, unique `slug`. Seeded with Clothes, Books, Gadgets, Home, School and Decor. The admin manages them. |
| **listings** | `user_id` (seller), `category_id`, `title`, `description`, `condition` (`new`, `like_new`, `good`, `fair`), `price_centavos`, `status` (`available` or `sold`), `is_hidden`, soft deletes |
| **listing_images** | `listing_id`, `path` in the public bucket, `position` |
| **uploads** | `user_id`, private `path`, `status` (`uploaded`, `detected`, `detection_failed`, `published`), `publish_key` (unique, for retry safety) |
| **detection_candidates** | `upload_id`, `label`, the box as `x`, `y`, `width`, `height` (fractions from 0 to 1), `source` (`qwen` or `manual`) |
| **saves** | `user_id`, `listing_id`, one row per pair |
| **conversations** | `listing_id`, `buyer_id`, one row per pair. The seller comes from the listing. |
| **messages** | `conversation_id`, `sender_id`, `body` |
| **purchase_requests** | `listing_id`, `buyer_id`, `status` (`pending`, `accepted`, `declined`, `cancelled`) |

## Relationships in words

- A user has many listings, saves, uploads, conversations (as buyer), messages and purchase requests (as buyer).
- A listing belongs to one user (the seller) and one category. It has many images, saves, conversations and purchase requests.
- An upload belongs to a user and has many detection candidates.
- A conversation belongs to one listing and one buyer, and has many messages.

## Rules that keep data correct

- **Money.** Prices are whole centavos. ₱1,850 is stored as `185000`. Negative values are rejected.
- **Sales.** Accepting a purchase request locks the listing row and marks it sold in one transaction.
- **History.** A listing with conversations or purchase requests is soft deleted. Others are deleted for good with their files.
- **Visibility.** A hidden, sold or soft-deleted listing is never public. On `ph7-admin`, neither are the listings of a blocked seller.
- **Foreign keys** enforce relationships. **Policies** will enforce who may read or change each row once the marketplace routes are built. Today only the `admin` gate exists.

The proposal listed seven tables (users, listings, images, categories, favorites, messages, orders). Shelfie adapted them: favorites became `saves`, orders became `purchase_requests`, and `uploads`, `detection_candidates` and `conversations` were added for the photo workflow and private threads.

# 8. API routes

All API paths start with `/api`. A single object returns as `{"data": {...}}`, a list as `{"data": [...]}`. Money is in centavos. The "Status" column says whether the route works today.

## 8.1 Routes that work today

| Method and path | Who | What it does | Replies |
|---|---|---|---|
| POST `/api/register` | Guest | Creates a member account and signs in | 201, 419, 422 |
| POST `/api/login` | Guest | Signs in (5 tries a minute, a blocked account is refused on `ph7-admin`) | 200, 419, 422, 429 |
| POST `/api/logout` | Signed in | Signs out | 204, 401 |
| GET `/api/user` | Signed in | The current user | 200, 401 |
| GET `/api/health` | Anyone | Checks the database | 200, 503 |

## 8.2 Lane A routes: listings and photos (**Not built**, return 501)

| Method and path | Who | What it will do |
|---|---|---|
| GET `/api/listings/{listing}` | Anyone | One visible listing (404 if hidden, sold, deleted, or its seller is blocked, except for its owner) |
| POST `/api/listings` | Member | Create a listing (multipart: title, description, condition, price, category, photo) |
| PATCH `/api/listings/{listing}` | Owner | Update a listing, including `status` |
| DELETE `/api/listings/{listing}` | Owner | Delete a listing (204) |
| GET `/api/me/listings` | Member | My listings, including sold |
| POST `/api/uploads` | Member | Upload the shelf photo |
| GET `/api/uploads/{upload}` | Owner | Upload and its detection candidates |
| GET `/api/uploads/{upload}/image` | Owner | The private photo |
| POST `/api/uploads/{upload}/detect` | Owner | Run Qwen detection (502 if Qwen fails) |
| POST `/api/uploads/{upload}/publish` | Owner | Publish the chosen items as listings. Needs an `Idempotency-Key` header. |

## 8.3 Lane B routes: discovery, profile, saves, messages, purchases (**Not built**, return 501)

| Method and path | Who | What it will do |
|---|---|---|
| GET `/api/categories` | Anyone | List categories |
| GET `/api/listings` | Anyone | The feed: `q`, `category`, `condition`, `min_price`, `max_price`, `sort`, `page`. 24 per page. |
| GET `/api/users/{user}` | Anyone | A public profile with that seller's available listings |
| PATCH `/api/me/profile` | Member | Update name, location, avatar (send POST with `_method=PATCH` for files) |
| GET `/api/me/saves` | Member | Saved listings |
| POST `/api/listings/{listing}/save` | Member | Save a listing (204) |
| DELETE `/api/listings/{listing}/save` | Member | Unsave (204) |
| GET `/api/conversations` | Member | My conversations, newest first |
| POST `/api/listings/{listing}/conversations` | Member, not the seller | Start a conversation with a first message |
| GET `/api/conversations/{conversation}` | Buyer or seller | One thread with its messages |
| POST `/api/conversations/{conversation}/messages` | Buyer or seller | Send a message |
| GET `/api/me/purchase-requests` | Member | Incoming and outgoing requests |
| POST `/api/listings/{listing}/purchase-requests` | Member, not the seller | Send a purchase request |
| PATCH `/api/purchase-requests/{purchaseRequest}` | Seller or buyer | Seller accepts or declines, buyer cancels |

That is 29 registered routes: 5 working and 24 planned. The agreement behind them is the API contract (in `TEAMMATE-GUIDE.md`).

## 8.4 Shared error codes

| Code | Meaning |
|---|---|
| 401 | Not signed in |
| 403 | Signed in but not allowed |
| 404 | Missing, or not visible to you |
| 409 | The state changed, such as an item already sold |
| 419 | Missing or old CSRF token |
| 422 | Invalid input, with `errors` per field |
| 429 | Too many requests |

## 8.5 Blade admin routes (web, not API)

| Method and path | What it does | Status |
|---|---|---|
| GET `/admin/login`, POST `/admin/login`, POST `/admin/logout` | Admin sign-in and sign-out | Real |
| GET `/admin` | Dashboard | Real |
| GET `/admin/categories` | List categories | Real |
| GET `/admin/listings` | List listings | Real |
| GET `/admin/users` | List users | Real |
| GET `/admin/api-docs` | The REST documentation page | Real |
| POST `/admin/categories`, GET `/admin/categories/{id}/edit`, PUT or PATCH `/admin/categories/{id}`, DELETE `/admin/categories/{id}` | Add, edit, rename, delete a category | Real on ph7-admin |
| PATCH `/admin/listings/{listing}/hide`, `/unhide`, DELETE `/admin/listings/{listing}` | Hide, unhide, delete a listing | Real on ph7-admin |
| PATCH `/admin/users/{user}/block`, `/unblock` | Block or unblock a member | Real on ph7-admin |

# 9. React screens

The member app lives at `http://localhost:5173`. Only sign-in and register use the real server.

| Address | Screen | Needs sign-in | Status |
|---|---|---|---|
| `/` | Landing page (guest) or feed (member) | No | Landing and feed are **Sample data** (the greeting uses the real session) |
| `/browse` | Feed with search, categories, filters | No | Sample data |
| `/listings/:id` | Listing page | No | Sample data |
| `/users/:id` | Seller profile | No | Sample data |
| `/login`, `/register` | Sign-in and sign-up | No | **Real** |
| `/health` | Database connected check | No | **Real** |
| `/sell` | Sell step 1: select items | Yes | Sample data |
| `/sell/details` | Sell step 2: edit each item | Yes | Sample data |
| `/listings/new`, `/listings/:id/edit` | Single listing form | Yes | Sample data |
| `/me/listings`, `/me/saved`, `/me/requests`, `/me/about` | The four profile tabs | Yes | Sample data |
| `/me/edit` | Edit profile | Yes | Sample data |
| `/messages`, `/messages/:id` | Inbox and thread | Yes | Sample data |
| any other address | Not found page | No | Real |

# 10. Run it locally

You need PHP 8.4 or newer (with `pdo_pgsql`, `pdo_sqlite` and `gd`), Composer, and Node 22.22.2 or newer. Never copy the real `backend/.env` onto a demo machine. Use a throwaway SQLite database for demos and screenshots.

## 10.1 Backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Open `backend/.env` and set these. Use SQLite so you need no keys:

```
DB_CONNECTION=sqlite
DB_URL=
SHELFIE_STORAGE=local
ADMIN_EMAIL=admin@demo.test
ADMIN_PASSWORD=choose-a-password
```

Then:

```bash
touch database/database.sqlite
npm ci
npm run build
php artisan migrate
php artisan db:seed --class=CategorySeeder
php artisan db:seed --class=AdminSeeder
php artisan storage:link
php artisan serve
```

The API and the Blade admin are now at `http://localhost:8000`. The admin login is `http://localhost:8000/admin/login`.

## 10.2 Frontend (React)

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173/`. The health page `http://localhost:5173/health` should say **Database connected**.

## 10.3 Demo accounts on a throwaway database

1. Register a seller and a buyer in the React app at `/register`.
2. To have admin pages show some rows, add sample listings from the backend folder:

```bash
php artisan tinker --execute='
$seller = App\Models\User::factory()->create(["name" => "Ana Seller", "email" => "ana@demo.test"]);
$category = App\Models\Category::first();
App\Models\Listing::factory()->count(3)->for($seller, "seller")->for($category)->create();
'
```

3. Factory users have the password `password`. Use this only on a throwaway database.

## 10.4 Switching to Supabase (owner only)

Set `DB_URL` to the Supabase session pooler string (with `?sslmode=require`) and `SHELFIE_STORAGE=supabase`, then fill in the `SUPABASE_*` values. The owner holds these keys. Never run migrations or seeders against Supabase without the owner's approval.

# 11. Run the tests

From the repository root:

```bash
bash scripts/check.sh
```

This runs, in order, the Laravel tests, the admin assets build, the React tests and the React build. It stops at the first failure and ends with "All checks passed".

To run one part:

```bash
cd backend && php artisan test
cd frontend && npm run test -- --run
```

Results on 9 December 2026: `main` passes 184 Pest tests and 115 Vitest tests. The `ph7-admin` branch passes 255 Pest tests and 115 Vitest tests.

## The four test levels

| Level | What it proves | How |
|---|---|---|
| L1 Unit | One small piece works alone | Pest unit tests and Vitest component tests |
| L2 Integration | Pieces work together: routes, validation, policies, database | Pest feature tests that call real routes on a SQLite test database |
| L3 System | The whole running app works | Browser walkthroughs at 375, 768 and 1280 px wide |
| L4 Acceptance | The app does what the documents promise | 26 expected results (A01 to A26) checked against the running app |

L1 and L2 run on every phase. L3 and L4 belong to phase PH8, which has not been run yet. The tests fake the Qwen API, so they never need a key or a network.

# 12. Design in one page

The locked design is called **V4**: serif headlines, a warm paper background, unframed photos with captions, deep green actions and numbered outlines. The brand is the text "Shelfie". The feed has a header with search and a Filters button, category tabs, then a masonry grid. The profile menu starts with "Sell an item". Cards have a rounded photo, a bookmark and a one-line title and price. Sold items carry a "Sold" tag. Both React and the Blade admin use the same colors and fonts.

The layout is checked at 375 px (phone), 768 px (tablet) and 1280 px (desktop).

# 13. Known gaps and risks

- The 24 marketplace API routes return 501. Two teammates are building them. Until they merge, most screens use sample data.
- Qwen detection quality is unknown until the first real test on three photos.
- Supabase tables can be read through the `anon` role until the Data API is turned off. Confirm this before any real accounts are made there.
- Local PHP accepts 8 MB uploads, below the app's 10 MB limit.
- React has no global handler for a 401 reply, so a blocked member's open tab looks signed in until a reload.
- The instructor has not confirmed the 50% or 60% application weight.
- The `ph7-admin` branch is not merged yet.

# 14. Glossary

**API** (Application Programming Interface). A set of web addresses that programs call to get or change data. React calls Shelfie's API.

**API Resource.** A Laravel class that turns a model into the exact JSON shape the API promises.

**Authentication.** Proving who you are, for example by logging in.

**Authorization.** Deciding what a signed-in person may do.

**axios.** A JavaScript library that sends web requests. Shelfie uses one shared axios client.

**Bcrypt.** A password hashing method. It cannot handle passwords longer than 72 bytes, so Shelfie rejects them.

**Blade.** Laravel's template language. Blade files end in `.blade.php` and make the admin pages.

**Box (bounding box).** A rectangle around an item in a photo, stored as `x`, `y`, `width`, `height` fractions from 0 to 1.

**Centavo.** One hundredth of a peso. Shelfie stores prices in centavos.

**Component (React).** A small, reusable piece of screen written as a function, such as a button or a card.

**Composer.** The package manager for PHP.

**Condition.** How worn an item is: `new`, `like_new`, `good` or `fair`.

**Controller.** A Laravel class that receives a request for a route and returns a response.

**CORS.** A browser rule about calls between different sites. Shelfie avoids it with a proxy.

**CRUD.** Create, Read, Update, Delete: the four basic things you do with data.

**CSRF token.** A secret value that proves a form or request came from our own app. Sanctum issues it at `/sanctum/csrf-cookie`.

**Detection candidate.** One suggested item (a label and a box) found in an uploaded photo.

**Eloquent.** Laravel's tool for working with the database through PHP classes instead of raw SQL.

**Factory.** A class that creates fake rows for tests and demos.

**Feature test.** A test that sends a request to a real route and checks the response.

**Form Request.** A Laravel class that holds the validation rules for one request.

**Gate.** A named yes-or-no permission check, such as `admin`.

**Hash.** A one-way scrambled form of a password. It cannot be turned back into the password.

**Hook (React).** A function such as `useState` or `useEffect` that gives a component memory or side effects.

**HTTP status code.** A number in a reply: 200 OK, 201 created, 204 no content, 401, 403, 404, 409, 419, 422, 429, 501.

**Idempotency key.** A unique value sent with a request so repeating the request does not repeat the action. Publishing uses it to avoid duplicates.

**JSON.** A text format for data that APIs send, such as `{"title": "Kettle"}`.

**JSX.** JavaScript with HTML-like tags, used to write React screens.

**Laravel.** The PHP framework that runs Shelfie's server.

**Lane.** A share of the work. Lane F is the owner's screens. Lane A is Remiel's listings and photos API. Lane B is Glenn's discovery, saves, messages and purchases API.

**Main branch.** The shared line of code that teammates merge into.

**Member.** A normal user who can buy and sell.

**Middleware.** Code that runs before a route, such as "is this user signed in?" or "is this user an admin?".

**Migration.** A file that creates or changes a database table. Running migrations builds the database.

**Model.** A PHP class that stands for one table, such as `Listing`.

**N+1 query problem.** Running one extra database query for each row in a list. Shelfie avoids it by loading relationships up front with `with()`.

**Pagination.** Splitting a long list into pages. The feed returns 24 per page.

**Pest.** A friendly PHP testing tool used for Laravel tests.

**Policy.** A Laravel class that decides who may act on one kind of record, such as who may edit a listing.

**Polling.** Asking the server for updates every few seconds. Shelfie's messages will refresh this way.

**Props (React).** Values a parent passes into a component.

**Proxy.** A server that passes requests along. Vite passes `/api` to Laravel.

**Qwen.** The hosted vision AI model that suggests items in a photo.

**React.** A JavaScript library for building screens from components.

**React Router.** The library that matches web addresses to React screens.

**REST.** A style for APIs: addresses name things (`/api/listings`) and HTTP methods say the action (GET, POST, PATCH, DELETE).

**Role.** A user's type: `member` or `admin`.

**Route.** A rule that connects a web address and method to a controller.

**Sanctum.** The Laravel package that keeps a user signed in with a cookie session for single-page apps.

**SDG.** Sustainable Development Goal, from the United Nations.

**Seeder.** A class that puts starting data into the database, such as the six categories.

**Session.** The server's memory that a browser is signed in, tied to a cookie.

**Soft delete.** Marking a row as deleted without removing it, so history stays.

**SQLite.** A small database stored in one file. Good for local work and tests.

**State (React).** Data a component remembers and re-draws when it changes.

**Supabase.** The hosted service that gives Shelfie its Postgres database and file storage.

**Tailwind CSS.** A CSS framework that styles with small class names.

**Throttle.** A limit on how many requests can be made in a time window.

**Transaction.** A group of database changes that all succeed or all fail together.

**Validation.** Checking that input is acceptable before using it.

**Vite.** The tool that builds and serves the React app during development.

**Vitest.** The test runner for React code.

**501 Not Implemented.** The reply from a planned route that has no code yet.

# 15. Where to read more

- `README.md` in the repository root: official setup steps.
- `TEAMMATE-GUIDE.md`: the API contract and the two lanes.
- `handoff/` (local only, not in Git): decisions (`DECISIONS.md`), the database design, the acceptance checks, the rubric map and the full session history. Ask the owner for a copy.
- `team-presentation/SLIDE-FLOW.md`: the slide-by-slide flow for the PowerPoint.
