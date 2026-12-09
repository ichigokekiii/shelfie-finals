# The roles

A **role** is the kind of user you are. It decides what the system lets you do.

Shelfie has three kinds of user, but the database only stores two roles: `member` and `admin`, in the `role` column of the `users` table. A guest has no account row to read, because a guest is anyone who has not signed in.

## The three kinds of user

| Who | What it means | Why it exists |
|---|---|---|
| Guest | A visitor who is not signed in | People can look at what is for sale before they decide to make an account |
| Member | A person with an account. Can sell and buy | The system needs to know who owns a listing, who sent a message and who asked to buy |
| Admin | The moderator. Uses a separate admin panel | Someone has to remove bad listings, block bad members and manage categories |

"Seller" and "buyer" are **the same member account**. There is no seller role to pick when you register. You are the seller on listings you posted and the buyer on listings other people posted. In the demo, Ana plays the seller and Ben and Cara play buyers, but all three are ordinary members.

> **Say this in the Q&A:** We have two roles in the database, member and admin. A guest is just someone who is not logged in. Buying and selling are things any member can do, so they are not separate roles.

## Who can do what

![Which role can do which action](handbook-v2/diagrams/roles-matrix.svg){.diagram}

| Action | Guest | Member | Admin |
|---|---|---|---|
| Browse, search and filter listings | Yes | Yes | Yes |
| Open an available listing or a seller's profile | Yes | Yes | Yes |
| Register a new member account | Yes | Already has one | Already has one |
| Sell: upload a photo and publish listings | No | Yes | Yes (1) |
| Edit, mark as sold or delete a listing in the member app | No | Own listings only | Own listings only (1) |
| Save a listing | No | Yes | Yes (1) |
| Message a seller or ask to buy | No | Yes, but not on your own listing | Same as member (1) |
| Accept or decline a purchase request | No | Only on your own listing | Same as member (1) |
| Cancel a purchase request | No | Only one you sent | Same as member (1) |
| Read a conversation | No | Only if you are its buyer or seller | Only if they are its buyer or seller (1) |
| Edit a profile | No | Own profile only | Own profile only (1) |
| Open the admin panel | No, sent to admin login | No, gets a 403 page | Yes |
| Add, rename or delete categories | No | No | Yes |
| Hide, unhide or delete any listing | No | No | Yes, in the admin panel |
| Block or unblock a member | No | No | Yes, but cannot block an admin |
| Read the API docs page | No | No | Yes |

(1) An admin account is also a user account, and the API does not look at the role for these actions. Nothing stops an admin from using the member app like a member. Being admin gives no extra power there: an admin cannot edit someone else's listing or read someone else's chat through the API.

A **403** is the web's "I know who you are, and you are not allowed" error. A **401** means "you are not signed in".

## How Laravel enforces this

The checks happen on the server. Hiding a button in React is only for convenience, since anyone can send a request without using your buttons.

| Question | Laravel tool | Where |
|---|---|---|
| Are you signed in? | `auth:sanctum` middleware (API), `auth` (admin panel) | `routes/api.php`, `routes/web.php` |
| Are you an admin? | `admin` middleware, which asks the `admin` Gate | `app/Http/Middleware/EnsureUserIsAdmin.php` |
| Is this thing yours? | Policies | `app/Policies/` |
| Are you blocked? | `EnsureUserIsNotBlocked` middleware, on every request | `bootstrap/app.php` |

**Middleware** is code that runs before your controller and can stop the request. A **Gate** is a named yes or no question about a user. A **Policy** is a class that groups those questions for one kind of data, such as listings.

@code backend/app/Policies/ListingPolicy.php :: public function update(User $user, Listing $listing): bool :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 49 | Receives the signed-in user and the listing they want to change | Laravel passes both in for you |
| 51 | Answers yes only if the listing's `user_id` is your `id` | So you cannot edit someone else's listing. A "no" becomes a 403 |

@test backend/tests/Feature/Api/ListingTest.php :: answers 403 when another member updates a listing

## Demo logins

These accounts are made by the demo setup script (see the first chapter for how to run it).

| Role | Email | Password | Where to log in |
|---|---|---|---|
| Admin | admin@demo.test | ShelfieAdmin2026! | http://localhost:8000/admin/login |
| Member (seller) | ana@demo.test | ShelfieDemo2026! | http://localhost:5173 |
| Member (buyer 1) | ben@demo.test | ShelfieDemo2026! | http://localhost:5173 |
| Member (buyer 2) | cara@demo.test | ShelfieDemo2026! | http://localhost:5173 |

The member app and the admin panel share one login cookie on your laptop. To stay signed in as admin and as a member at the same time, open the admin panel in a private (incognito) window.
