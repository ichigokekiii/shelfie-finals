# Seller

## What this role does

A seller is a signed-in member who puts items up for sale: many at once from one photo, or one at a time. A seller can also edit, mark sold or delete listings, answer purchase requests and edit their profile.

There is no separate "seller" account. The database has two roles, `member` and `admin`. A seller and a buyer are the same member account.

## Why it is in the system

Without sellers there is nothing to buy. Shelfie's main idea is quick listing: you take one photo of a shelf, an AI suggests where each item is, and you publish them all together.

## How to log in

Open <http://localhost:5173/login> and use `ana@demo.test` with the password `ShelfieDemo2026!`. Ana owns all the sample listings. From then on your browser holds a session cookie, which tells Laravel who you are on every request.

## Pages

| Page | URL | What you do there |
|---|---|---|
| Sell an item | `/sell` | Choose one photo and pick the items in it |
| New listing, step 2 | `/sell/details` | Type the details, adjust each crop, publish |
| Add an item | `/listings/new` | List one item with its own photo |
| Edit listing | `/listings/:id/edit` | Change, mark sold or delete |
| My listings | `/me/listings` | See everything you listed |
| Requests | `/me/requests` | Accept or decline buyers |
| Edit profile | `/me/edit` | Change name, location and photo |

`:id` stands for a number. All these pages need you to be signed in.

## Features

### Sell from one photo: what you do

1. Open `/sell`, press **Choose a photo** and pick a JPEG or PNG up to 10 MB.
2. Wait while Shelfie outlines the items. Tap an outline to drop or pick it, then press **Next**.
3. For each item, type a title, description, category, condition and price. Drag the box if the crop is wrong.
4. Press **Publish all**.

![Step 1: choose a photo](screenshots-v2/sell-start.png){width=48%} ![Step 1: pick the items](screenshots-v2/sell-select.png){width=48%}

![Step 2: details and crop preview](screenshots-v2/sell-details.png){width=48%} ![Published](screenshots-v2/sell-published.png){width=48%}

> **Say this in the Q&A:** The seller uploads one room photo. Laravel sends it to an AI model that returns a box around each item. The seller types the details, and Laravel crops the photo and creates one listing per item.

## The one-photo flow, step by step

This is the most important trace in the handbook. It follows one photo from your click to the database and back.

![The one-photo sell flow](handbook-v2/diagrams/sell-flow.svg){.diagram}

The browser makes three main requests. A **request** is a message from the browser to the server, and the **response** is the answer.

| Request | What it does | Success code |
|---|---|---|
| `POST /api/uploads` | Saves the room photo | 201 (created) |
| `POST /api/uploads/{upload}/detect` | Asks the AI where the items are | 200 (OK) |
| `POST /api/uploads/{upload}/publish` | Crops the photo and creates the listings | 201 |

### Hop 1: React takes the file

React is the JavaScript library that draws the pages. The page for step 1 is `SellPage`. When you pick a file it calls `handleChoose`, which first refuses files that are too big or the wrong type, then does this:

@code frontend/src/pages/SellPage.jsx :: uploaded = await uploadPhoto(file) :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 127 | Sends the photo and waits for the answer | `await` pauses here until the server replies |
| 130-132 | If it fails, shows the server's message | You see why the photo was refused and can try again |

If it works, the next thing the page does is start detection (Hop 8).

### Hop 2: the API module and axios

Pages do not talk to the server directly. They call small functions in `frontend/src/api/`. These use **axios**, a library that sends requests.

@code frontend/src/api/uploads.js :: export async function uploadPhoto(file) :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 7-8 | Puts the file in a `FormData` box under the name `photo` | Files cannot travel as plain JSON text |
| 10 | Sends it to `/uploads` | `multipart` tells the server the body contains a file |
| 11 | Returns just the upload object | The server wraps its answer in `data` |

The `api` object is shared by every request:

@code frontend/src/lib/api.js :: const api = axios.create({ :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 5 | Puts `/api` in front of every address | `/uploads` becomes `/api/uploads` |
| 6 | Sends cookies with the request | The session cookie says who you are |
| 7 | Copies the security token from a cookie into a header | Protects against CSRF, where another website tries to send requests as you |

### Hop 3: the Vite proxy

On your laptop two servers run: Vite (the React app, port 5173) and Laravel (port 8000). The browser only talks to Vite. A **proxy** passes some requests along.

@code frontend/vite.config.js :: proxy: { :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 15 | Forwards anything starting with `/api` to Laravel | The browser thinks it is all one website |
| 16 | Does the same for `/sanctum` | That is where the security cookie comes from |

### Hop 4: the route

Laravel is the PHP framework on the server. A **route** says "when this address is requested, run this method". A **controller** is the class that holds those methods.

@code backend/routes/api.php :: Route::post('/uploads', [UploadController::class, 'store']) :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 41 | `POST /api/uploads` runs `store`, at most 20 times a minute | Stops someone flooding the server with files |
| 42-43 | Read an upload and its photo | Used to show the photo and to resume |
| 44 | `detect`, at most 10 times a minute | Each real AI call uses a limited service |
| 45 | `publish` creates the listings | The last step |

`{upload}` is a placeholder for the upload's id. Laravel finds that row in the database and hands it to the method. This is called route model binding.

### Hop 5: middleware

**Middleware** is code that runs before the controller, like a guard at a door.

@code backend/bootstrap/app.php :: Let Sanctum use the session cookie :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 21 | Lets Sanctum (Laravel's login library) read the session cookie on API requests | React logs in with a cookie, not an API token |
| 22-23 | Signs out blocked users on web and API requests | An admin block takes effect at the next request |

All the upload routes are also inside an `auth:sanctum` group. A guest gets **401** (not signed in). Too many requests gets **429**.

### Hop 6: the Form Request checks the photo

**Validation** means checking input before using it. A **Form Request** is a class that holds those rules. If one fails, Laravel answers **422** with the messages and the controller never runs.

@code backend/app/Http/Requests/StoreUploadRequest.php :: public function rules(): array :: 8

| Line | What it does | Why it is there |
|---|---|---|
| 15 | The photo is required, must be a real JPEG or PNG, at most 10 MB and 8000 by 8000 pixels | The browser check can be skipped, so the server checks again |

### Hop 7: the controller saves the file

@code backend/app/Http/Controllers/Api/UploadController.php :: public function store(StoreUploadRequest $request) :: 12

| Line | What it does | Why it is there |
|---|---|---|
| 29 | Saves the file in a `rooms` folder on the `uploads` disk | A "disk" is Laravel's name for a place to keep files |
| 32 | Creates a database row owned by you | The owner comes from your login, never from the browser |
| 34-36 | Sends the upload back as JSON with status 201 | JSON is the text format React reads |

The `uploads` disk is private because your room photo may show things you did not mean to share. Only the owner can fetch it, through the `image` route. Where the files go depends on one setting in `.env` (Laravel's local settings file): `SHELFIE_STORAGE=local` uses folders on your laptop, and otherwise the disks are Supabase Storage in the cloud.

### Hop 8: asking for detection

React now calls `POST /api/uploads/{upload}/detect`. The controller checks permission first, then hands the photo to a **service** (a plain class that does one job, here talking to the AI).

@code backend/app/Http/Controllers/Api/UploadController.php :: try { :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 68 | Copies the photo into a temporary file | The photo may be in the cloud, and the service reads a local file |
| 69 | Asks `QwenVision` for the items | All the AI code is in one class |
| 73 | Marks the upload as `detection_failed` | So the app knows what happened |
| 75 | Answers **502** (a service we depend on failed) | React then offers hand-drawn boxes |
| 78 | Deletes the temporary file | `finally` runs whether it worked or not |

Just above this, `Gate::...authorize('update', $upload)` asks `UploadPolicy` whether this upload is yours. A **policy** is a class that answers "may this user do this?". Another member gets **403** (forbidden).

### Hop 9: the QwenVision service

@code backend/app/Services/QwenVision.php :: public function detect(string $imagePath): array :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 30-31 | If the setting says `fake`, returns ready-made items | You can demo with no key and no internet |

The fake detector always returns four items (jacket, textbook, kettle, plant) from `backend/resources/demo/canned-items.json`, whatever photo you upload. So the outlines may not sit on anything in your photo.

Otherwise the service sends the photo and a written instruction to the AI:

@code backend/app/Services/QwenVision.php :: $response = Http::withToken :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 199 | Attaches the secret API key | The key stays on the server, so the browser never sees it |
| 200-201 | Gives up after 10 seconds to connect, or 60 seconds in total | A slow AI must not hang the app forever |
| 202 | Sends to the address set in `.env` | You can change AI provider without changing code |

> **Say this in the Q&A:** The class is called `QwenVision` because we planned to use the Qwen model. We had no free quota for it, so we point the same code at Meta Muse Ember (`meta/muse-ember-1.1:free`) through OpenRouter, using only `.env` settings.

Some honest details, in case you are asked:

- `.env.example` still shows the Qwen settings.
- Suggestions are saved with the source `qwen` even when Muse Ember or the fake detector made them.
- The real model was tried on one real photo and found all 9 items in 3 of 3 runs (`handoff/assets/evidence/ph1/v10/`). That is a small test. A free model can be slow or return nothing.

You can run detection from the terminal with our own command: `php artisan shelfie:detect {path}`, where `{path}` is a photo file. Adding `--raw` always calls the real model.

### Hop 10: box fractions

Each AI model writes box positions in its own units. The service converts them into **fractions of the photo**, from 0 to 1. For example `x: 0.4` means "40% of the way from the left".

@code backend/app/Services/QwenVision.php :: // Keep every corner inside the photo :: 12

| Line | What it does | Why it is there |
|---|---|---|
| 89-92 | Divides each corner by the photo size (or by 1000) and keeps it between 0 and 1 | A wrong answer cannot point outside the photo |
| 94-99 | Turns two corners into `x`, `y`, `width`, `height` | This is the shape the screens use |

Fractions work at any size. The same box fits the photo on a phone, on a monitor, and on the full-size file on the server.

### Hop 11: the boxes come back

The controller saves each item in the `detection_candidates` table (a **candidate** is a suggested item) inside a `DB::transaction`, which means "save all of this or none of it". Then `UploadResource` turns the upload into JSON. React stores it:

@code frontend/src/pages/SellPage.jsx :: const result = await detectItems(found.id) :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 97 | Calls the detect route | Waits for the boxes |
| 98-100 | Ignores the answer if you already moved on | For example, you chose to draw by hand |
| 101 | Saves the result in **state** | State is data React remembers; changing it redraws the page |
| 102 | Shows "nothing found" or the selector | The screen matches what came back |

### Hop 12: the crop preview

You tick items and press Next. `SellDetailsPage` shows one item at a time, with a box you can drag and a small preview of the final picture.

@code frontend/src/components/selling/ItemCrop.jsx :: The photo is drawn larger than the frame :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 114 | Shows the same room photo again | No new file is made |
| 117 | Enlarges and slides it so only the box shows | It is a visual trick with CSS (the styling language) |

The browser never cuts the image. It only remembers four numbers per item, and the server does the cutting.

### Hop 13: Publish all, with an Idempotency-Key

Imagine you press Publish, the Wi-Fi drops, and you press it again. Without protection you could get every listing twice. So the page makes a random ticket number, the **Idempotency-Key**, and sends the same one on a retry.

@code frontend/src/pages/SellDetailsPage.jsx :: keyRef.current ??= crypto.randomUUID() :: 8

| Line | What it does | Why it is there |
|---|---|---|
| 218 | Makes a key only if there is none yet | A retry reuses the old key |
| 219-221 | Builds one entry per item: box and details | Prices are turned from pesos into whole centavos, so no decimals get rounded wrongly |

The key is thrown away when you edit something or the server rejects your input, because that is a new attempt. `publishItems` sends it in a header, which is a labelled note attached to the request.

### Hop 14: Laravel checks every item

`PublishUploadRequest` first checks that the upload is yours (403 if not) and copies the `Idempotency-Key` header into the input. Then its rules check every item. `*` means "each item in the list":

@code backend/app/Http/Requests/PublishUploadRequest.php :: 'items.*.box.x' => :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 39-42 | Box numbers must be between 0 and 1 | They are fractions |
| 43-45 | Title, description and condition are required | `in:` allows only the four listed conditions |
| 46 | Price is a whole number of centavos, 0 or more | No negative prices |
| 47 | The category must exist in the database | `exists:` looks it up |

Errors come back with names like `items.1.price_centavos`, so React can mark the second item "Needs fixing" and show the message beside its price field.

![Validation errors beside the fields](screenshots-v2/sell-validation.png){width=55%}

### Hop 15: PHP GD crops the photo

First, the controller looks at the key. If this upload was already published with the same key, it returns the same listings with status 200 and creates nothing:

@code backend/app/Http/Controllers/Api/UploadController.php :: if ($upload->publish_key === $key) { :: 7

| Line | What it does | Why it is there |
|---|---|---|
| 113-114 | Same key: send the earlier result again | A retry is harmless |
| 117-118 | Different key on a published photo: **409** (conflict) | One photo is published once |

Then it opens the photo with **GD**, PHP's built-in image library, turns sideways phone photos upright, and turns each fraction box into pixels. For each item it does this:

@code backend/app/Http/Controllers/Api/UploadController.php :: $canvas = imagecreatetruecolor :: 13

| Line | What it does | Why it is there |
|---|---|---|
| 250 | Makes a blank picture the size of the box | This will be the crop |
| 256 | Paints it white | See-through parts of a PNG would otherwise turn black |
| 257 | Copies the box area from the room photo | This is the actual cut |
| 259-262 | Saves it as a JPEG at quality 85 | A small file that still looks good |

Each crop goes to the public `supabase` disk, because buyers must be able to see it.

### Hop 16: one database transaction

@code backend/app/Http/Controllers/Api/UploadController.php :: $listing = $request->user()->listings()->make([ :: 14

| Line | What it does | Why it is there |
|---|---|---|
| 187-193 | Prepares a listing that belongs to you | The browser cannot choose the seller |
| 194-195 | Links it to the upload and saves it | So a retry can find these listings again |
| 197 | Attaches the cropped photo | Each listing gets its own picture |
| 200 | Remembers the key and marks the upload `published` | This is what blocks a second publish |

All of this is inside `DB::transaction()`. If item 3 fails, items 1 and 2 are undone too, and the controller deletes the crop files it had saved. The transaction also **locks** the upload row (`lockForUpdate`), so a second request has to wait its turn.

> **Say this in the Q&A:** Publishing is protected twice. The Idempotency-Key makes a retried request return the same listings, and the database transaction means you get all the listings or none of them.

@test backend/tests/Feature/Api/UploadPublishTest.php :: returns the same listings with 200 for a repeated key and creates nothing

### Hop 17: ListingResource builds the JSON

An **API Resource** decides exactly which fields leave the server.

@code backend/app/Http/Resources/ListingResource.php :: 'id' => $this->id, :: 11

| Line | What it does | Why it is there |
|---|---|---|
| 22-27 | Copies the listing's own fields | Only what is listed here is sent |
| 28 | Adds the category | Formatted by its own resource |
| 29-32 | Turns each stored file path into a web address | The browser needs a URL to show the picture |

The controller loads the category, images and seller together using `with()`. Without that, every listing would run extra database queries (the "N+1 problem").

### Hop 18: back to React

@code frontend/src/pages/SellDetailsPage.jsx :: const listings = await publishItems :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 224 | Receives the new listings as JavaScript objects | axios reads the JSON for you |
| 225 | Puts them in state | React redraws the page as "Published", with a link to each |
| 226 | Catches any error | The page shows a message and keeps what you typed |

## Draw boxes by hand when the AI fails

You get this option when detection fails, finds nothing, or takes more than 15 seconds. Press **Draw boxes by hand** (or **Add a box by hand**), drag around the item, then publish as usual. To try it, start the demo with `bash team-presentation/setup-demo.sh --no-ai`.

![Detection unavailable](screenshots-v2/sell-failed.png){width=55%}

@code frontend/src/components/selling/useSelection.js :: const id = `hand- :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 39 | Names the box `hand-1`, `hand-2` and so on | Found items have number ids, so React can tell them apart |
| 41-42 | Adds the box and ticks it | You drew it on purpose |

There is no special route. The box goes to the publish route without a `candidate_id`:

@code backend/app/Http/Controllers/Api/UploadController.php :: if (empty($item['candidate_id'])) { :: 10

| Line | What it does | Why it is there |
|---|---|---|
| 175 | No `candidate_id` means a person drew this box | That is the only difference |
| 182 | Saves it with the source `manual` | You can see later which boxes were drawn |

> **Say this in the Q&A:** The AI is only a helper. If detection fails, the seller draws the boxes and publishes through the same route.

@test backend/tests/Feature/Api/UploadPublishTest.php :: saves a hand-drawn box as a manual candidate, even after detection failed

## Add one item by hand

Open `/listings/new`, choose a photo, fill in the form and press **Publish**.

![Add one item](screenshots-v2/listing-new.png){width=48%} ![Edit a listing](screenshots-v2/listing-edit.png){width=48%}

@code frontend/src/components/selling/ListingForm.jsx :: const saved = listing ? await updateListing :: 1

| Line | What it does | Why it is there |
|---|---|---|
| 156 | Updates an existing listing, or creates a new one | One form serves both pages |

@code backend/app/Http/Controllers/Api/ListingController.php :: $listing = DB::transaction :: 6

| Line | What it does | Why it is there |
|---|---|---|
| 34 | Starts a transaction | A listing is never saved without its photo |
| 35 | Creates the listing through your account | A `user_id` sent by the browser is ignored |
| 36 | Attaches the uploaded photo as it is | No cropping here |

## Edit a listing

In **My listings**, press **Edit**, change what you want and press **Save changes**.

@code frontend/src/api/listings.js :: if (isEdit) { :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 8-9 | Sends a POST that says `_method=PATCH` | `PATCH` means "change part of this". PHP cannot read a file from a real PATCH, and Laravel understands this stand-in |

@code backend/app/Http/Requests/UpdateListingRequest.php :: public function authorize(): bool :: 4

| Line | What it does | Why it is there |
|---|---|---|
| 14 | Asks `ListingPolicy` whether you own the listing | Changing the number in the URL does not let you edit someone else's item |

> **Say this in the Q&A:** Hiding the Edit button is not security. The server checks ownership on every update and delete, and answers 403 if the listing is not yours.

## Mark an item as sold

Press **Mark sold** in My listings, or **Mark as sold** on the edit page. The listing leaves the public feed, and you can still see it.

@code frontend/src/api/listings.js :: formData.append('status', 'sold') :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 48 | Sends only the new status | The update rules use `sometimes` ("check a field only if it was sent"), so one field is enough |
| 50 | Uses the same Laravel route as editing | No extra route is needed |

## Delete a listing

On the edit page, press **Delete listing**, then **Yes, delete it**. React calls `deleteListing`, which sends a `DELETE` request.

The confirm box says "This removes it for good." For buyers browsing the site that is true. In the database, Laravel sometimes keeps the row, as the code below shows.

@code backend/app/Http/Controllers/Api/ListingController.php :: if ($listing->conversations()->exists() :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 76 | Has anyone messaged about it or asked to buy it? | That history belongs to the buyer too |
| 78 | Yes: **soft delete**. The row stays, marked with a deletion time | Old messages and requests still have something to point to |
| 82-83 | No: removes the row and its photo files for good | Nothing needs them |

> **Say this in the Q&A:** A listing with messages or purchase requests is soft deleted, so the history survives. A listing nobody touched is removed completely.

@test backend/tests/Feature/Api/ListingTest.php :: soft deletes a listing with history and keeps its photo

## My listings

`/me/listings` shows your items, newest first, including sold ones and ones an admin hid.

![My listings](screenshots-v2/my-listings.png){width=48%} ![Requests for the seller](screenshots-v2/seller-requests.png){width=48%}

React calls `getMyListings()`, which sends `GET /api/me/listings`.

@code backend/app/Http/Controllers/Api/MyListingController.php :: $listings = $user->listings() :: 9

| Line | What it does | Why it is there |
|---|---|---|
| 18 | Starts from your own listings | You never get someone else's |
| 19-24 | Loads related data in advance | Avoids the N+1 problem |
| 25-26 | Newest first, 24 per page | **Load more** fetches the next page |

## Answer purchase requests

Open `/me/requests`. Under **For your items**, press **Accept** or **Decline**.

@code frontend/src/components/profile/PurchaseRequests.jsx :: const updated = await updatePurchaseRequest :: 1

| Line | What it does | Why it is there |
|---|---|---|
| 25 | Sends `accepted` or `declined` | The row then shows the server's answer |

@code backend/routes/api.php :: Route::patch('/purchase-requests/ :: 1

| Line | What it does | Why it is there |
|---|---|---|
| 68 | Sends the answer to `PurchaseRequestController` | One route handles accept, decline and cancel |

Accepting also marks the listing sold and declines the other waiting requests. The chapter **Buyer** explains that transaction.

## Edit your profile

Press **Edit profile**, change your name, location or photo, then press **Save changes**.

![Edit profile](screenshots-v2/edit-profile.png){width=48%}

@code frontend/src/components/profile/EditProfileForm.jsx :: const savedUser = await updateProfile :: 3

| Line | What it does | Why it is there |
|---|---|---|
| 65 | Sends the form to `/api/me/profile` | Uses the same `_method=PATCH` trick |
| 67 | Updates the signed-in user across the app | Your new name shows at once |

@code backend/app/Http/Controllers/Api/ProfileController.php :: if ($request->hasFile('avatar')) { :: 5

| Line | What it does | Why it is there |
|---|---|---|
| 30 | Only runs when you chose a new photo | The photo is optional |
| 31 | Remembers the old file | It is deleted after your account is saved |
| 33 | Saves the new file | The database stores only its path |

You cannot change your email or role here: the controller only sets name, location and photo.
