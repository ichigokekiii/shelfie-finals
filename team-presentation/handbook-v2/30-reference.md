# Reference

Look things up here.

## The database

A **database** stores the site's information in **tables**. A table looks like a spreadsheet: each row is one thing, each column is one detail. A **foreign key** is a column that points at a row in another table, such as `category_id` on a listing.

![The ten app tables and how they connect](handbook-v2/diagrams/database.svg){.diagram}

| Table | One row is | Worth knowing |
|---|---|---|
| `users` | One account | Password is stored hashed (scrambled one way). `role` is `member` or `admin`. `blocked_at` is empty unless an admin blocked the account. |
| `categories` | One category | The demo starts with Clothes, Books, Gadgets, Home, School, Decor. |
| `listings` | One item for sale | Price is a whole number of centavos, so ₱450 is saved as `45000`. `deleted_at` marks a soft delete. |
| `listing_images` | One photo of a listing | Stores where the file is, not the picture itself. |
| `uploads` | One room photo a seller sent | Private. `status` is `uploaded`, `detected`, `detection_failed` or `published`. |
| `detection_candidates` | One box on an upload | `source` is `qwen` for any detector result (fake and Muse Ember too) and `manual` for a hand-drawn box. |
| `saves` | One member saving one listing | The database refuses the same pair twice. |
| `conversations` | One chat between a buyer and a seller about one listing | The seller is found through the listing. |
| `messages` | One chat message | |
| `purchase_requests` | One "I want to buy this" | A buyer can have only one pending request per listing. |

Laravel also creates tables for its own use. The ones you might be asked about are `sessions` (who is signed in) and `migrations` (which database changes have run). The others are `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `password_reset_tokens` and `personal_access_tokens`.

A **soft delete** keeps the row but marks it as deleted. We do this when a listing already has a chat or a purchase request, so the history is not lost. A listing with no history is deleted for good, with its photo.

## Libraries

A **library** (or package) is code somebody else wrote that we use. **Composer** installs PHP libraries, listed in `composer.json`. **npm** installs JavaScript libraries, listed in `package.json`. "Dev" libraries are only for building and testing.

### Backend, PHP (`backend/composer.json`)

| Library | What it is | Why we have it |
|---|---|---|
| `php` | The programming language | Laravel runs on it |
| `laravel/framework` | Laravel itself | Routes, controllers, validation, database models, login, Blade |
| `laravel/sanctum` | Laravel's login helper for APIs | Lets React stay signed in with a session cookie |
| `laravel/tinker` | A prompt where you can type PHP against the app | For looking around while developing. The demo script uses it to check which database is in use |
| `league/flysystem-aws-s3-v3` | Connector for S3-style file storage | Supabase Storage speaks the S3 language, so this uploads our photos there |
| `pestphp/pest` (dev) | Testing tool | Runs the backend tests |
| `pestphp/pest-plugin-laravel` (dev) | Pest add-on for Laravel | Lets a test call a route and check the answer |
| `fakerphp/faker` (dev) | Makes made-up names and text | Fills factories, which create test data |
| `mockery/mockery` (dev) | Makes stand-in objects for tests | Came with Laravel's starter project |
| `nunomaduro/collision` (dev) | Readable error messages in the terminal | Came with Laravel's starter project |
| `laravel/pint` (dev) | Code formatter | Keeps PHP code in one style |
| `laravel/pail` (dev) | Shows the app's logs live in the terminal | Came with Laravel's starter project, for debugging |
| `laravel/pao` (dev) | Shortens test output for AI coding tools | Came with Laravel's starter project |

### Admin panel styling, JavaScript (`backend/package.json`)

| Library | What it is | Why we have it |
|---|---|---|
| `vite` | Build tool | Packs the CSS and JavaScript of the Blade pages |
| `laravel-vite-plugin` | Joins Vite and Laravel | Lets a Blade page load the built files |
| `tailwindcss` | CSS framework: you style with short class names | Styles the admin panel |
| `@tailwindcss/vite` | Runs Tailwind inside Vite | Needed for the line above |
| `concurrently` | Runs several commands at once | Came with Laravel's starter project. We do not call it ourselves |
| `@laravel/multiplex` (optional) | Shows several running commands in tabs | Came with Laravel's starter project. We do not call it ourselves |

### Frontend, JavaScript (`frontend/package.json`)

| Library | What it is | Why we have it |
|---|---|---|
| `react` | Builds pages out of reusable pieces called components | The whole member app |
| `react-dom` | Puts React components into the browser page | React needs it to show anything on the web |
| `react-router` | Shows a different component for each address | `/browse`, `/sell`, `/messages` and the rest |
| `axios` | Sends requests to a server | Every call to the Laravel API |
| `vite` (dev) | Build tool and development server | Runs `npm run dev` and passes `/api` to Laravel |
| `@vitejs/plugin-react` (dev) | Teaches Vite to read JSX, React's HTML-like syntax | Needed to run React |
| `tailwindcss` (dev) | CSS framework | Styles the member app and makes it fit phones |
| `@tailwindcss/vite` (dev) | Runs Tailwind inside Vite | Needed for the line above |
| `vitest` (dev) | Testing tool | Runs the frontend tests |
| `@testing-library/react` (dev) | Renders a component in a test | Tests click and type like a user |
| `@testing-library/dom` (dev) | Finds things on a page in a test | Used by the library above |
| `@testing-library/jest-dom` (dev) | Extra checks such as "is this on screen" | Makes tests easier to read |
| `jsdom` (dev) | A pretend browser | Tests run without opening a real one |
| `oxlint` (dev) | Finds likely mistakes in code | Runs with `npm run lint` |
| `@types/react`, `@types/react-dom` (dev) | Descriptions of React for code editors | Better hints while typing. Our code is plain JavaScript |

### Services and PHP features

| Name | What it is | Why we use it |
|---|---|---|
| Supabase | An online service that hosts a Postgres database and files | Holds the real data and photos. A private bucket (`uploads`) for room photos, a public one (`listing-photos`) for item photos |
| SQLite | A database that is just one file | Practice setup and tests, so the real data is never touched |
| OpenRouter | One online address that gives access to many AI models | How we reach the vision model |
| Meta Muse Ember | An AI model that can look at a photo | Names the items and says where each one is |
| GD | PHP's built-in image editing | Cuts each chosen box out of the photo on the server |
| EXIF | Hidden details inside a photo file | Phones record which way up a photo is. We turn it upright before cutting |

> **Say this in the Q&A:** Our main libraries are Laravel and Sanctum on the backend, and React, React Router and axios on the frontend, with Tailwind for styling and Pest and Vitest for testing.

## Commands

> **Warning:** `backend/.env` on the owner's laptop points at the **real database**. Never run `migrate`, `db:seed` or `composer setup` there without the owner's permission. `migrate:fresh` deletes every table. For practice use `bash team-presentation/setup-demo.sh`, which switches to a throwaway database first. Never show or share the contents of `.env`.

**Artisan** is Laravel's command tool. Run `php artisan ...` and `composer ...` inside `backend/`.

### Safe to run

| Command | What it does |
|---|---|
| `bash team-presentation/setup-demo.sh` | From the project folder. Makes demo data in a throwaway database and starts Laravel |
| `php artisan route:list` | Prints every route (address) the app answers |
| `php artisan test` | Runs all backend Pest tests. Tests always use a temporary database in memory |
| `php artisan test --filter=ListingTest` | Runs only the tests that match the name |
| `composer test` | Clears cached settings, then runs the tests |
| `composer install` | Downloads the PHP libraries into `vendor/` |
| `npm install` | Downloads the JavaScript libraries into `node_modules/`. `npm ci` does the same with the exact saved versions |
| `npm run dev` (in `frontend/`) | Starts the React app at `localhost:5173` and updates it as you edit |
| `npm run build` (in `backend/`) | Builds the admin panel's CSS. Needed once before the admin pages work |
| `npm run build` (in `frontend/`) | Packs the React app into files ready to publish |
| `npm run test -- --run` (in `frontend/`) | Runs all frontend Vitest tests once |
| `npm run lint` (in `frontend/`) | Looks for likely mistakes |
| `bash scripts/check.sh` | From the project folder. Backend tests, admin build, frontend tests, frontend build. Stops at the first failure |

### Setup commands

| Command | What it does | Care needed |
|---|---|---|
| `php artisan serve` | Starts Laravel at `localhost:8000`, using whatever `.env` says | Anything you click changes that database. For practice use the demo script |
| `php artisan key:generate` | Writes a new secret key into `.env`, used to encrypt cookies | Only on a new setup. A new key signs everyone out |
| `php artisan storage:link` | Makes `public/storage` point at the stored files, so the browser can show local photos | Harmless. The demo script does it for you |
| `php artisan migrate` | Applies the **migrations**, files that create and change tables | Changes the database in `.env`. Ask the owner |
| `php artisan db:seed --class=CategorySeeder` | **Seeding** adds starting data: here, the six categories | Writes to the database. Ask the owner |
| `php artisan db:seed --class=AdminSeeder` | Creates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD` | Writes to the database. Ask the owner |
| `php artisan db:seed` | Runs the default seeder, which also adds a test account with a weak password | Never on the real database |
| `composer setup` | Installs everything, writes a new secret key and runs the migrations | Ask the owner |
| `php artisan config:clear` | Forgets cached settings | Use if a change in `.env` seems ignored |

### Our own command

| Command | What it does |
|---|---|
| `php artisan shelfie:detect path/to/photo.jpg` | Sends one photo to the detector and prints the items and boxes. With the fake detector it prints the four canned items |
| `php artisan shelfie:detect path/to/photo.jpg --raw` | Always calls the real model and prints its corner numbers unchanged. Needs a key in `.env` |

## Questions we may be asked

### What the course requires

| The rubric asks for | Short answer |
|---|---|
| Same concept as the proposal, and an SDG | Shelfie, as proposed: one photo becomes several secondhand listings. It is meant to support SDG 12.5 (reuse) and also 11.6 (city waste). We have not measured the effect. |
| Laravel with routes, controllers, models, migrations, Eloquent | A route in `routes/api.php` sends a request to a controller. The controller uses an Eloquent model, which is a PHP class for one table. Migrations are files that create the tables. |
| Registration, login, role-based access | Members register and log in with Sanctum's session cookie. Roles are `member` and `admin`. The `admin` middleware keeps members out of the admin panel, and **policies** (permission rules) stop you editing someone else's listing. |
| Full CRUD for a key resource | CRUD means Create, Read, Update, Delete. For listings: `POST /api/listings`, `GET /api/listings/{id}`, `PATCH /api/listings/{id}`, `DELETE /api/listings/{id}`. |
| Secure storage and retrieval | Passwords are hashed. Uploads are checked for type and size. Original room photos are private and only their owner can open them. Chats can be read only by the two people in them. |
| Server validation and useful errors | **Form Request** classes check input before the controller runs. Bad input gets status 422 with a message for each field, which React shows next to that field. |
| Responsive interface with a CSS framework | Tailwind styles both the Blade admin and the React app. We checked by hand at phone, tablet and desktop widths. React is the optional JavaScript framework. |
| REST API | 29 routes under `/api` that use HTTP methods (GET, POST, PATCH, DELETE) and answer in JSON. The listing routes are documented with examples at `/admin/api-docs`. |

### How the app is graded

| Criterion (points) | Short answer or what to show |
|---|---|
| Scope and objectives (10) | The problem is that listing items one by one is slow. Show one photo becoming two listings. |
| Interface design (20) | Show the feed, a listing and the sell steps, then shrink the window to phone size. |
| User interaction (20) | Buyer searches, saves, messages and asks to buy. Seller replies and accepts. The item shows as sold. |
| Persistent data (30) | **Persistent** means it is still there after a reload. Create, edit and delete a listing, then refresh the page. |
| Forms and validation (15) | Submit a listing with an empty title. Show the message under the field, fix it, submit again. |
| Error handling (5) | Run the demo with `--no-ai`. Detection fails with a clear message and you draw the boxes yourself. |
| REST API implementation | Open `/admin/api-docs` as admin and show the listing routes. |

### How the presentation is graded

| Criterion (points) | What to say |
|---|---|
| Introduction (5) | The problem, who it helps, and the SDG link. See Start here. |
| Live demonstration (20) | Sell from one photo, buy as a second account, then reload to show the data stayed. |
| Challenges and solutions (10) | Use the table below. These really happened. |
| Testing and quality (10) | 454 backend tests (Pest) and 373 frontend tests (Vitest), plus manual checks in the browser. Run `bash scripts/check.sh`. |
| Future enhancements (5) | Online payment, delivery options, instant chat in place of checking every 5 seconds, notifications, and testing the AI on many more photos. |
| Q&A (15) | Use the questions below. If you do not know, say so and say where you would look. |
| Overall presentation (20) | Agree who speaks when and rehearse on the laptop you will use. |

| Challenge | How we solved it |
|---|---|
| We had no free access to the Qwen model | Switched to Meta Muse Ember through OpenRouter by changing settings only, and kept a fake detector and hand-drawn boxes as backups |
| A photo could be published twice after running detection again | Fixed in the publish step and covered with tests |
| Sideways phone photos were cut in the wrong place | The server reads the photo's EXIF tag and turns it upright before cropping |
| A buyer could not open an item after it was sold to them | The permission rule now lets its buyers still view a sold listing |
| A blocked member who was already signed in could come back after being unblocked | Blocking now deletes that member's sessions, which signs them out |

### Questions about how it works

| Question | Short answer |
|---|---|
| Why is Laravel called a REST API here? | It sends data (JSON), not pages, to React. Each address stands for a thing, and the HTTP method says what to do with it. |
| How do roles differ from ownership? | A role is what kind of account you are (`member` or `admin`). Ownership is whether this particular listing is yours. Policies check ownership. |
| Where is the password kept? | In the `users` table as a hash. Nobody, including us, can read it back. |
| How does React stay logged in? | Laravel gives the browser a session cookie. The browser sends it with every request. |
| What stops a fake request from another website? | A CSRF token. React fetches it before logging in and sends it with requests. CSRF is a trick where another site makes your browser send a request as you. |
| How can one photo make several listings? | Each box is cut out into its own picture and saved as its own listing. |
| What if the AI fails? | The server answers with error 502 and you draw the boxes by hand. |
| How do you prevent selling one item twice? | Accepting runs in a **transaction** (all steps happen or none) and locks the listing row, marks it sold and declines the other requests. We have not tested a truly simultaneous case on the real database. |
| What if the publish button is pressed twice? | Each publish carries an Idempotency-Key, a one-time ID. A repeat returns the same listings and creates nothing new. |
| Why centavos? | Whole numbers avoid the rounding errors of decimals. |
| Can someone guess login passwords all day? | No. Login allows 5 tries a minute for each email and address. Uploads, detection and messages have limits too. |

> **Say this in the Q&A:** Before Laravel changes anything, it checks that you are signed in, that you are allowed to touch the record, and that your input is valid.

## File map

### Backend (`backend/`)

| Path | What is inside |
|---|---|
| `routes/api.php` | The API addresses used by React |
| `routes/web.php` | The admin panel addresses |
| `bootstrap/app.php` | Sets up middleware (checks that run before a controller) and error answers |
| `app/Http/Controllers/Api/` | Controllers that answer React with JSON |
| `app/Http/Controllers/Admin/` | Controllers for the Blade admin |
| `app/Http/Middleware/` | The admin check and the blocked-member check |
| `app/Http/Requests/` | Form Requests: the validation rules |
| `app/Http/Resources/` | API Resources: choose what goes into the JSON |
| `app/Models/` | One class per table |
| `app/Policies/` | Who may do what to a listing, upload, chat or purchase request |
| `app/Providers/AppServiceProvider.php` | The `admin` gate (a yes or no permission check) and the rate limits |
| `app/Rules/BcryptPassword.php` | Our one custom validation rule |
| `app/Services/QwenVision.php` | Talks to the AI, or returns the fake items |
| `app/Services/PhotoOrientation.php` | Turns sideways photos upright |
| `app/Console/Commands/DetectItems.php` | The `shelfie:detect` command |
| `database/migrations/` | Create the tables |
| `database/seeders/`, `database/factories/` | Starting data, and fake data for tests |
| `resources/views/admin/` | The admin pages (Blade) |
| `resources/demo/canned-items.json` | The fake detector's four items |
| `config/filesystems.php` | Where photos are stored |
| `tests/` | Pest tests |

### Frontend (`frontend/src/`)

| Path | What is inside |
|---|---|
| `main.jsx`, `App.jsx` | Where React starts, and the list of pages and their addresses |
| `pages/` | One file per screen |
| `components/` | Reusable pieces. Subfolders: `discovery`, `selling`, `messages`, `profile` |
| `api/` | Functions that call Laravel |
| `lib/api.js` | The shared axios setup |
| `auth/` | Remembers who is signed in |
| `sample/` | Example data used by the tests |

### Other

| Path | What is inside |
|---|---|
| `frontend/vite.config.js` | The proxy that passes `/api` to Laravel |
| `scripts/check.sh` | Runs all checks |
| `team-presentation/` | This handbook and the demo setup |

## Glossary

| Word | Meaning | Word | Meaning |
|---|-----|---|-----|
| API | Addresses one program offers so another can ask for data or actions | Gate / Policy | Laravel's permission rules |
| Artisan | Laravel's command tool | Hash | A one-way scramble, used for passwords |
| Authentication | Checking who you are | HTTP method | The verb of a request: GET reads, POST creates, PATCH changes, DELETE removes |
| Authorization | Checking what you are allowed to do | JSON | A text format for data |
| Backend | The part that runs on the server | Middleware | A check that runs before the controller |
| Blade | Laravel's language for writing HTML pages | Migration | A file that creates or changes a database table |
| Component | A reusable piece of a React page | Model | A PHP class that stands for one table |
| Controller | PHP code that handles a request and returns an answer | Polling | Asking the server again every few seconds for news |
| Cookie | A small note the browser keeps and sends back to the site | Rate limit | A cap on how many requests are allowed per minute |
| CRUD | Create, Read, Update, Delete | REST | A common style for APIs: addresses name things, HTTP methods say the action |
| Eloquent | Laravel's way to use database rows as PHP objects | Route | A rule that connects an address to code |
| `.env` | A private settings file with passwords and keys. Never shared | Seeder | Code that adds starting data |
| Eager loading | Fetching related rows together (`with()`) instead of one query per row | Session | The server's memory that you are signed in |
| Form Request | A Laravel class that validates input | State | Data a React component remembers. When it changes, the screen redraws |
| Framework | A ready-made structure you build your app inside | Status code | A number in the answer: 200 OK, 201 created, 401 not signed in, 403 not allowed, 404 not found, 409 conflict, 422 bad input, 429 too many tries, 502 an outside service failed |
| Frontend | The part that runs in your browser | Validation | Checking that input is acceptable |
