# Laravel as a REST API

Laravel is the PHP framework that runs Shelfie's server. It receives requests, checks them, reads or writes the database, and sends an answer back. All the code in this chapter lives in the `backend/` folder.

## What a REST API is

An API is a way for one program to ask another program for something. Here the React app in your browser asks Laravel.

A REST API does this over ordinary web requests, using these ideas:

- Each thing has its own address (a URL). A listing is at `/api/listings/1`.
- The method says what you want to do with it. `GET` reads, `POST` creates, `PATCH` changes, `DELETE` removes.
- The answer comes back as JSON, a text format made of names and values.
- A status code, a three-digit number, says how it went. Codes starting with 2 mean success. Codes starting with 4 mean the request had a problem.

Create, read, update and delete are called CRUD. The listing is the resource where Shelfie shows all four.

### The listing routes

A route is one method plus one URL that Laravel knows how to answer.

| Method and URL | What it does | Who | Success | Possible errors |
|---|---|---|---|---|
| `GET /api/listings` | Shows the feed, with search and filters | Anyone | 200 | 422 bad filter |
| `GET /api/listings/{listing}` | Shows one listing | Anyone | 200 | 404 missing or not visible to you |
| `POST /api/listings` | Creates a listing with a photo | Member | 201 | 401, 419, 422 |
| `PATCH /api/listings/{listing}` | Edits a listing | Owner | 200 | 401, 403, 404, 419, 422 |
| `DELETE /api/listings/{listing}` | Deletes a listing | Owner | 204 | 401, 403, 404, 419 |
| `GET /api/me/listings` | Shows your own listings | Member | 200 | 401 |

`{listing}` is a placeholder for the listing's number. To edit a listing, React sends `POST` with an extra field `_method=PATCH`, because PHP cannot read an uploaded photo from a real `PATCH` request. Laravel treats it as `PATCH`.

The meaning of each code is in [Error status codes](#error-status-codes) at the end of this chapter. The admin panel also has a page that documents the listing routes, at `http://localhost:8000/admin/api-docs`.

To see every route the app has, run this inside `backend/`:

```bash
php artisan route:list --path=api
```

`artisan` is Laravel's command-line tool.

### Try it with curl

`curl` sends a web request from the terminal. With the server running, type:

```bash
curl -i http://localhost:8000/api/listings/1 -H "Accept: application/json"
```

`-i` shows the status line, and `-H` tells Laravel you want JSON. With the demo data, the answer looks roughly like this (headers shortened; numbers and dates may differ):

```
HTTP/1.1 200 OK
Content-Type: application/json

{"data":{"id":1,"title":"Denim jacket",
"description":"Size medium. Worn a few times, no tears or stains.",
"condition":"good","price_centavos":45000,"status":"available",
"category":{"id":1,"name":"Clothes","slug":"clothes"},
"images":[{"url":"http://localhost:8000/storage/listing-photos/listings/demo-1.jpg",
"position":0}],
"seller":{"id":2,"name":"Ana Reyes","location":"Sampaloc, Manila","avatar_url":null},
"is_owner":false,"is_saved":false,"created_at":"2026-12-10T09:00:00Z"}}
```

The price is in centavos, so `45000` means ₱450. If you get 404, there is no visible listing with that number. Try another one.

> **Say this in the Q&A:** Our backend is a REST API. Each listing has a URL, the HTTP method says whether we read, create, edit or delete it, and Laravel answers with JSON and a status code.

## Routing

### How we did it

Routing means matching a request to the code that handles it. Shelfie has two route files:

| File | Used by | Answers with |
|---|---|---|
| `routes/api.php` | The React app. Every URL here starts with `/api`. | JSON |
| `routes/web.php` | The admin panel in the browser, under `/admin`. | HTML pages |

Each route names a controller, which is a PHP class, and a method inside it.

### Why

All the addresses are listed in one place, so you can find the code for any request by reading one file.

### The line

@code backend/routes/api.php :: Route::get('/listings/{listing}', [ListingController::class, 'show']); :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 33 | `GET /api/listings/{listing}` runs `show` in `ListingController`. | It sits outside any group, so guests can open a listing. |
| 35 | Starts a route group that uses `auth:sanctum`. | Every route inside needs a signed-in user. Without one the answer is 401. |
| 36 to 38 | Create, edit and delete. | Same URL pattern, different method, different controller method. |
| 39 | Your own listings. | `me` means the signed-in user, so the URL needs no user number. |

A route group lets you put one rule on many routes at once. A middleware is that rule: code that runs before the controller and can stop the request.

#### Route model binding

Look at the `show` method's inputs: `show(Request $request, Listing $listing)`. Because the route says `{listing}` and the method asks for a `Listing`, Laravel takes the number from the URL, loads that row from the database, and hands it to you. If there is no such row, it answers 404 and your code never runs. This is called route model binding.

#### Numbers only, and rate limits

@code backend/app/Providers/AppServiceProvider.php :: foreach (['listing' :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 30 | Lists the placeholder names used in routes. | One loop covers them all. |
| 31 | Each placeholder must be digits (`[0-9]+`). | `/api/listings/abc` is a 404 and never reaches the database. |

@code backend/app/Providers/AppServiceProvider.php :: RateLimiter::for('login' :: 11

| Line | What it does | Why it is there |
|---|---|---|
| 36 | Defines a limit named `login`. | A route uses it with `->middleware('throttle:login')`. |
| 40 | Allows 5 tries per minute for each email and IP address. | Slows down someone guessing passwords. |
| 44 to 46 | Per minute: 20 photo uploads, 10 AI detections, 60 messages. | Stops one person flooding the server or the AI service. |

Going over a limit gives status 429.

@test backend/tests/Feature/Api/LaneARouteTest.php :: answers 404 to an ID that is not a number

## Validation

### How we did it

Validation means checking input before using it. Each form has a Form Request, a class in `app/Http/Requests/` that holds the rules. When a controller method asks for `StoreListingRequest`, Laravel runs the rules first. If any rule fails, the controller does not run.

### Why

Anyone can send a request with curl and skip the browser's checks, so the server has to check everything itself. Keeping rules in their own class also keeps controllers short.

### The line

@code backend/app/Http/Requests/StoreListingRequest.php :: public function rules(): array :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 13 | Title is required, must be text, at most 255 characters. | A listing with no title is useless. |
| 15 | Condition must be one of four words. | Nobody can invent a fifth condition. |
| 17 | Price is a whole number, 0 or more. | No negative prices. The maximum is the largest number the column holds. |
| 18 | The category must exist in the `categories` table. | Stops a listing pointing at nothing. |
| 20 | The photo must be a JPEG or PNG up to 10 MB. | `max` counts kilobytes for files. |

### What a failed check sends back

The status is 422 and the body has the same shape every time. This is the real answer to `GET /api/listings?min_price=500&max_price=100`:

```json
{
  "message": "The max price field must be greater than or equal to 500.",
  "errors": {
    "max_price": ["The max price field must be greater than or equal to 500."]
  }
}
```

`message` is a summary. `errors` has one entry per bad field, so React can show each message next to its input.

### Our own rule: BcryptPassword

Passwords are stored as a hash, a scrambled form that cannot be turned back into the password. The hashing method we use, bcrypt, only reads the first 72 bytes. So we wrote one rule of our own to refuse anything it would silently cut off.

@code backend/app/Rules/BcryptPassword.php :: if (strlen($value) > 72) :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 18 | Checks the length in bytes. | Two long passwords with the same first 72 bytes would otherwise both work. |
| 19 | `$fail(...)` records the error message. | This is how a custom rule says "not valid". |
| 24 | Refuses the null character. | bcrypt cannot handle it properly. |

It is used on registration, next to Laravel's built-in rules:

@code backend/app/Http/Requests/RegisterRequest.php :: 'name' => ['required' :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 28 | The email must be valid, not the admin's, and not already used. `bail` stops at the first failure. | Nobody can register as the admin. |
| 29 | The password passes `BcryptPassword`, matches the confirmation field, and meets Laravel's default password rules. | `new BcryptPassword` plugs our rule into the list. |

@test backend/tests/Feature/Api/ListingTest.php :: rejects bad input with 422 and saves nothing

> **Say this in the Q&A:** Every input is checked on the server by a Form Request. If something is wrong, Laravel answers 422 with a message for each bad field and saves nothing.

## Roles and access

### How we did it

The database knows two roles, stored in `users.role`: `member` and `admin`. A guest is anyone who is not signed in. A seller and a buyer are the same member account used in two ways.

| Who | Can do | Stopped by |
|---|---|---|
| Guest | Browse the feed, open listings and public profiles, register, log in | `auth:sanctum` gives 401 on everything else |
| Member | Sell, edit their own listings, save, message, ask to buy | Policies give 403 on other people's things |
| Admin | Use the admin panel at `/admin` | The `admin` middleware gives 403 to members |

Laravel has two tools for permission:

- A Gate is a yes or no question with a name. We have one, called `admin`.
- A Policy is a class of such questions about one kind of record. We have four.

| Policy | Rule in one line |
|---|---|
| `ListingPolicy` | Only the owner edits or deletes. Others only see it if it is visible to them. |
| `UploadPolicy` | Only the person who uploaded a room photo can use it. |
| `ConversationPolicy` | Only the buyer and the seller can read or write the chat. |
| `PurchaseRequestPolicy` | The seller accepts or declines. The buyer cancels. You cannot buy your own item. |

### Why

Hiding a button in React does not protect anything, because someone can send the request by hand. Laravel checks permission on every request.

### The line: the admin Gate and middleware

@code backend/app/Providers/AppServiceProvider.php :: Gate::define('admin' :: 1

@code backend/app/Http/Middleware/EnsureUserIsAdmin.php :: public function handle :: 6

@code backend/routes/web.php :: Route::middleware(['auth', 'admin']) :: 3

| File and line | What it does | Why it is there |
|---|---|---|
| `AppServiceProvider` 34 | Defines the `admin` Gate: is this user's role admin? | One definition, used everywhere. |
| `EnsureUserIsAdmin` 14 | If the Gate says no, stop with 403. | `abort_unless` means "stop unless this is true". |
| `EnsureUserIsAdmin` 16 | Otherwise pass the request on. | `$next` is the next step, ending at the controller. |
| `web.php` 21 | Every route in this group needs sign-in, then admin. | A new admin page added inside is protected automatically. |

### The line: owner checks

@code backend/app/Policies/ListingPolicy.php :: public function update(User $user :: 4

@code backend/app/Http/Requests/UpdateListingRequest.php :: public function authorize :: 4

| File and line | What it does | Why it is there |
|---|---|---|
| `ListingPolicy` 51 | True only if your ID equals the listing's `user_id`. | This is the owner check. |
| `UpdateListingRequest` 14 | Asks the policy whether you can `update` this listing. | If false, Laravel answers 403 before checking the input. |

For delete, the controller asks directly with `Gate::forUser($request->user())->authorize('delete', $listing)`.

Viewing works a little differently. `ListingPolicy::view` answers 404 instead of 403, so a stranger cannot even tell that a hidden listing exists. The owner can always see their own. A buyer who messaged or sent a request can still open it after it is sold.

Laravel also never trusts an owner number sent by the browser. New listings are created with `$request->user()->listings()->create(...)`, which fills in `user_id` from the signed-in user.

### The line: blocked members

An admin can block a member. A blocked member cannot log in, and their listings disappear from the public. If they were already signed in, this middleware signs them out on their next request:

@code backend/app/Http/Middleware/EnsureUserIsNotBlocked.php :: if (! $request->user()?->isBlocked()) :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 14 to 15 | Guests and members who are not blocked carry on. | `?->` means "only ask if there is a user". |
| 19 | Signs the blocked member out. | The block takes effect immediately. |
| 22 | Throws away their session. | The old cookie stops working. |
| 26 | Continues the request as a guest. | Public pages still work for them. |

@test backend/tests/Feature/Api/ListingTest.php :: answers 403 when another member updates a listing

@test backend/tests/Feature/Admin/AdminAccessTest.php :: shows the forbidden page when a member opens the admin panel

> **Say this in the Q&A:** Access has three layers. Middleware checks that you are signed in, a Gate checks that you are an admin, and Policies check that the thing you are changing is yours.

## Sign-in: Sanctum, session cookie and CSRF

### How we did it

Sanctum is Laravel's official library for signing users in to an API. We use its session mode:

1. React asks for `/sanctum/csrf-cookie`.
2. React sends the email and password to `POST /api/login`.
3. Laravel creates a session, a record on the server that says who you are, and gives the browser a cookie that points to it.
4. The browser sends that cookie with every later request.

We do not use API tokens.

CSRF (cross-site request forgery) is an attack where another website makes your browser send a request to ours, using your cookie. To block it, Laravel gives our app a secret CSRF token and requires it on every request that changes something. Another website cannot read the token. A missing or old token gives 419.

### Why

The React app is our own website, so a cookie is the simplest safe choice. Our JavaScript never has to store a password or a login token.

### The line

@code backend/bootstrap/app.php :: $middleware->statefulApi(); :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 21 | Lets API requests from our React app use the session cookie and CSRF check. | This switches on Sanctum's session mode. |
| 22 to 23 | Adds the blocked-member check to web and API requests. | Nobody has to remember to add it per route. |
| 26 | Runs the blocked check before the sign-in check. | Otherwise a blocked member would pass the sign-in check first. |
| 27 | Gives the admin middleware the short name `admin`. | So `web.php` can write `'admin'`. |

After a correct password, login does this:

@code backend/app/Http/Controllers/Api/AuthenticatedSessionController.php :: $request->session()->regenerate(); :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 39 | Gives the session a new ID. | An ID someone planted before login becomes useless. |
| 41 | Returns the user as JSON. | React now knows who is signed in. |

@test backend/tests/Feature/Api/AuthTest.php :: logs in a member with a case-insensitive email

> **Say this in the Q&A:** We use Sanctum with a session cookie. Laravel remembers who you are on the server, and the CSRF token stops other websites from acting as you.

## API Resources

### How we did it

An API Resource is a class that decides which fields of a record go into the JSON. They are in `app/Http/Resources/`.

### Why

A database row holds things nobody else should see, such as a password hash or an email. The resource is a list of what is allowed out. It also means the listing routes all return a listing in the same shape.

### The line

@code backend/app/Http/Resources/ListingResource.php :: 'seller' => new PublicUserResource :: 5

@code backend/app/Http/Resources/PublicUserResource.php :: return [ :: 6

| File and line | What it does | Why it is there |
|---|---|---|
| `ListingResource` 33 | Shows the seller using the public version of a user. | One resource can use another. |
| `ListingResource` 36 | Includes `is_hidden` only when you own the listing. | `when` leaves the field out for everyone else. |
| `ListingResource` 37 | True if you saved this listing. | React uses it to fill the save button. |
| `PublicUserResource` 14 to 17 | Four fields: id, name, location, avatar. | No email, no role, no password. |

@test backend/tests/Feature/Api/ResourceShapeTest.php :: keeps email, role and file paths out of public shapes

## Eloquent relationships

### How we did it

Eloquent is Laravel's way of working with the database through PHP classes called models. One model is one table, and one object is one row. A relationship is a method that says how tables connect.

| Relationship | Meaning | Example |
|---|---|---|
| `belongsTo` | This row points to one other row. | A listing belongs to a seller. |
| `hasMany` | Many rows point to this one. | A listing has many images. |

### Why

You can write `$listing->seller->name` instead of writing a database query by hand.

### The line

@code backend/app/Models/Listing.php :: public function seller(): BelongsTo :: 14

| Line | What it does | Why it is there |
|---|---|---|
| 44 | The `user_id` column points to the seller. | We name the column because the method is `seller`, not `user`. |
| 49 | The `category_id` column points to the category. | Laravel guesses the column name from the method name. |
| 54 | A listing has many images, in order of `position`. | The first photo always comes first. |

## with() and the N+1 problem

### How we did it

Every list of listings loads its related rows up front using `with()`.

### Why

Suppose you show 3 listings and the seller's name under each:

```php
$listings = Listing::all();            // 1 query for the listings
foreach ($listings as $listing) {
    echo $listing->seller->name;       // 1 more query each time
}
```

That is 1 + 3 = 4 queries. With 100 listings it is 101. This is the N+1 problem: one query for the list, then N more for its N rows. A query is one question to the database, and each one takes time.

```php
$listings = Listing::with('seller')->get();   // 2 queries in total
```

Laravel now fetches the listings, then all their sellers in one go.

### The line

@code backend/app/Http/Controllers/Api/ListingFeedController.php :: $query = Listing::visible()->with([ :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 21 | `visible()` keeps only available, unhidden listings from sellers who are not blocked. | It is a reusable filter written once in the model. |
| 22 to 24 | Loads category, images and seller for the whole page. | One query each, however many listings there are. |
| 25 | Loads only your own saves. | Needed for `is_saved`. |

The test below fills a page with 24 listings and fails if the feed uses more than 8 queries.

@test backend/tests/Feature/Api/DiscoveryTest.php :: loads a full page of 24 listings with a bounded number of queries

> **Say this in the Q&A:** N+1 means running one extra query for every row in a list. We avoid it with `with()`, which loads all the related rows together.

## Transactions and locks: accepting a purchase request

### How we did it

When a seller accepts a request, three things must change: the listing becomes sold, the chosen request becomes accepted, and every other pending request becomes declined.

A transaction (`DB::transaction`) is a group of database changes that all happen or none happen. A lock (`lockForUpdate`) holds one row, so a second request that wants the same row has to wait its turn.

### Why

Without the transaction, a crash halfway could leave a sold item with buyers still waiting. Without the lock, two accepts at the same moment could both see "available" and sell one item twice.

### The line

@code backend/app/Http/Controllers/Api/PurchaseRequestController.php :: DB::transaction(function () use ($purchaseRequest, $status) { :: 11

| Line | What it does | Why it is there |
|---|---|---|
| 90 | Starts the transaction. | Any error inside undoes all of it. |
| 92 | Loads the listing and locks its row. `withTrashed` includes a deleted one. | A second decision waits here. |
| 95 | Reads the request again. | It may have changed while we waited. |
| 96 | If it is no longer pending, stop with 409. | 409 means "things changed before you got here". |
| 99 to 100 | Refuses to accept a deleted, hidden or sold listing. | You can only sell what is still for sale. |

@code backend/app/Http/Controllers/Api/PurchaseRequestController.php :: $listing->status = 'sold'; :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 102 to 103 | Marks the listing sold. | It leaves the public feed. |
| 106 to 109 | Declines all other pending requests for it. | Only one buyer can win. |
| 112 to 113 | Saves the seller's decision. | The last change before the transaction is saved. |

Our tests check that accepting twice does not sell twice, one request after the other. We have not tested two accepts at exactly the same moment on the real PostgreSQL database.

@test backend/tests/Feature/Api/PurchaseRequestsTest.php :: lets the seller accept: the listing is sold and other pending requests are declined

> **Say this in the Q&A:** Accepting runs in a transaction, so all the changes happen together. We also lock the listing, so two people cannot both buy it.

## Soft deletes

### How we did it

A soft delete does not remove the row. It writes the time into a `deleted_at` column, and Laravel then leaves that row out of normal queries.

### Why

If a listing already has chats or purchase requests, removing it would break that history. A listing with no history is removed for good, along with its photo.

### The line

@code backend/app/Http/Controllers/Api/ListingController.php :: if ($listing->conversations()->exists() :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 76 | Does this listing have any chat or purchase request? | Decides which kind of delete. |
| 78 | `delete()` is a soft delete, because the model uses `SoftDeletes`. | The history survives. |
| 82 | `forceDelete()` removes the row. | Nothing depends on it. |
| 83 | Deletes the photo files. | No leftover files. |

@test backend/tests/Feature/Api/ListingTest.php :: soft deletes a listing with history and keeps its photo

## Migrations, factories and seeders

### How we did it

| Name | What it is | Folder |
|---|---|---|
| Migration | PHP code that creates or changes a table | `database/migrations/` |
| Factory | A recipe for fake rows, used in tests | `database/factories/` |
| Seeder | Code that inserts starting data the app needs | `database/seeders/` |

### Why

Everyone on the team can build the same database with a command, and nobody has to click through a database screen to make tables.

### The line

@code backend/database/migrations/2026_12_09_000200_create_listings_table.php :: Schema::create('listings' :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 12 | An ID number that counts up by itself. | Every row needs a unique name. |
| 13 | `user_id` must match a real user. Deleting the user deletes their listings. | This link is called a foreign key. |
| 14 | A category cannot be deleted while listings use it. | No listing is left without a category. |
| 18 | The price is a whole number of centavos. | Whole numbers avoid rounding errors with money. |
| 21 | Adds `deleted_at`. | This is what makes soft deletes work. |
| 22 | Adds `created_at` and `updated_at`. | Laravel fills them in. |

@code backend/database/factories/ListingFactory.php :: return [ :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 18 to 19 | Makes a new user and category for the listing. | A test can create a listing in one line. |
| 20 to 23 | Fills in random text, condition and price. | `fake()` invents the values. |

@code backend/database/seeders/CategorySeeder.php :: foreach (['Clothes' :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 14 | Goes through the six category names. | The app needs them before anyone can sell. |
| 15 | Creates each one only if it is missing. | Safe to run twice. |

The commands that run migrations and seeders change a real database, so read the Commands section in the chapter Reference before you try one.

## Blade

### How we did it

Blade is Laravel's template language for making HTML pages. Shelfie uses it for the admin panel only. The member screens are React. The admin routes are in `web.php` and the pages are in `resources/views/admin/`.

### Why

The course asks for a Blade interface, and an admin panel of tables and forms suits it well.

### The line

@code backend/app/Http/Controllers/Admin/ListingController.php :: $listings = Listing::with(['seller', 'category']) :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 17 | Gets 15 listings per page, newest first, with seller and category. | `with()` again, to avoid N+1. |
| 19 | Builds an HTML page from a Blade file and gives it the listings. | An API controller would return JSON here. |

The pages themselves are covered in the Admin chapter.

## Error status codes

### How we did it

Every error from the API is JSON with a `message`. Validation errors also have `errors`.

| Code | Means | Example in Shelfie |
|---|---|---|
| 200 | OK | You opened a listing. |
| 201 | Created | You published a listing. |
| 204 | Done, nothing to send back | You deleted a listing. |
| 401 | You are not signed in | A guest tries to delete. |
| 403 | Signed in, but not allowed | You edit someone else's listing. |
| 404 | Not found, or not yours to see | A hidden listing. |
| 409 | The situation changed | The item is already sold. |
| 419 | CSRF token missing or old | A write request without the token. |
| 422 | Invalid input | A negative price. |
| 429 | Too many requests | A sixth login try within a minute. |
| 502 | An outside service failed | The AI could not read the photo. |
| 503 | Service unavailable | The health check cannot reach the database. |

### Why

The React app reads the code to decide what to do: show field errors for 422, or ask you to sign in again for 401.

### The line

@code backend/bootstrap/app.php :: $exceptions->render(function (NotFoundHttpException :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 37 | Catches every "not found" error. | One place handles them all. |
| 38 to 39 | For API requests, answers `{"message": "Not found."}` with 404. | Laravel's default message would name our internal class. |

You can see two errors yourself:

```bash
curl -i http://localhost:8000/api/listings/abc -H "Accept: application/json"
curl -i -X DELETE http://localhost:8000/api/listings/1 -H "Accept: application/json"
```

The first answers 404. The second answers 401, because curl is not signed in, and nothing is deleted.

> **Say this in the Q&A:** We use standard status codes. 401 means sign in first, 403 means it is not yours, 404 means it is not there, and 422 means your input is wrong.
