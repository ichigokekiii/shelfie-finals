# Buyer

## What this role does

A buyer is a signed-in member who is looking at someone else's item. You can save it, message the seller, and ask to buy it.

There is no separate buyer account. "Buyer" and "seller" are the same `member` account. You are the buyer on other people's items and the seller on your own.

## Why it is in the system

A marketplace needs someone on the other side of each listing. The buyer features let a person keep track of items, ask questions in private, and claim an item in a way that cannot sell it to two people.

Payment is not part of the app. A purchase request only records that you want the item and whether the seller said yes.

## How to log in

1. Open <http://localhost:5173/login>.
2. Use Buyer 1, `ben@demo.test`, or Buyer 2, `cara@demo.test`. The password for both is `ShelfieDemo2026!`.

To try two buyers at once, use a normal window for one and a private window for the other.

## Pages

| Page | URL | What you do there |
|---|---|---|
| Browse | `/browse` | Find items and bookmark them. |
| Listing | `/listings/{id}` | Save, message the seller, or ask to buy. |
| Saved | `/me/saved` | See your bookmarks. |
| Messages | `/messages` | See all your chats. |
| One chat | `/messages/{id}` | Read and reply. |
| Requests | `/me/requests` | See the requests you sent, and cancel a waiting one. |

![Search results](screenshots-v2/buyer-search.png)

![A listing seen by a buyer](screenshots-v2/buyer-listing.png)

## Features

Searching and filtering work the same as for a guest (see the chapter Guest).

### Save a listing, traced from click to database

This is the simplest full trip through the system. If you can explain this one, you can explain most of the others.

**What you do:** log in, open `/browse`, click the bookmark icon on a card. It fills in at once.

**What happens:**

| Step | Where | What happens |
|---|---|---|
| 1 | `Card.jsx` | The button reports the click. |
| 2 | `ListingGrid.jsx` | Guests are sent to login. Members continue. |
| 3 | `SaveButtonState.js` | The icon changes on screen first. |
| 4 | `api/saves.js` | A `POST` request is sent. |
| 5 | Vite proxy | The request is passed to Laravel. |
| 6 | `routes/api.php` | Laravel matches the URL. |
| 7 | Middleware | Is the session valid? Is the user blocked? |
| 8 | Route model binding | The ID in the URL becomes a `Listing` object. |
| 9 | `SaveController` | A row is written to the `saves` table. |
| 10 | Database | A unique index prevents duplicates. |
| 11 | React | The answer is `204`. The icon stays filled. |

#### Step 1: the button

A component is a piece of the screen written as a JavaScript function. `Card` is one listing tile.

@code frontend/src/components/Card.jsx :: <button :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 46 | Tells screen readers whether it is on or off. | Accessibility. |
| 47 | Names the button, for example "Save Denim jacket". | An icon has no text of its own. |
| 48 | On click, calls the function its parent gave it, with the listing ID. | `Card` only draws. The parent decides what saving means. |

#### Step 2: logged in or not

@code frontend/src/components/discovery/ListingGrid.jsx :: function handleToggle() :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 14-16 | A guest goes to `/login`, and the current page is remembered. | You return here after logging in. |
| 18 | A member flips the bookmark. | `toggle` comes from step 3. |

#### Step 3: change the screen first

This is called an optimistic update: React assumes the server will say yes and shows the result before the answer arrives.

@code frontend/src/components/discovery/SaveButtonState.js :: function toggle() :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 32 | Clears an old error message. | A fresh try. |
| 33 | Flips what you want: saved or not saved. | Remembers your latest click. |
| 34 | Redraws the icon now. | The app feels instant. |
| 35 | Starts sending, unless a request is already running. | Fast double clicks do not send overlapping requests. |

@code frontend/src/components/discovery/SaveButtonState.js :: while (wantedState.current !== serverState.current) :: 11

| Line | What it does | Why it is there |
|---|---|---|
| 17 | Repeats while the screen and the server disagree. | Covers a second click made during the first request. |
| 20 | Calls save or unsave. | `await` means "wait for the answer". |
| 21 | Records that the server now agrees. | Ends the loop. |
| 22-25 | If the request failed, puts the icon back and shows an error. | The screen must not claim something that did not happen. |

#### Step 4: the request

@code frontend/src/api/saves.js :: export async function saveListing :: 3

`api` is one shared axios client (axios is a library for sending requests):

@code frontend/src/lib/api.js :: const api = axios.create :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 5 | Every path starts with `/api`, so the request is `POST /api/listings/5/save`. | Matches Laravel's API routes. |
| 6 | Sends your cookies. | The session cookie tells Laravel who you are. |
| 7 | Sends the CSRF token in a header. | Laravel rejects a write without it. |

#### Step 5: the proxy

In development, React runs on port 5173 and Laravel on port 8000. The proxy forwards requests from the first to the second.

@code frontend/vite.config.js :: proxy: { :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 15 | Sends anything starting with `/api` to Laravel. | The browser thinks it is talking to one website. |
| 16 | Does the same for the CSRF cookie URL. | Needed for logging in. |

#### Step 6: the route

@code backend/routes/api.php :: Route::post('/listings/{listing}/save' :: 2

| Line | What it does | Why it is there |
|---|---|---|
| 58 | `POST` on this URL runs `SaveController`'s `store` method. | Save. |
| 59 | `DELETE` on the same URL runs `destroy`. | Unsave. REST uses the HTTP verb to say what to do. |

Both lines sit inside a `Route::middleware('auth:sanctum')` group that starts on line 53.

#### Step 7: the checks before your code

@code backend/bootstrap/app.php :: $middleware->statefulApi(); :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 21 | Lets Sanctum (Laravel's login library) use the session cookie for API requests. | No tokens to store in the browser. |
| 23 | Adds the "not blocked" check to every API request. | If you are blocked, it signs you out. |
| 26 | Runs that check before the login check. | A blocked user then counts as a guest and fails `auth:sanctum` with `401`. |

`auth:sanctum` answers `401` ("log in first") if there is no valid session.

#### Step 8: route model binding

The route says `{listing}`, and the controller method asks for `Listing $listing`. Laravel sees the matching name, loads listing number 5 from the database, and hands it to the method. If there is no such listing, the answer is `404` and your code never runs.

#### Step 9: the controller

A controller is the class that does the work for a request.

@code backend/app/Http/Controllers/Api/SaveController.php :: public function store(Request $request, Listing $listing) :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 40 | Answers `404` unless the listing is visible to the public. | You cannot save a sold or hidden item. |
| 45 | Creates the save for the signed-in user, or finds the one already there. | The user ID comes from the session, so you cannot save as someone else. |
| 47 | Answers `204`: success, with nothing to send back. | React only needs to know it worked. |

#### Step 10: the database

A migration is a file that describes a table.

@code backend/database/migrations/2026_12_09_000600_create_saves_table.php :: foreignId('user_id') :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 13 | Each save belongs to a user. | Deleting the user deletes their saves. |
| 14 | Each save points to a listing. | Same idea. |
| 15 | The pair (user, listing) may appear only once. | Even two requests at the same moment cannot make two rows. |

#### Step 11: back in React

The `await` on line 20 of `SaveButtonState.js` finishes, line 21 runs, and the loop ends. Nothing on screen changes, because you already saw the filled icon in step 3.

@test backend/tests/Feature/Api/ProfileAndSavesTest.php :: saves a listing once even when asked twice

@test frontend/src/components/discovery/SaveButton.test.jsx :: rolls the bookmark back when the call fails

> **Say this in the Q&A:** The click updates the screen first, then sends `POST /api/listings/{id}/save`. Laravel checks the login, finds the listing, and creates a row for the signed-in user. A unique index stops duplicates, and if anything fails React puts the icon back.

### Saved tab

1. Open your profile menu and go to the **Saved** tab, or visit `/me/saved`.
2. Click a card to open it. To remove a bookmark, click **Saved** on that listing's page.

![Saved tab](screenshots-v2/buyer-saved.png)

React loads this tab with `getSaves`, which calls `GET /api/me/saves`.

@code backend/app/Http/Controllers/Api/SaveController.php :: $listings = Listing::visible() :: 2

| Line | What it does | Why it is there |
|---|---|---|
| 20 | Starts with listings the public can see. | A saved item that sells drops off this list. |
| 21 | Keeps only those with a save by **you**. | Saves are private. |

@test backend/tests/Feature/Api/ProfileAndSavesTest.php :: does not show my saves to another member

### Message the seller

1. Open a listing and click **Message seller**.
2. Type a message and click **Send**. You land in the chat.
3. All your chats are under the chat icon at the top.

![Inbox](screenshots-v2/buyer-inbox.png)

![One chat](screenshots-v2/buyer-thread.png)

React sends the first message and then opens the chat:

@code frontend/src/components/discovery/ListingActions.jsx :: async function handleMessage :: 4

Laravel finds or creates the chat:

@code backend/app/Http/Controllers/Api/ConversationController.php :: $conversation = DB::transaction :: 10

| Line | What it does | Why it is there |
|---|---|---|
| 45 | A transaction: all the writes inside happen, or none do. | You never get an empty chat with no message. |
| 47 | Reuses your chat about this item if it exists. | One chat per buyer per listing. |
| 49-51 | Saves the message. The sender is set from the session. | Nobody can send as someone else. |

Before this, Laravel refuses a listing that is not visible (`404`) and a seller messaging their own item (`403`, "not allowed"). A message can be at most 2000 characters.

#### Why chats are private

@code backend/app/Policies/ConversationPolicy.php :: public function view :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 14 | Allows the buyer who started the chat. | One side. |
| 15 | Allows the seller who owns the listing. | The other side. Everyone else gets `403`. |

The controllers call `Gate::authorize(...)` to run this rule before showing a chat or adding a message. Changing the number in the URL does not help an outsider.

@test backend/tests/Feature/Api/ConversationsTest.php :: lets a third member neither read nor write a conversation

> **Say this in the Q&A:** A policy checks every read and every new message. Only the buyer of that chat and the owner of the listing pass.

#### How new messages appear

The app uses polling: the open chat asks the server again every 5 seconds. There are no WebSockets (a connection the server can push through).

@code frontend/src/pages/ThreadPage.jsx :: const timer = setInterval :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 54 | Runs the load every 5000 milliseconds. | New messages show up without a refresh. |
| 56 | Also loads when you come back to the tab. | No waiting. While the tab is hidden it does not ask. |
| 58-62 | Cleanup: stops the timer when you leave the page. | Otherwise it would keep asking forever. |

Only the open chat polls. The inbox list loads once when you open it.

@test frontend/src/pages/ThreadPage.test.jsx :: asks for the chat every 5 seconds

### Ask to buy

1. Open an available listing that is not yours.
2. Click **Ask to buy**. The button changes to **Request sent**.
3. Check it in the **Requests** tab of your profile (open the profile menu, choose **My listings**, then **Requests**). It says Waiting, Accepted, Declined or Cancelled.
4. While it is Waiting you can click **Cancel request**.

![Your requests](screenshots-v2/buyer-requests.png)

@code frontend/src/components/discovery/ListingActions.jsx :: async function handleAskToBuy :: 6

React sends `POST /api/listings/{id}/purchase-requests`. After checking that you may ask (you are not the seller), Laravel does this:

@code backend/app/Http/Controllers/Api/PurchaseRequestController.php :: $purchaseRequest = DB::transaction :: 11

| Line | What it does | Why it is there |
|---|---|---|
| 54 | Reads the listing and locks it until the transaction ends. | It cannot be sold while we are checking it. |
| 56 | Refuses a sold item with `409` ("this clashes with the current state"). | Too late to ask. |
| 58-62 | Refuses a second waiting request from you. | One at a time. A database index backs this up. |

@test backend/tests/Feature/Api/PurchaseRequestsTest.php :: answers 409 when the buyer already has a pending request

### Two buyers, one item

Ben and Cara both ask to buy the denim jacket. Ana, the seller, must not be able to sell it to both.

1. Ben and Cara each send a request. Both are Waiting.
2. Ana opens **Requests** and clicks **Accept** on Ben's.
3. The jacket becomes Sold. Ben's request is Accepted. Cara's becomes Declined.

The risk is two accept actions arriving at the same moment, for example from two open tabs. Both might read "still available" before either writes "sold". Laravel prevents this with a transaction and a lock. Think of a fitting room with one key: whoever holds the key goes in, and the next person waits until it is returned.

@code backend/app/Http/Controllers/Api/PurchaseRequestController.php :: DB::transaction(function () use ($purchaseRequest, $status) :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 90 | Starts the transaction. | All the changes below happen together or not at all. |
| 92 | `lockForUpdate()` takes the key to this listing. | A second accept has to wait here. |
| 95-96 | Reads the request again and refuses with `409` if it is no longer pending. | The second accept stops here, because the first one already accepted or declined its request. |

@code backend/app/Http/Controllers/Api/PurchaseRequestController.php :: if ($status === 'accepted') { :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 99-100 | Refuses with `409` if the item is deleted, hidden or already sold. | The item may have changed since the buyer asked, for example the seller marked it sold by hand. |
| 102-103 | Marks the listing sold. | It leaves the feed. |
| 106-109 | Declines all other waiting requests. | The other buyers get an answer. |

Who may press which button is decided by `PurchaseRequestPolicy`: only the seller accepts or declines, and only the buyer cancels.

What has been tested: the automated tests send the requests one after another. A real simultaneous race on PostgreSQL has not been tested. The local demo uses SQLite, where `lockForUpdate()` does nothing, so the lock only takes effect on PostgreSQL.

@test backend/tests/Feature/Api/PurchaseRequestsTest.php :: sells to one of two competing buyers and drops the listing from the feed

@test backend/tests/Feature/Api/PurchaseRequestsTest.php :: does not sell twice when the seller accepts twice

> **Say this in the Q&A:** Accepting runs inside a database transaction that locks the listing row. A second accept waits, then sees that its request has already been decided and gets error 409. The other pending requests are declined in the same transaction.
