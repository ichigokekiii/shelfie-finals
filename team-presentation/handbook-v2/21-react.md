# How we build the React pages

React is a JavaScript library for building screens out of small pieces called components. A component is a function that returns what should appear on the screen. It is written in JSX, which looks like HTML inside JavaScript. The browser loads one HTML page, and React swaps what is on it as you move around.

## Folder map

Everything is in `frontend/src/`.

| Folder or file | What is inside |
|---|---|
| `main.jsx` | The starting point. Puts the app on the page, inside the router and the login provider |
| `App.jsx` | The list of addresses and which page each one shows |
| `pages/` | One component per screen, such as `FeedPage.jsx` |
| `components/` | Reusable pieces: `Button`, `Card`, `Spinner`. Subfolders `discovery`, `selling`, `messages`, `profile` |
| `api/` | Functions that call the Laravel API, one file per topic |
| `auth/` | Who is signed in |
| `lib/` | Small helpers with no screen, such as the axios client and peso formatting |
| `index.css` | Tailwind and our colours |

Files ending in `.test.jsx` or `.test.js` are tests.

## Routing

Routing means choosing a page from the address. We use the React Router library.

| Address | Page component | Needs login |
|---|---|---|
| `/` | `HomePage` (landing page for guests, feed for members) | No |
| `/browse` | `FeedPage` | No |
| `/listings/:id` | `ListingPage` | No |
| `/users/:id` | `SellerPage` | No |
| `/login`, `/register` | `LoginPage`, `RegisterPage` | No |
| `/health` | `HealthPage` (checks the backend is reachable) | No |
| `/sell`, `/sell/details` | `SellPage`, `SellDetailsPage` | Yes |
| `/listings/new`, `/listings/:id/edit` | `ListingFormPage` | Yes |
| `/me/listings`, `/me/saved`, `/me/requests`, `/me/about` | `MyProfilePage` (one page, four tabs) | Yes |
| `/me/edit` | `EditProfilePage` | Yes |
| `/messages`, `/messages/:id` | `InboxPage`, `ThreadPage` | Yes |
| `/account`, `/saved` | Old addresses that redirect to the profile tabs | Yes |
| anything else | `NotFoundPage` | No |

`:id` is a blank to fill in. `/listings/7` shows listing number 7.

@code frontend/src/App.jsx :: {/* Every route inside this one :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 35 | A route with no address that wraps others in `ProtectedRoute` | One login check covers every page inside it |
| 36 and 37 | The two selling pages | Only members can sell |
| 39 | Edit page for one listing | `:id` says which one |

## Components and props

Props are the inputs of a component, like the arguments of a function. A parent passes them down. Here the grid makes one card for each listing.

@code frontend/src/components/discovery/ListingGrid.jsx :: {listings.map((listing) => ( :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 38 | `map` turns each listing into a piece of screen | 24 listings give 24 cards |
| 39 | `key={listing.id}` gives each item a stable name | React can tell the cards apart when the list changes |
| 40 | Passes the listing in as a prop | Each card shows its own item |

Shared components such as `Button` and `Card` work the same way, so every screen that uses `Button` gets a button that looks and behaves alike.

## useState: remembering values

State is a value a component remembers. When you change it with its setter function, React draws the component again. The message box has three.

@code frontend/src/components/messages/MessageComposer.jsx :: const [body, setBody] :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 8 | `body` is the typed text, `setBody` changes it. It starts empty | The box needs to remember your typing |
| 9 | The error message to show, if any | Empty means no error |
| 10 | True while the message is being sent | Disables the button so you cannot send twice |

> **Say this in the Q&A:** State is the component's memory. We never edit the screen by hand. We change the state, and React redraws the screen to match it.

## useEffect and cleanup

`useEffect` runs code after the screen is drawn. We use it to fetch data and start timers. The list in square brackets at the end says when to run it again. The function it returns is the cleanup, which React runs before the next run and when you leave the page.

@code frontend/src/pages/ListingPage.jsx :: useEffect(() => { :: 14

| Line | What it does | Why it is there |
|---|---|---|
| 37 | A flag that starts as false | Marks whether this run is out of date |
| 38 to 41 | Asks the API for the listing and saves it | Skips saving if out of date |
| 42 to 45 | Saves the error status instead if it fails | The page can show "not found" or an error |
| 46 to 48 | Cleanup: sets the flag to true | If you click to another item fast, the old answer is ignored |
| 49 | Run again when the id, the signed-in user or the retry counter changes | A new address needs new data |

## Controlled forms

In a controlled form, React state holds what is in each box. The box shows the state, and every keystroke updates the state.

@code frontend/src/pages/LoginPage.jsx :: function handleChange(event) :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 28 | Reads which box changed and its new text | One function serves all boxes |
| 29 | Copies the old fields and replaces that one (`[name]`) | State is replaced, never edited in place |
| 30 | Clears that field's error | The red message goes away once you start fixing it |

When you press the button, `handleSubmit` calls `event.preventDefault()` so the browser does not reload the page, then sends the state to the API.

## How server errors reach each field

Laravel has the final say on what is valid. When input breaks a rule, it answers with status **422** and a list of messages grouped by field name. Four steps bring each message to its box.

1. The page sends the form and the request fails.
2. `readServerErrors` turns Laravel's answer into one message per field.

@code frontend/src/lib/readServerErrors.js :: if (response?.status === 422) { :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 4 | Checks this is a validation failure | Other failures get a general message |
| 6 | Goes through each field Laravel complained about | The names match our input names |
| 7 | Keeps the first message | One message per box is enough |

3. The page saves that in state with `setFieldErrors(errors.fieldErrors)`.
4. The page passes `error={fieldErrors.email}` to `TextField`, which shows the message under the box.

A wrong password also arrives this way: Laravel sends it as a 422 on the `email` field.

The listing form renames `price_centavos` to its own `price_pesos` box. The publish page has several items at once, so `lib/readItemErrors.js` reads names such as `items.1.price_centavos` to find the right item.

> **Say this in the Q&A:** The rules live in Laravel. When one fails, Laravel returns 422 with the field names, and React shows each message under the matching input.

## Knowing who is signed in

Many components need to know the current user. `AuthProvider` wraps the whole app and shares `user`, `login`, `register` and `logout`. Any component gets them with `useAuth()`. React calls this sharing method "context".

Your login is a cookie that the browser keeps and sends by itself. React cannot read it, so on every fresh page load it asks Laravel "who am I?".

@code frontend/src/auth/AuthProvider.jsx :: const response = await api.get('/user' :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 22 | Calls `GET /api/user`, giving up after 10 seconds | Laravel reads the cookie and answers with your account |
| 24 | Saves the user | The app now shows you as signed in |
| 28 | If the call fails, treats you as a guest | No valid cookie means nobody is signed in |

Before logging in or registering, `AuthProvider` also fetches a CSRF cookie. It proves that later requests come from our site, so another website cannot act as you.

## Protected routes

@code frontend/src/components/ProtectedRoute.jsx :: if (isLoading) { :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 8 and 9 | Waits while the session is being checked | A signed-in member is not thrown to the login page by mistake |
| 12 and 13 | A guest is sent to `/login`, remembering where they wanted to go | After logging in they land on that page |
| 16 | `Outlet` shows the page that was asked for | The check passed |

This only decides which screen to show. The real protection is in Laravel, where `auth:sanctum` and policies refuse the request even if someone skips our React app.

> **Say this in the Q&A:** `ProtectedRoute` is for convenience, so guests see the login page. Security is enforced by Laravel on every API request.

## API modules

Pages do not build requests themselves. They call a named function from `api/`, and every one of those uses the same axios client.

| File | Covers |
|---|---|
| `api/listings.js` | Feed, one listing, my listings, create, edit, delete, mark sold |
| `api/uploads.js` | Room photo upload, item detection, publish |
| `api/conversations.js` | Inbox, one chat, send a message |
| `api/purchaseRequests.js` | Buy requests |
| `api/saves.js` | Bookmarks |
| `api/profile.js`, `api/categories.js` | Profiles and the category list |

@code frontend/src/api/conversations.js :: export async function sendMessage :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 15 | Sends the message text with a POST | `POST` means "create something new" |
| 16 | Returns just the saved message | The page does not need to know the shape of the response |

The shared client in `lib/api.js` adds `/api` to every address and sends your cookies. One surprise: editing a listing uses `POST` with a hidden field `_method=PATCH`, because PHP cannot read an uploaded file from a real `PATCH` request.

## When your session ends: the 401 handler

Status **401** means "I do not know who you are". If it happens while you think you are signed in, your session has expired. One interceptor (code that sees every response) handles this for the whole app.

@code frontend/src/lib/api.js :: const pathsThatMayReturn401 :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 19 | Four addresses that are ignored | A 401 there is normal and must not trigger the sign-out |
| 25 | Any other 401 | The session has ended |
| 26 | Calls the function `AuthProvider` registered | It sets `user` to nothing and raises `sessionExpired` |
| 29 | Passes the error on | The page that asked can still react |

Then the `SessionExpiredRedirect` component sends you to the login page, which says "Your session expired. Please sign in again."

When this chapter was written, three fixes here were in the working copy and not yet committed to Git:

| File | Fix |
|---|---|
| `lib/api.js` | `/logout` joined the ignored list, so logging out of an already ended session shows no warning |
| `auth/AuthProvider.jsx` | `clearSessionExpired` is created once, so the redirect's effect does not re-run on every redraw |
| `pages/LoginPage.jsx` | The page remembers the message and removes the flag from browser history, so a reload does not show it again |

## Polling: new messages in a chat

Polling means asking the server again and again. The chat screen asks every 5 seconds, so a reply appears without a reload. It is the only screen that does this.

@code frontend/src/pages/ThreadPage.jsx :: function loadWhenVisible() :: 14

| Line | What it does | Why it is there |
|---|---|---|
| 50 | Loads only if the tab is visible | No wasted requests in a background tab |
| 53 | Loads once right away | You do not wait 5 seconds for the first view |
| 54 | Repeats every `pollEveryMs`, which is 5000 milliseconds | This is the polling |
| 56 | Also loads when you come back to the tab | You see new messages at once |
| 58 to 62 | Cleanup: stops the timer and the listener | Without it, the app would keep asking after you leave |

> **Say this in the Q&A:** We poll every 5 seconds instead of using WebSockets because it is much simpler and good enough for a small chat. The timer is stopped when you leave the page.

@test frontend/src/pages/ThreadPage.test.jsx :: stops asking after the page is left

## Loading, empty and error states

A screen that fetches data has to handle more than success. Three shared components cover the rest.

| State | Component | What you see on the feed |
|---|---|---|
| Loading | `Spinner` | "Loading listings" |
| Failed | `ErrorMessage` | "Could not load the listings." and a Retry button |
| Empty | `EmptyState` | "Nothing on this shelf yet", or "No matches for these filters" |
| Success | `ListingGrid` | The cards |

@code frontend/src/pages/FeedPage.jsx :: const hasLoadFailed :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 163 | Failed if the current filters are the ones that failed | Changing filters clears the old error |
| 165 | Loading if nothing has arrived yet for these filters | Shows the spinner |
| 167 | There is more if we are not on the last page | Shows "Load more" |

If a component crashes while drawing, `ErrorBoundary` shows "Something went wrong" instead of a blank page.

The bookmark button works differently: it changes at once and undoes itself if the server says no. The Buyer chapter explains it.

## Styling with Tailwind

Tailwind gives you small class names that each do one thing, and you write them directly in the JSX. We add our own colour names in `index.css`.

@code frontend/src/index.css :: @theme { :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 4 | Defines `brand`, our green | You can write `bg-brand` or `text-brand` |
| 5 | Defines `paper`, the background colour | One place to change it |

@code frontend/src/components/discovery/ListingGrid.jsx :: <ul className= :: 1

| Line | What it does | Why it is there |
|---|---|---|
| 37 | `columns-2` shows two columns, `gap-4` adds space. `sm:gap-6` adds more from 640 pixels wide. `columns` holds `md:` and `lg:` rules for more columns | The same page fits a phone and a laptop |

A prefix such as `md:` means "only on screens at least this wide". Classes without a prefix apply to phones and up.
