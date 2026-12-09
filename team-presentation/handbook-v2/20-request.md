# How the data flows

Shelfie is two programs. The React app runs in your browser and draws the screens. The Laravel app runs on a server, checks the rules and keeps the data. They talk through a REST API: React sends a request to a web address such as `/api/listings`, and Laravel answers with JSON (data written as plain text that both programs can read).

![The path of one request, from a React page to the database and back](handbook-v2/diagrams/request-lifecycle.svg){.diagram}

## The path of one request

| Hop | What it is | File | Why it is there |
|---|---|---|---|
| 1. React page | The screen that needs data | `frontend/src/pages/FeedPage.jsx` | It decides what to ask for |
| 2. axios | A library that sends requests from the browser | `frontend/src/lib/api.js`, `frontend/src/api/listings.js` | Every request is set up the same way and sends the login cookie |
| 3. Vite proxy | The development server passes `/api` requests to Laravel | `frontend/vite.config.js` | The browser sees one website |
| 4. Route | The list that matches an address to PHP code | `backend/routes/api.php` | Every API address is listed in one place |
| 5. Middleware | Checks that run before your code | `backend/bootstrap/app.php` | Login and blocked accounts are handled before the controller |
| 6. Form Request | A class that validates the input (checks it follows the rules) | `backend/app/Http/Requests/ListingFeedRequest.php` | Bad input is rejected with status 422 |
| 7. Controller | The PHP method that does the work | `backend/app/Http/Controllers/Api/ListingFeedController.php` | It builds the query and picks the answer |
| 8. Eloquent model | A PHP class that stands for a database table | `backend/app/Models/Listing.php` | You write PHP and Laravel writes the SQL |
| 9. Database and storage | Rows go in the database, photo files go in storage | `backend/config/filesystems.php` | Supabase Postgres and Supabase Storage in the real setup. The demo uses SQLite and local folders |
| 10. API Resource | A class that chooses which fields to send | `backend/app/Http/Resources/ListingResource.php` | Private columns stay on the server |
| 11. JSON | The answer that travels back | made by hop 10 | JavaScript can read it directly |
| 12. React state | Values a component remembers. Changing them redraws the screen | `frontend/src/pages/FeedPage.jsx` | The new cards appear without a page reload |

> **Say this in the Q&A:** React never touches the database. It sends a request to our Laravel API, Laravel checks it, reads the database and sends JSON back, and React puts that JSON on the screen.

## One example: loading the feed

The feed is the grid of items for sale. When it opens, the browser asks for `GET /api/listings?sort=newest&page=1`. `GET` means "give me something, change nothing".

### Going in

The page calls `getListings`.

@code frontend/src/api/listings.js :: export async function getListings :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 57 | Sends a GET to `/listings` with the filters and page number | The shared client adds `/api` in front |
| 58 | Returns the whole body | The page also needs the page numbers in `meta` |

The Vite proxy forwards any address starting with `/api` from port 5173 (React) to port 8000 (Laravel).

Laravel finds the matching route. It adds the `/api` prefix to everything in `routes/api.php`, so the file only says `/listings`.

@code backend/routes/api.php :: Route::get('/listings', [ListingFeedController :: 1

| Line | What it does | Why it is there |
|---|---|---|
| 50 | A GET to `/listings` runs `index` in `ListingFeedController` | There is no `auth:sanctum` here, so guests can browse |

Middleware runs next. It reads your login cookie if you have one, and signs you out if an admin has blocked your account.

Then the Form Request checks the filters. If one is wrong, the controller never runs.

@code backend/app/Http/Requests/ListingFeedRequest.php :: 'q' => ['nullable' :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 13 | The search text is optional, at most 100 characters | Stops huge input |
| 15 | Condition must be one of four words | Anything else gets a 422 |
| 17 | Max price cannot be lower than min price | That range would make no sense |

### Doing the work

@code backend/app/Http/Controllers/Api/ListingFeedController.php :: $query = Listing::visible() :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 21 | Starts with listings the public may see, and loads related data with `with()` | Without `with()`, each card would run extra queries (the "N+1 problem") |
| 22 to 24 | Loads category, photos and seller | Every card needs them |
| 25 | Loads only the viewer's own saves | To know if the bookmark is filled |

`visible()` is defined in the `Listing` model. It keeps listings that are `available`, not hidden by an admin, and whose seller is not blocked.

### Coming back

The controller ends with `ListingResource::collection($query->paginate(24)->withQueryString())`. That means 24 listings per page, each one passed through the Resource.

@code backend/app/Http/Resources/ListingResource.php :: 'id' => $this->id, :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 22 to 25 | Copies the fields into the JSON | Only what is written here is sent |
| 26 | Sends the price in centavos, so ₱450 travels as `45000` | Whole numbers avoid rounding mistakes with money |

The JSON has three parts: `data` (the listings), `links` (next and previous page addresses) and `meta` (page numbers). React saves them in state.

@code frontend/src/pages/FeedPage.jsx :: .then((response) => { :: 8

| Line | What it does | Why it is there |
|---|---|---|
| 72 | Ignores the answer if the filters have changed since | An old, slow answer cannot replace a newer one |
| 73 | `setResults` saves the answer in state | React redraws the grid |
| 75 | Keeps the list of listings | These become the cards |
| 76 and 77 | Keeps the current and last page | To decide whether to show "Load more" |

## Where to see longer traces

Requests that change data have more steps, such as ownership checks, file uploads and database transactions. The Seller chapter follows a photo from upload to published listings. The Buyer chapter follows saving, messaging and purchase requests. For how routing, validation and permissions work inside Laravel, see the chapter Laravel as a REST API.
