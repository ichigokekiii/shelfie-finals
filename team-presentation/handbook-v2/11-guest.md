# Guest

## What this role does

A guest is anyone who has not signed in. As a guest you can look around, search, open a listing, see who is selling it, and create an account. You cannot save, message, buy or sell until you log in.

"Guest" is not a value in the database. The `users.role` column only holds `member` or `admin`. A guest simply has no login session.

## Why it is in the system

People want to see what is for sale before they make an account. So the reading pages are public, and everything that writes data needs a login.

## How to log in

Guests do not log in. Open <http://localhost:5173> in a private window and you are a guest.

## Pages

| Page | URL | What you do there |
|---|---|---|
| Landing | `/` | Read what Shelfie is and see up to 10 of the newest items. A signed-in member sees the feed here instead. |
| Browse | `/browse` | Search, filter and sort all available items. |
| Listing | `/listings/{id}` | See one item and its seller. |
| Seller profile | `/users/{id}` | See a seller's name, location and items for sale. |
| Register | `/register` | Create an account. |
| Log in | `/login` | Sign in. |

![Landing page](screenshots-v2/guest-landing.png)

![Browse page](screenshots-v2/guest-feed.png)

![The feed on a phone](screenshots-v2/phone-feed.png){.phone}

## Features

### Public routes

A route is a rule that says "when this URL is requested, run this code". Middleware is a check that runs before that code. The routes a guest uses to read data are written outside the `auth:sanctum` (must be logged in) group.

@code backend/routes/api.php :: Route::get('/categories' :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 49 | Returns the list of categories. | The browse page needs it for its tabs. |
| 50 | Returns the feed of listings. | Anyone may browse. |
| 51 | Returns one seller's public profile. | Buyers want to know who sells. |

One listing (`GET /api/listings/{listing}`) is also public. `/api/register` and `/api/login` have no login requirement either, for the obvious reason.

### Browse the feed

1. Click **Browse the feed** on the landing page.
2. Cards appear, newest first, 24 at a time.
3. Click **Load more** for the next 24.

React asks Laravel for the listings and puts the answer on screen:

@code frontend/src/pages/FeedPage.jsx :: getListings(toApiQuery(readFeedParams :: 10

| Line | What it does | Why it is there |
|---|---|---|
| 70 | Calls `GET /api/listings` with the current filters, page 1. | The server does the filtering. |
| 73-78 | Stores the cards and the page numbers in state (data React redraws the screen from). | The page numbers decide whether **Load more** shows. |

Laravel builds the database query:

@code backend/app/Http/Controllers/Api/ListingFeedController.php :: $query = Listing::visible()->with([ :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 21 | `visible()` keeps only what the public may see. `with()` loads related data up front. | Without `with()`, 24 cards would each run their own extra queries. This is called the N+1 problem. |
| 22-24 | Loads each listing's category, photos and seller. | The cards and JSON need them. |
| 25 | Loads only the viewer's own bookmarks. | A guest has no ID, so this list is empty. |

`visible()` is a scope, which means a filter you write once in the model and reuse:

@code backend/app/Models/Listing.php :: public function scopeVisible :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 37 | Only `available` listings. | Sold items leave the feed. |
| 38 | Not hidden by an admin. | Moderation works. |
| 39 | The seller is not blocked. | A blocked person's items disappear. |

Deleted listings are skipped automatically because the model uses soft deletes (the row stays, marked as deleted).

@test backend/tests/Feature/Api/DiscoveryTest.php :: shows only available listings that are not hidden or deleted

> **Say this in the Q&A:** The feed is public. Laravel uses a `visible()` scope so sold, hidden, deleted and blocked-seller items never show, and `with()` so we do not run a query for every card.

### Search, filter and sort

1. Type in the search box. It searches titles and descriptions.
2. Pick a category tab.
3. Click **Filters** to set condition, lowest and highest price, and sort order.

The filters are kept in the address bar (for example `/browse?q=jacket&category=clothes`), so a refresh keeps them. Laravel first validates (checks) them with `ListingFeedRequest`. A bad value sent to the API, such as a highest price below the lowest, gets error 422 ("your input is wrong"). In the app you will not see that error for prices, because React swaps the two numbers before sending them. Then Laravel adds one condition for each filter and sorts the result. This is the sorting part:

@code backend/app/Http/Controllers/Api/ListingFeedController.php :: match ($request->input('sort', 'newest')) :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 59 | Reads the `sort` value, `newest` if none. | There is always an order. |
| 60-61 | Cheapest or most expensive first. | Price is stored in centavos (₱450 is 45000), so there are no rounding errors. |
| 62 | Otherwise newest first. | The default feed. |

@test backend/tests/Feature/Api/DiscoveryTest.php :: searches the title and description

### Open a listing

1. Click a card.
2. You see the photo, price, condition, description and seller.
3. The main button says **Log in to contact** followed by the seller's name.

![A listing seen by a guest](screenshots-v2/guest-listing.png)

@code backend/app/Http/Controllers/Api/ListingController.php :: public function show(Request $request, Listing $listing) :: 8

| Line | What it does | Why it is there |
|---|---|---|
| 18 | Laravel finds the listing from the ID in the URL (route model binding). | You do not write the lookup yourself. A missing ID gives 404. |
| 21 | Gets the viewer, or `null` for a guest. | The route is public. |
| 23 | Asks `ListingPolicy` whether this viewer may see it. | A policy is a class that holds permission rules. A guest gets 404 for a sold or hidden item. |
| 25 | Sends the listing back as JSON. | React draws it. |

@test backend/tests/Feature/Api/ListingTest.php :: hides a hidden or sold listing from a guest

### Seller profile

On a listing, click **View profile**. You see the seller's name, picture, location and available items (the first 24). `PublicUserResource` decides which fields leave the server. A Resource is the class that turns a database row into JSON.

@code backend/app/Http/Resources/PublicUserResource.php :: return [ :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 14-17 | Sends only ID, name, location and picture. | Email and role are never listed, so they cannot leak. |

![Seller profile](screenshots-v2/guest-seller-profile.png)

### Register

1. Click **Create account**.
2. Enter name, email, password, and the password again.
3. Click **Create account**. You are signed in right away.

![Register form](screenshots-v2/register.png)

Before sending the form, React asks Laravel for a CSRF cookie. CSRF is an attack where another website sends requests using your login, and this token stops it.

@code frontend/src/auth/AuthProvider.jsx :: async function signIn :: 5

Then Laravel checks the input:

@code backend/app/Http/Requests/RegisterRequest.php :: 'name' => ['required' :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 27 | Name is required, at most 255 characters. | Every account needs a name. |
| 28 | Email must look like an email, must not be the admin's, and must be new (`unique:users`). | One account per email, and nobody can claim the admin address. |
| 29 | Password needs at least 8 characters (Laravel's default), at most 72 bytes, and must match the confirmation. | The hashing method (bcrypt) ignores anything past 72 bytes. |

If a rule fails, Laravel answers 422 and React shows each message under its field. If all pass:

@code backend/app/Http/Controllers/Api/RegisteredUserController.php :: $attributes = $request->validated(); :: 8

| Line | What it does | Why it is there |
|---|---|---|
| 20 | Hashes (scrambles one way) the password. | The real password is never stored. |
| 21 | Creates the user. | `role` cannot be set from the form, so nobody can register as admin. |
| 23 | Signs the user in. | No second login step. |
| 24 | Gives the session a new ID. | Stops someone who planted an old session ID from using it. |
| 26 | Answers 201 ("created") with the user. | React now knows who you are. |

A session is the server's memory that you are logged in. Your browser holds a cookie that points to it.

@test backend/tests/Feature/Api/AuthTest.php :: ignores a role supplied during registration

> **Say this in the Q&A:** Registration is validated by a Form Request. The password is hashed, the role cannot be sent by the user, and we use a session cookie through Sanctum, so there is no token stored in the browser's JavaScript.

### Log in

1. Open `/login`.
2. Enter email and password. For a demo buyer use `ben@demo.test` and `ShelfieDemo2026!`.
3. If you came from a page that needed a login, you are sent back to it.

![Login form](screenshots-v2/login.png)

![Wrong password](screenshots-v2/login-error.png)

@code backend/app/Http/Controllers/Api/AuthenticatedSessionController.php :: if (! $authenticated) { :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 35-36 | A wrong password, or a blocked account, becomes an error on the email field. | React can show it in the form. |
| 39 | New session ID after a successful login. | Same protection as in registration. |
| 41 | Returns the user. | React updates the header. |

You get 5 login tries per minute for the same email from the same address.

@test backend/tests/Feature/Api/AuthTest.php :: limits login to five attempts per minute
