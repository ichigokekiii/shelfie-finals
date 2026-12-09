# Admin

## What this role does

The admin looks after the marketplace. In the admin panel you can:

- add, rename and delete categories
- hide, unhide or delete any listing
- block and unblock members
- read a page that documents the listing API

The admin panel is not part of the React app. Laravel builds these pages itself with **Blade**, its template language: the server fills in an HTML page and sends the finished page to the browser. So this chapter has no React code.

## Why it is in the system

Anyone can register and post a listing. Without a moderator, a fake or rude listing would stay up for everyone to see, and the person who posted it could keep doing it. The admin can hide the listing, delete it, or block the account.

> **Say this in the Q&A:** The admin is our moderator. Members create content, and the admin can take it down or block the person who made it. Only an account with the admin role can open those pages, and Laravel checks that on every request.

## How to log in

1. Open http://localhost:8000/admin/login (port 8000 is Laravel).
2. Email `admin@demo.test`, password `ShelfieAdmin2026!`.
3. Press **Log in**. You land on the Dashboard.

![The admin login page](screenshots-v2/admin-login.png)

### How the admin account is created

You cannot register as an admin. The account is made by a **seeder**, a PHP class that puts starting data into the database. You run it from the `backend` folder:

```bash
php artisan db:seed --class=AdminSeeder
```

It reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`, the private settings file. The demo setup script does this step for you.

@code backend/database/seeders/AdminSeeder.php :: $admin = User::firstOrNew :: 10

| Line | What it does | Why it is there |
|---|---|---|
| 37 | Finds the user with that email, or prepares a new one | Running the seeder twice does not create two admins |
| 39 to 41 | Stops if the email already belongs to a member | A member's account is never silently turned into an admin |
| 44 | Hashes the password (scrambles it one way) | The real password is never stored |
| 45 to 46 | Sets the role to `admin` and saves | This is where the app gives someone the admin role |

### Why you cannot register as admin

@code backend/app/Models/User.php :: // Keep role and blocked_at :: 3

Line 17 lists the only columns a form is allowed to fill in one go (Laravel calls this **mass assignment**). `role` is not on the list. If someone adds `role=admin` to the register request, it is ignored. The registration rules also refuse the admin's email address with "This email is reserved."

@test backend/tests/Feature/Api/AuthTest.php :: ignores a role supplied during registration

> **Say this in the Q&A:** The admin is created by a seeder from settings in `.env`. The register form cannot set the role because `role` is not fillable on the User model.

## Pages

| Page | URL (after `http://localhost:8000`) | What you do there |
|---|---|---|
| Log in | `/admin/login` | Sign in as admin |
| Dashboard | `/admin` | See who you are signed in as and pick a section |
| Categories | `/admin/categories` | Add, edit, delete categories |
| Listings | `/admin/listings` | Hide, unhide, delete listings |
| Users | `/admin/users` | Block, unblock members |
| API docs | `/admin/api-docs` | Read example requests and responses |

The three list pages show 15 rows per page.

## Features

### The admin routes and the two locks

A **route** connects a URL to the PHP code that answers it. The admin routes are in `routes/web.php`.

@code backend/routes/web.php :: Route::prefix('admin') :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 15 | Every route inside starts with `/admin` and has a name starting `admin.` | You write the prefix once |
| 16 to 19 | The two login routes, outside the lock. `throttle:login` allows 5 tries a minute | You must reach the login page before you are signed in. The limit slows password guessing |
| 21 | Everything inside needs `auth` (signed in) and `admin` (has the role) | One line protects all the admin pages |
| 22 | The dashboard | |
| 23 | `Route::resource` creates the category routes. `only` keeps five of them | Standard names for list, add, edit form, save and delete |
| 24 to 27 | Listing routes: list, hide, unhide, delete | `PATCH` means "change", `DELETE` means "remove" |

The `admin` lock is a small middleware.

@code backend/app/Http/Middleware/EnsureUserIsAdmin.php :: public function handle :: 6

Line 14 asks the `admin` Gate. If the answer is no, Laravel stops with a 403. Line 16 lets the request continue to the controller. The Gate itself is one line:

@code backend/app/Providers/AppServiceProvider.php :: Gate::define('admin' :: 1

It says yes when the user's role is `admin`.

### Admin login

1. Type your email and password and press **Log in**.
2. Laravel checks the password.
3. It then checks that you are not blocked and that you are an admin.
4. If all pass, you go to the Dashboard. If not, you stay on the form with a message.

@code backend/app/Http/Controllers/Admin/AuthenticatedSessionController.php :: $authenticated = $guard->attemptWhen :: 15

| Line | What it does | Why it is there |
|---|---|---|
| 27 | `attemptWhen` checks the password, then runs the function before signing you in | A correct password alone is not enough |
| 28 to 31 | A blocked account is refused | Blocking must also apply here |
| 34 to 35 | An admin is let in | Uses the same Gate as the middleware |
| 38 to 40 | Anyone else gets "This account cannot use the admin panel." | A member is never signed in through this form |

@test backend/tests/Feature/Admin/AdminLoginTest.php :: shows a readable error without signing in a member

**Log out** is the button in the top bar. It ends your session and returns you to the login page.

### Dashboard

The dashboard greets you by name and points you to the links in the top bar. It has no charts or counts.

![The admin dashboard](screenshots-v2/admin-dashboard.png)

### Categories: add, edit, delete

A category is the group a listing belongs to, such as Books or Clothes. **CRUD** means create, read, update, delete.

1. Open **Categories**. You see each name, its **slug** (the URL friendly version, such as `school`) and how many listings it has.
2. To add one, type a name and press **Add category**.
3. To rename one, press **Edit**, change the name, press **Save**.
4. To remove one, press **Delete** and confirm.

![The categories page](screenshots-v2/admin-categories.png)

The name is checked by a **Form Request**, a class that holds the validation rules for one form. If a rule fails, Laravel sends you back with the error under the field, and the controller never runs.

@code backend/app/Http/Requests/CategoryRequest.php :: public function rules(): array :: 8

| Line | What it does | Why it is there |
|---|---|---|
| 25 | The name is required, must be text, at most 50 characters | No empty or huge names |
| 27 | The slug must not already exist in the `categories` table, except on the category you are editing | Stops two "Books" categories, but lets you save one without renaming it |

You never type the slug. The same class makes it from the name before the rules run.

**You cannot delete a category that still has listings.**

@code backend/app/Http/Controllers/Admin/CategoryController.php :: public function destroy :: 15

| Line | What it does | Why it is there |
|---|---|---|
| 48 | Counts the category's listings, including soft deleted ones | A soft deleted listing (explained below) still points at its category |
| 50 to 54 | If there is at least one, goes back with an error message | Otherwise those listings would have no category |
| 56 to 58 | Deletes the empty category and shows "Deleted ..." | |

@test backend/tests/Feature/Admin/CategoryManagementTest.php :: keeps a category that still has a listing

> **Say this in the Q&A:** Categories have full create, read, update and delete. A Form Request validates the name, and the controller refuses to delete a category that listings still use.

### Hide, unhide and delete listings

1. Open **Listings**. Each row shows title, seller, category, price, status and visibility.
2. Press **Hide** to take a listing off the marketplace. The button becomes **Unhide**.
3. Press **Unhide** to put it back.
4. Press **Delete** and confirm to remove it. There is no undo button.

![The listings moderation page](screenshots-v2/admin-listings.png)

@code backend/app/Http/Controllers/Admin/ListingController.php :: public function hide :: 6

Line 25 sets `is_hidden` to true and saves. Members cannot change this column themselves, so the code uses `forceFill`, which skips the mass assignment guard.

What a hidden listing means:

| Who | What they see |
|---|---|
| Guests and other members | It is gone from the feed. Opening its link gives "not found" (404) |
| The seller | Can still open it. Cannot unhide it |
| Someone trying to save it, start a chat or ask to buy | Refused with 404 |
| The seller accepting an old purchase request on it | Refused. The screen says "This item is no longer available." |

Delete works in two ways, depending on whether anyone has used the listing.

@code backend/app/Http/Controllers/Admin/ListingController.php :: $locked = Listing::lockForUpdate :: 10

| Line | What it does | Why it is there |
|---|---|---|
| 41 | Locks the listing's row while this runs | Nothing else can change it halfway through |
| 43 | Checks for chats or purchase requests | Other people's history depends on this listing |
| 44 | **Soft delete**: the row stays in the database, marked as deleted | The history survives |
| 49 to 50 | No history: collects the photo paths and removes the row for good | Nothing needs it. The photo files are deleted afterwards |

@test backend/tests/Feature/Admin/ListingModerationTest.php :: hides a listing from the public and shows it again

> **Say this in the Q&A:** Hide is temporary and can be undone. Delete removes the listing, but if it has messages or purchase requests we soft delete it so that history is not lost.

### Block and unblock members

1. Open **Users**. Each row shows name, email, role, number of listings, join date and status.
2. Press **Block** on a member and confirm.
3. Press **Unblock** to let them back in.

Admin rows have no button, and the server also refuses to block an admin.

![The users page](screenshots-v2/admin-users.png)

@code backend/app/Http/Controllers/Admin/UserController.php :: public function block :: 15

| Line | What it does | Why it is there |
|---|---|---|
| 22 | Refuses with 403 if the target is an admin | An admin cannot lock out an admin |
| 25 | Starts a **transaction**: both changes are saved, or neither is | No half blocked account |
| 27 | Writes the current time into `blocked_at` | Empty means active, a date means blocked |
| 30 | Deletes the member's rows in the sessions table | Signs them out on every device at once |

What blocking does across the system:

| Place | Effect | Code |
|---|---|---|
| Already signed in | Signed out. The next page that needs a login asks for one | `UserController`, `EnsureUserIsNotBlocked` |
| Member login and admin login | Refused with "This account has been blocked." | both `AuthenticatedSessionController` files |
| Feed, search, saved list, their profile's listing list | Their listings disappear | `Listing::visible()` |
| A direct link to their listing | 404 for everyone else | `ListingPolicy` |
| Saving it, starting a chat, asking to buy | 404 | `SaveController`, `ConversationController`, `PurchaseRequestController` |
| Admin listings page | Their rows say "Seller blocked" | `admin/listings/index.blade.php` |

Some things stay. Their profile page still opens, with no listings on it. Chats and purchase requests that already exist are not removed, and the code does not stop the other person from adding a message to an old chat.

![A blocked member trying to log in](screenshots-v2/blocked-login.png)

Most of the "disappear" rows come from one reusable filter on the Listing model.

@code backend/app/Models/Listing.php :: public function scopeVisible :: 7

Lines 37 to 39 mean: the public sees a listing only if it is available, not hidden, and its seller is not blocked.

There is also a safety net that runs on every web and API request:

@code backend/app/Http/Middleware/EnsureUserIsNotBlocked.php :: if (! $request->user()?->isBlocked()) :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 14 to 16 | Not blocked (or not signed in): carry on | Normal requests are untouched |
| 19 to 24 | Blocked: sign them out and throw away the session | Catches a blocked person who somehow still has a session |
| 26 | Continue as a guest | Public pages still work for them |

Unblocking empties `blocked_at`. Their listings show again (unless sold or hidden), and they have to log in again.

@test backend/tests/Feature/Admin/UserBlockingTest.php :: blocks a member and unblocks them again

@test backend/tests/Feature/Admin/UserBlockingTest.php :: hides a blocked seller's listings from the public until unblocked

> **Say this in the Q&A:** Blocking saves a date on the user and deletes their sessions, so they are signed out immediately. They cannot log in again, and their listings are hidden from everyone until we unblock them.

### API docs page

The **API** is the set of URLs the React app calls to get and send data. This page lists six listing routes (browse, show one, create, edit, delete, my listings) with who may call each, an example request, an example response and the errors.

The text is written by hand in `ApiDocsController`. Laravel does not generate it, and it does not cover the login, upload, message or purchase routes. The page's introduction says some routes "may not be built yet". That sentence is out of date: all six are in `routes/api.php`.

![The API docs page](screenshots-v2/admin-api-docs.png)

### A member who tries the admin panel gets 403

1. Log in to the member app (http://localhost:5173) as `ben@demo.test`.
2. In the same browser window, open http://localhost:8000/admin.
3. You see "This page is for Shelfie admins." with a **Log out** button and no admin links.

A guest who opens the same address is sent to the admin login page.

![What a member sees](screenshots-v2/member-403.png)

@test backend/tests/Feature/Admin/AdminAccessTest.php :: shows the forbidden page when a member opens the admin panel

@test backend/tests/Feature/Admin/AdminAccessTest.php :: sends a guest to the admin login

## Reading a Blade view

A Blade file is HTML with a few extra commands. This is the Hide / Unhide button on the listings page.

@code backend/resources/views/admin/listings/index.blade.php :: <form method="POST" action="{{ route($listing->is_hidden :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 27 | `{{ }}` prints a PHP value into the page. `route()` turns a route name into its URL | The value is escaped, so a title containing HTML shows as text and cannot run as code |
| 28 | `@csrf` adds a hidden secret token to the form | Laravel rejects a form without it, so another website cannot submit this form using your login |
| 29 | `@method('PATCH')` adds a hidden field naming the real method | HTML forms can only send GET and POST |
| 31 | The button says Unhide or Hide depending on the listing. The `sr-only` text is read aloud by screen readers | One button handles both cases |

`@can` shows part of a page only to users who pass a Gate. The shared layout uses it for the top menu:

@code backend/resources/views/components/admin-layout.blade.php :: @can('admin') :: 2

Everything between `@can('admin')` and `@endcan` is the menu. That is why a member on the 403 page sees no admin links. This only hides the links. The real protection is the middleware on the routes.
