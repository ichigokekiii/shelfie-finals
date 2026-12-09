# Shelfie: guide for backend teammates

This file is everything you need, and it comes with the repository. Code comments that mention `handoff/API-CONTRACT.md` mean the "API contract" part at the end of this file.

**Deadline:** the team wants the project ready before Thursday 10 December 2026. Finish your lane on Wednesday 9 December if you can, and say early if you cannot.

## Who does what

| Who | Work |
|---|---|
| Project owner | Every React screen, the whole Blade admin, Supabase, and the Qwen service |
| Teammate A | Listings and photos API |
| Teammate B | Discovery, profile, saves, messages and purchases API |

The tables, models, factories, shared JSON resources and every route already exist. Each route in your lane points to a controller method that only says `abort(501)`. Your job is to fill in the logic, validation, permissions and tests. You do not need Supabase or Qwen keys.

## Set up

1. Install PHP 8.4 or newer (with `pdo_sqlite`, `pdo_pgsql`, `gd`), Composer, and Node 22.22.2 or newer.
2. Clone `https://github.com/ichigokekiii/shelfie-finals.git`.
3. Follow `README.md`, using the "No Supabase values yet?" path. Choose your own local admin password.
4. Raise PHP's upload limit, or photo uploads fail: `upload_max_filesize = 12M` and `post_max_size = 13M`.
5. Run `bash scripts/check.sh`. It must pass before you change anything. Tell the owner if it does not.

## How to work

- Work on your own branch from `main`: `lane-a-listings` or `lane-b-interaction`. Open a pull request into `main` after each finished part. Small pull requests are easier to merge.
- Edit only your own controllers, your own new Form Requests, policies and tests, and your own block in `backend/routes/api.php`.
- Do not edit `frontend/`, the admin pages, the shared resources or existing migrations. If you need a change there, ask the owner. For a database change, add a new migration and tell the team.
- Write the failing Pest feature test first, calling the real route. Then make it pass.
- When a route is built, delete its row from your lane's route test (`LaneARouteTest.php` or `LaneBRouteTest.php`), which expects a 501.
- After pulling `main`, run `php artisan migrate` in `backend/`. New migrations may have arrived.
- Run `bash scripts/check.sh` before every pull request.
- Never commit `.env`, keys or personal photos.

## Code rules

The whole team is new to Laravel, and everyone must be able to explain their code in the Q&A.

- Plain Laravel only: resource-style controllers, Form Requests for validation, Policies for permissions, Eloquent relationships, API Resources for JSON. No repositories, interfaces, action classes, custom traits, events or listeners.
- Use `with()` to avoid N+1 queries. List queries that return listings must load `category`, `images`, `seller` and the viewer's `saves`.
- Wrap multi-step writes in `DB::transaction()`.
- Take the seller, buyer and sender from the signed-in user. `buyer_id` and `sender_id` are fillable, so never pass raw request input to `create()`.
- Validate `price_centavos` as an integer with `min:0`. Postgres does not enforce "unsigned".
- Tests run on SQLite, so use `whereLike` for search and no Postgres-only SQL.
- If you use Claude Code subagents, run them on `model: "sonnet"` with `effort: "medium"`.

## Teammate A: listings and photos

Your files: `ListingController`, `MyListingController`, `UploadController`.

1. **Listing CRUD** (`show`, `store`, `update`, `destroy`, and `GET /me/listings`). Add `StoreListingRequest`, `UpdateListingRequest` and `ListingPolicy`. Photos go to the `supabase` disk, which is a local folder on your machine.
   - Done when: another member gets 403 on update and delete, a forged `user_id` is ignored, bad input returns 422 and saves nothing, and hidden, sold or deleted listings, and a blocked seller's listings, return 404 to everyone but the owner. `Listing::visible()` covers hidden, sold and blocked.
   - Deleting: soft delete a listing that has conversations or purchase requests. Otherwise delete it and its photo files.
   - The note above `GET /listings/{listing}` in `routes/api.php` explains `withTrashed()`.
2. **Upload, detect and publish.** Original photos go to the private `uploads` disk and are never public.
   - The owner writes the Qwen service. Code against this and fake it in tests: `app(QwenVision::class)->detect($localFilePath)` returns `[['label' => 'kettle', 'box' => ['x' => 0.12, 'y' => 0.30, 'width' => 0.20, 'height' => 0.25]]]`, with box numbers as fractions from 0 to 1. The service in `main` still returns raw corner numbers until the owner changes it. It takes a file path, so copy the stored photo to a temporary file first.
   - Publish crops each selected box with GD, saves the crop to the `supabase` disk and creates one listing per item, all in one transaction. Save the `Idempotency-Key` header in `uploads.publish_key`.
   - Done when: a repeated key creates no duplicates, another member gets 403, a Qwen failure returns 502 and the seller can still publish hand-drawn boxes.

## Teammate B: discovery and interaction

Your files: `CategoryController`, `ListingFeedController`, `PublicProfileController`, `ProfileController`, `SaveController`, `ConversationController`, `MessageController`, `PurchaseRequestController`.

Do them in this order. Factories create the data you need, so you do not wait for teammate A.

1. **Categories, feed and public profile.** `Listing::visible()` gives available, not hidden listings from sellers who are not blocked.
   - Done when: each filter and sort works in a test, sold and hidden listings never appear, and a public profile never shows an email or role.
2. **Profile update and saves.**
   - Done when: saving twice does not duplicate, and nobody can see another member's saves.
3. **Conversations and messages.** One conversation per listing and buyer.
   - Done when: a third member gets 403, and the seller cannot start a conversation on their own listing.
4. **Purchase requests.** Accepting runs in `DB::transaction()` with `lockForUpdate()` on the listing, marks it sold and declines the other pending requests.
   - Done when: accepting twice creates one sale, and a request on a sold item returns 409.

A user who has listings, conversations or requests cannot be hard deleted, because the database protects that history.

## API contract

### Rules for every route

- All paths start with `/api`. The browser calls them through the Vite proxy with the session cookie. Call `/sanctum/csrf-cookie` before the first write.
- A single object comes back as `{"data": {...}}`. A list comes back as `{"data": [...]}`. A paginated list also has Laravel's `links` and `meta`.
- Money is a whole number of centavos in `price_centavos`. Dates are ISO 8601 strings.
- The server takes the seller, buyer and sender from the signed-in user. It ignores any such ID sent by the browser.
- Errors:

| Status | Meaning | Body |
|---|---|---|
| 401 | Not signed in | `{"message": "Unauthenticated."}` |
| 403 | Signed in but not allowed | `{"message": "This action is unauthorized."}` |
| 404 | Missing or not visible to you | `{"message": "..."}` |
| 409 | The state changed, such as an item already sold | `{"message": "..."}` |
| 419 | Missing or old CSRF token | `{"message": "..."}` |
| 422 | Invalid input | `{"message": "...", "errors": {"field": ["..."]}}` |
| 429 | Too many requests | `{"message": "..."}` |

- A request that sends a file uses `multipart/form-data`. PHP does not read files from a real `PATCH` request, so send `POST` with a `_method=PATCH` field.
- Photos are JPEG or PNG, up to 10 MB. PHP's default upload limit is 2 MB, so set `upload_max_filesize` to 12M and `post_max_size` to 13M locally.
- On a public route, read the optional signed-in user with `$request->user('sanctum')`.
- In `backend/routes/api.php`, each lane adds its routes under its own `// Lane A` or `// Lane B` comment block.

### Shapes

**User** (only for the signed-in person)

```json
{"id": 1, "name": "Ana", "email": "ana@example.com", "role": "member", "location": null, "avatar_url": null}
```

**PublicUser** (never includes the email or role)

```json
{"id": 1, "name": "Ana", "location": "Manila", "avatar_url": null}
```

**Category**

```json
{"id": 3, "name": "Gadgets", "slug": "gadgets"}
```

The seeded categories are Clothes, Books, Gadgets, Home, School and Decor, taken from mockup 06.

**Listing**

```json
{
  "id": 10,
  "title": "Olympus Trip camera",
  "description": "Works, light wear.",
  "condition": "good",
  "price_centavos": 185000,
  "status": "available",
  "category": {"id": 3, "name": "Gadgets", "slug": "gadgets"},
  "images": [{"url": "https://...", "position": 0}],
  "seller": {"id": 1, "name": "Ana", "location": "Manila", "avatar_url": null},
  "is_owner": false,
  "is_saved": false,
  "created_at": "2026-12-09T09:00:00Z"
}
```

`condition` is `new`, `like_new`, `good` or `fair`. `status` is `available` or `sold`. PH2H writes the shared resources, including `is_saved` and `avatar_url`, so neither lane edits the other's files.

**Upload**

```json
{
  "id": 5,
  "status": "detected",
  "image_url": "/api/uploads/5/image",
  "candidates": [{"id": 20, "label": "kettle", "source": "qwen", "box": {"x": 0.12, "y": 0.30, "width": 0.20, "height": 0.25}}]
}
```

Box numbers are fractions of the photo from 0 to 1. `status` is `uploaded`, `detected`, `detection_failed` or `published`.

**Conversation**

```json
{"id": 7, "listing": {"id": 10, "title": "Olympus Trip camera", "price_centavos": 185000, "status": "available", "image_url": "https://..."}, "other_user": {"id": 2, "name": "Ben", "location": null, "avatar_url": null}, "last_message": {"body": "Still there?", "created_at": "2026-12-09T09:05:00Z"}}
```

**Message**

```json
{"id": 30, "body": "Still there?", "is_mine": true, "created_at": "2026-12-09T09:05:00Z"}
```

**PurchaseRequest**

```json
{"id": 4, "status": "pending", "listing": {"id": 10, "title": "Olympus Trip camera", "price_centavos": 185000, "status": "available", "image_url": "https://..."}, "buyer": {"id": 2, "name": "Ben", "location": null, "avatar_url": null}, "created_at": "2026-12-09T09:10:00Z"}
```

`status` is `pending`, `accepted`, `declined` or `cancelled`.

### Routes already built (PH2)

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| POST `/register` | Guest with SPA session | `name`, `email`, `password`, `password_confirmation` | 201 User | 419, 422 |
| POST `/login` | Guest with SPA session | `email`, `password` | 200 User | 419, 422 (also for a blocked account), 429 |
| POST `/logout` | Signed in | none | 204 | 401, 419 |
| GET `/user` | Signed in | none | 200 User | 401 |
| GET `/health` | Anyone | none | 200 | 503 |

The User resource does not return `avatar_url` yet. PH2H adds it.

### Lane A: listings and photos

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| GET `/listings/{listing}` | Anyone | none | 200 Listing | 404 when hidden, sold, deleted or its seller is blocked, except for its owner |
| POST `/listings` | Member | multipart `title`, `description`, `condition`, `price_centavos`, `category_id`, `photo` | 201 Listing | 401, 422 |
| PATCH `/listings/{listing}` | Owner | any of those fields, plus `status` | 200 Listing | 401, 403, 404, 422 |
| DELETE `/listings/{listing}` | Owner | none | 204 | 401, 403, 404 |
| GET `/me/listings` | Member | `page` | 200 paginated Listing, including sold | 401 |
| POST `/uploads` | Member | multipart `photo` | 201 Upload with no candidates | 401, 422 |
| GET `/uploads/{upload}` | Owner | none | 200 Upload | 401, 403, 404 |
| GET `/uploads/{upload}/image` | Owner | none | 200 image bytes | 401, 403, 404 |
| POST `/uploads/{upload}/detect` | Owner | none | 200 Upload. An empty `candidates` list means nothing was found. | 401, 403, 502 when Qwen fails or times out |
| POST `/uploads/{upload}/publish` | Owner | header `Idempotency-Key`, body below | 201 list of Listing. A repeated key returns the same listings with 200. | 401, 403, 409, 422 |

Publish body. Leave `candidate_id` out for a box drawn by hand, and the server saves it with source `manual`.

```json
{"items": [{"candidate_id": 20, "box": {"x": 0.12, "y": 0.30, "width": 0.20, "height": 0.25}, "title": "Kettle", "description": "Barely used.", "condition": "like_new", "price_centavos": 45000, "category_id": 4}]}
```

Item errors use dotted names, such as `items.0.price_centavos`.

Lane F owns `QwenVision` and returns boxes already converted to fractions, so the detect controller only saves them. Until then, lane A fakes the service in tests.

### Lane B: discovery, profile, saves, messages and purchases

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| GET `/categories` | Anyone | none | 200 list of Category | |
| GET `/listings` | Anyone | query `q`, `category` (slug), `condition`, `min_price`, `max_price` (centavos), `sort` (`newest` default, `cheapest`, `priciest`), `page` | 200 paginated Listing, 24 per page | 422 |
| GET `/users/{user}` | Anyone | `page` | 200 `{"data": PublicUser, "listings": [Listing]}` with available listings | 404 |
| POST `/me/profile` with `_method=PATCH` | Member | `name`, `location`, `avatar` | 200 User | 401, 422 |
| POST `/listings/{listing}/save` | Member | none | 204, also when already saved | 401, 404 |
| DELETE `/listings/{listing}/save` | Member | none | 204 | 401, 404 |
| GET `/me/saves` | Member | `page` | 200 paginated Listing, available and visible only | 401 |
| POST `/listings/{listing}/conversations` | Member, not the seller | `body` | 201 Conversation, or 200 with the existing one plus the new message | 401, 403, 404, 422 |
| GET `/conversations` | Member | none | 200 list of Conversation, newest message first | 401 |
| GET `/conversations/{conversation}` | Buyer or seller | none | 200 Conversation with `messages`, oldest first | 401, 403, 404 |
| POST `/conversations/{conversation}/messages` | Buyer or seller | `body`, up to 2000 characters | 201 Message | 401, 403, 422 |
| POST `/listings/{listing}/purchase-requests` | Member, not the seller | none | 201 PurchaseRequest | 401, 403, 404, 409 when sold or already pending |
| GET `/me/purchase-requests` | Member | none | 200 `{"data": {"incoming": [PurchaseRequest], "outgoing": [PurchaseRequest]}}` | 401 |
| PATCH `/purchase-requests/{purchaseRequest}` | Seller accepts or declines, buyer cancels | `status` | 200 PurchaseRequest | 401, 403, 409, 422 |

Accepting runs in a transaction with `lockForUpdate()` on the listing, as DATABASE describes. Listing deletion belongs to lane A: soft delete a listing with conversations or purchase requests, and hard delete it with its files otherwise.

### Blade admin

The admin pages are not part of this API. Lane F owns their web routes, controllers and views, and uses the models from lanes A and B.

## Tables

These tables already exist.

| Table | Phase | Columns and rules |
|---|---|---|
| users | PH2 | Name, unique email, hashed password, `role` (`member` or `admin`, default `member`, never mass assignable), nullable `location`, `avatar_path` and `blocked_at` (set only by the admin) |
| categories | PH4 | Name and unique slug. Seeded. Admin manages them in PH7. |
| listings | PH4 | `user_id`, `category_id`, title, description, `condition` (`new`, `like_new`, `good`, `fair`), `price_centavos` as an unsigned integer, `status` (`available` or `sold`), `is_hidden` boolean for admin moderation, soft deletes. Index category and status. |
| listing_images | PH4 | `listing_id`, storage `path` in `listing-photos`, `position` |
| uploads | PH5 | `user_id`, private `path` in `uploads`, `status` (`uploaded`, `detected`, `detection_failed`, `published`), `publish_key` unique and nullable for idempotency |
| detection_candidates | PH5 | `upload_id`, `label`, box as `x`, `y`, `width` and `height` fractions from 0 to 1, `source` (`qwen` or `manual`) |
| saves | PH7 | `user_id`, `listing_id`, unique pair. Replaces the proposal's favorites table. |
| conversations | PH7 | `listing_id`, `buyer_id`, unique pair. The seller comes from the listing. |
| messages | PH7 | `conversation_id`, `sender_id`, `body` |
| purchase_requests | PH7 | `listing_id`, `buyer_id`, `status` (`pending`, `accepted`, `declined`, `cancelled`). One pending request per buyer and listing. Replaces the proposal's orders table. |

## One photo, several listings

An upload belongs to its seller and stays private. Its candidates hold suggested and hand-drawn boxes. Publishing creates a separate listing, with its own cropped image, for each selected candidate. Deleting one listing never affects another listing's image. The original photo never appears in public paths or API fields.

## Rules that keep the data correct

- Store prices as whole centavos. ₱1,850 is stored as `185000`. Reject negative values.
- Accepting a purchase request locks the listing row with `lockForUpdate()` inside a transaction. It checks the listing is still available, marks it sold and declines the other pending requests. Two sales of one item are impossible.
- Listings with conversations or purchase requests are soft deleted so history survives. Other listings are deleted with their files.
- Hidden, sold and soft-deleted listings, and listings of a blocked seller, never appear in the feed or the public API.
- Foreign keys enforce relationships. Policies enforce who may read or change each row. Check both.
