```{=html}
<style>
html { font-size: 9.8pt; }
body { line-height: 1.38; }
h2 { margin: 4mm 0 1.5mm; }
h3 { margin: 2.5mm 0 1mm; font-size: 10pt; }
p { margin: 1.6mm 0; }
ul, ol { margin: 1.6mm 0; }
table { margin: 2mm 0 3mm; }
td { padding: 1mm 2mm; }
.codefile { display: none; }
pre, div.sourceCode { margin: 0 0 1.5mm; }
pre { padding: 1.5mm 2.5mm; }
blockquote { margin: 2mm 0; padding: 1mm 3mm; }
</style>
```

# Start here

## What testing means

A test is a check with an expected answer. You do something, then you compare what happened with what should have happened. An automated test is a small program that does this for you in a few seconds.

| Kind of test | What it checks | Shelfie example |
|---|---|---|
| Unit test | One small piece of code, alone | The function that turns the AI's box, measured in pixels, into fractions of the photo |
| Integration test | Several pieces working together | A request to the publish address crops the photo and saves one listing per item in a test database |
| System test | The whole running app, used like a real person | You upload a photo in the browser and publish two listings |
| Acceptance test | Whether the app does what the team promised | Our promise "one item is never sold twice", checked on the finished app |

The numbered steps in this document are system tests. The "Automated" part of each case lists unit and integration tests. The team's full list of promises is in `handoff/ACCEPTANCE.md`.

## Why we write the test first

Our project rules ask for test-driven development, which means the test comes before the code. It goes in three steps.

1. Red. Write a test for something the app cannot do yet, and run it. It fails. For example, "the seller accepts twice, and the item is sold only once".
2. Green. Write just enough code to make that test pass.
3. Refactor. Tidy the code without changing what it does, and run the test again to see that it still passes.

Watching the test fail first shows that it can catch the problem. A test that has only ever passed might be checking nothing.

> **Say this in the Q&A:** We write a failing test first, then the code that makes it pass, then we clean up. The tests stay in the project, so if a later change breaks a rule, a test turns red.

## Set up the demo

The first time on a laptop you need PHP 8.4 or newer, Composer and Node 22.22.2 or newer. Run these once, starting in the project folder.

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
npm install
npm run build
cd ../frontend
npm install
```

For these test cases, open a terminal in the project folder and run:

```bash
bash team-presentation/setup-demo.sh --fake
```

It makes fresh practice data in a throwaway database on your laptop and starts the Laravel server. Leave that terminal open. In a second terminal run:

```bash
cd frontend
npm run dev
```

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.test | ShelfieAdmin2026! |
| Seller (Ana Reyes) | ana@demo.test | ShelfieDemo2026! |
| Buyer 1 (Ben Santos) | ben@demo.test | ShelfieDemo2026! |
| Buyer 2 (Cara Lim) | cara@demo.test | ShelfieDemo2026! |

- Member app: `http://localhost:5173`
- Admin panel: `http://localhost:8000/admin/login`

"Seller" and "buyer" are the same kind of account, called a member. The names only say what the person is doing in the test.

When a case needs two people at once, use a normal window for one and a private (incognito) window for the other. Two normal tabs share one login, and so do the member app and the admin panel. To sign out of the member app, click your name at the top right, then **Sign out**.

If you see "Too many attempts", wait one minute. Shelfie allows five login tries per email per minute. To start over with clean data, press Ctrl+C in the first terminal and run the script again.

These cases use `--fake` so every photo gets the same four answers (jacket, textbook, kettle, plant). Use `team-presentation/demo-shelf.png` to make the boxes land on the objects. The normal demo command uses live OpenRouter detection with the team's provider settings.

## How to run the automated tests

To run one test, copy the two lines printed under it in any case below. For example:

```bash
cd backend
php artisan test --filter="signs out the signed-in user"
```

Laravel tests (folder `backend`) use a tool called Pest. React tests (folder `frontend`) use Vitest. To run all of them, plus both builds, go to the project folder and run:

```bash
bash scripts/check.sh
```

Green or "passed" is good. The tests use their own temporary database, so they do not change your demo data.

## All fifteen cases

P0 means the demo fails without it. P1 means important. P2 means good to have. Run them in order, because a few use what an earlier one made.

| Case | What you check | Priority | Login |
|---|---|---|---|
| TC01 | One photo becomes several listings | P0 | Ana |
| TC02 | AI unavailable, boxes drawn by hand | P0 | Ana |
| TC03 | Create and read a listing (REST) | P0 | Ana |
| TC04 | Edit and delete your own listing | P0 | Ana |
| TC05 | Register, log in, log out | P0 | New account |
| TC06 | Guest, member and admin see only their pages | P0 | None, Ben, Admin |
| TC07 | You cannot change someone else's listing | P0 | Ben |
| TC08 | Bad form input shows field errors | P0 | Ana, then none |
| TC09 | A bad photo file is rejected | P1 | Ana |
| TC10 | Search, filter and save, also at phone width | P1 | Ben |
| TC11 | Messages stay private between two people | P1 | Ben, Ana, Cara |
| TC12 | Two buyers, one item, only one sale | P0 | Ben, Cara, Ana |
| TC13 | Admin hides a listing and manages categories | P1 | Admin |
| TC14 | Admin blocks a member | P1 | Admin, Ana |
| TC15 | An ended session sends you to login | P2 | Ben |

The "Evidence" line in each case points to files in `handoff/assets/evidence/`. They are records from earlier test runs, so names and prices in the screenshots differ from your demo data.

# The fifteen test cases

## TC01. One photo becomes several listings

Priority: P0.

This is the main idea of Shelfie: one photo of a shelf turns into several items for sale. Rubric: scope and objectives, user interaction, persistent data.

Before you start: the demo is running normally. Log in as Ana. Have `team-presentation/demo-shelf.png` ready.

### Steps

1. Click your name at the top right, then **Sell an item**.
2. Click **Choose a photo** and pick `demo-shelf.png`.
3. Wait for the screen "Step 1 of 2: Select items". Four items are ticked.
4. Untick **Textbook** and **Plant**. The counter says "2 of 4 selected".
5. Click **Next**.
6. For the jacket, type a **Description**, choose the **Category** Clothes and type 500 in **Price in pesos**.
7. Click **Next item**. For the kettle, type a description, choose Home and type 400.
8. Click **Publish all**.
9. Click **See my listings**.

### Expected result

- After step 8 the page says "Published" and "Your 2 listings are live."
- My listings shows the new Jacket and Kettle, each with its own cropped picture.
- There is no listing for the textbook or the plant.

> **Say this in the Q&A:** The browser sends the position of each box to Laravel. Laravel cuts the photo and saves one listing for each item you kept.

### Automated

@test backend/tests/Feature/Api/UploadPublishTest.php :: crops each box and creates one listing per item

Proves that the server cuts one picture per box and saves one listing for each.

@test frontend/src/pages/SellPage.test.jsx :: uploads, detects and shows the outlines to pick from

Proves that the React screen uploads the photo and then shows the boxes to choose from.

Evidence: `e2e-2026-12-10/02-sell-boxes.png`, `e2e-2026-12-10/02-published.png`, `ph8/v05-v06/README.md` (V05 steps 1 to 9). These runs used the fake AI.

## TC02. AI unavailable, boxes drawn by hand

Priority: P0.

An AI service can be down or slow during a demo. The seller must still be able to sell. Rubric: error handling, user interaction.

Before you start: in the first terminal press Ctrl+C, then run the line below. `--no-ai` makes item detection fail on purpose, and `--keep` keeps your data. Log in as Ana.

```bash
bash team-presentation/setup-demo.sh --no-ai --keep
```

### Steps

1. Click your name, then **Sell an item**, then **Choose a photo**, and pick `demo-shelf.png`.
2. Read the error, then click **Draw boxes by hand**.
3. Drag your mouse on the photo around one object. The list shows "Drawn by hand", already ticked.
4. Click **Next**.
5. Replace the **Title** with "Hand drawn item". Type a description, choose Home and type 300 as the price.
6. Click **Publish all**.
7. Afterwards, press Ctrl+C and run `bash team-presentation/setup-demo.sh --fake --keep` to turn the fake AI back on.

### Expected result

- After step 1 the page says "We could not look through your photo. Draw the boxes yourself, start again, or add the item yourself."
- After step 6 the page says "Published" and "Your listing is live."

> **Say this in the Q&A:** If the AI fails, Laravel answers with an error code (502) and React offers drawing by hand. The listing is saved the same way.

### Automated

@test backend/tests/Feature/Api/UploadDetectTest.php :: answers 502 and marks the upload when Qwen fails

Proves that when the AI call fails, the server answers 502 and records that detection failed.

@test backend/tests/Feature/Api/UploadPublishTest.php :: saves a hand-drawn box as a manual candidate, even after detection failed

Proves that a box you drew can still be published, and is marked as drawn by hand.

The code says "Qwen" because that was the first AI model planned. The test uses a pretend AI answer, so it needs no key and no internet.

Evidence: `e2e-2026-12-10/02-sell-handbox.png`, `ph8/v05-v06/README.md` (V05 steps 19 and 22). In that run the failure was simulated inside the browser. We found no record of a run with `--no-ai`, so try this one before the presentation.

## TC03. Create and read a listing (REST)

Priority: P0.

REST is a style of web address where the app asks for data and gets it back as text in a format called JSON. The rubric asks for a REST API, and the highest mark wants working create, read, update and delete for listings. Rubric: REST API, persistent data.

Before you start: log in as Ana.

### Steps

1. Go to `http://localhost:5173/listings/new`. The heading says "Add an item".
2. Under **Photo**, choose any JPEG or PNG.
3. Type the **Title** "Test lamp" and the description "A small desk lamp."
4. Choose the **Category** Home, the **Condition** Good, and type 150 in **Price in pesos**.
5. Click **Publish**.
6. Look at the address bar and note the number at the end, as in `/listings/9`.
7. Press F5 to reload the page.
8. In the address bar, add `api/` before `listings`, as in `http://localhost:5173/api/listings/9`.

### Expected result

- After step 5 you see the listing page with "Test lamp" and ₱150.
- After step 7 it is still there, so it was saved in the database.
- Step 8 shows plain JSON text containing `"title":"Test lamp"` and `"price_centavos":15000`. Prices are stored in centavos.

> **Say this in the Q&A:** React sends a POST to `/api/listings` to create and a GET to `/api/listings/{id}` to read. Laravel checks the input, saves it and answers with JSON.

### Automated

@test backend/tests/Feature/Api/ListingTest.php :: creates a listing with its photo for the signed-in seller

Proves that the create request saves the listing and its photo under the person who is logged in.

@test backend/tests/Feature/Api/ListingTest.php :: answers 401 to a guest who tries to create a listing

Proves that you must be logged in to create one (401 means "log in first").

Evidence: `e2e-2026-12-10/03-new-filled.png`, `e2e-2026-12-10/03-created.png`, `ph8/v01-v04/README.md` (V04 table).

## TC04. Edit and delete your own listing

Priority: P0.

Create, read, update and delete (CRUD) on one kind of data is a course requirement. TC03 did the first two. Rubric: persistent data.

Before you start: log in as Ana. You need "Test lamp" from TC03.

### Steps

1. Click your name, then **My listings**.
2. Under "Test lamp", click **Edit**.
3. Change **Price in pesos** to 175, then click **Save changes**.
4. Reload the page to check the price.
5. Click **Edit listing**.
6. Scroll to "More actions" and click **Delete listing**.
7. Read the box "Delete this listing?" and click **Yes, delete it**.

### Expected result

- After steps 3 and 4 the listing page shows ₱175.
- After step 7 you are back on My listings and "Test lamp" is gone.

### Automated

@test backend/tests/Feature/Api/ListingTest.php :: lets the owner update some fields

Proves that the owner can change part of a listing and the change is saved.

@test backend/tests/Feature/Api/ListingTest.php :: deletes a listing without history and its photo files

Proves that a listing nobody has asked about is removed along with its photo.

Evidence: `e2e-2026-12-10/03-detail-edited.png`, `e2e-2026-12-10/03-delete-confirm.png`, `ph8/v01-v04/README.md` (V03 table).

## TC05. Register, log in, log out

Priority: P0.

The course requires registration and login, and passwords must be stored safely. Rubric: secure storage, user interaction.

Before you start: sign out, or use a private window. The new account is Dana Cruz, `dana@demo.test`, password `ShelfieDemo2026!`.

### Steps

1. Go to `http://localhost:5173/register`.
2. Fill in **Name**, **Email**, **Password** and **Confirm password**.
3. Click **Create account**.
4. Reload the page.
5. Click your name, then **Sign out**.
6. Go to `http://localhost:5173/login`. Type the email and a wrong password, then click **Log in**.
7. Type the right password and click **Log in**.

### Expected result

- After step 3 you are logged in and see the listings, with your name at the top right.
- After step 4 you are still logged in.
- After step 5 the top right shows **Log in** and **Create account**.
- After step 6 you see "These credentials do not match our records."
- After step 7 you are logged in again.

> **Say this in the Q&A:** Laravel stores only a hash of the password, a scrambled version that cannot be turned back. After login, the browser keeps a session cookie that identifies you on each request.

### Automated

@test backend/tests/Feature/Api/AuthTest.php :: stores a password hash when registering

Proves that the plain password is never saved.

@test backend/tests/Feature/Api/AuthTest.php :: rejects a wrong login password

Proves that a wrong password does not log you in.

Evidence: `e2e-2026-12-10/01-registered.png`, `e2e-2026-12-10/01-bad-login.png`, `e2e-2026-12-10/01-logged-out.png`, `ph8/v01-v04/README.md` (V02 table).

## TC06. Guest, member and admin see only their pages

Priority: P0.

The course requires role-based authorization: what you may open depends on who you are. A guest is anyone not logged in. The database has two roles, member and admin. Rubric: role-based access.

Before you start: sign out of everything. Use a normal window and a private window.

### Steps

1. As a guest, go to `http://localhost:5173/sell`.
2. As a guest, go to `http://localhost:8000/admin`.
3. In the normal window, log in to the member app as Ben.
4. In the same window, go to `http://localhost:8000/admin`.
5. In the private window, go to `http://localhost:8000/admin/login`, log in as the admin and click **Log in**.

### Expected result

| Step | What you should see |
|---|---|
| 1 | The member login page, because selling needs an account |
| 2 | The admin login page |
| 4 | "This page is for Shelfie admins." |
| 5 | The Dashboard, with "Signed in as Shelfie Admin" and links to Categories, Listings, Users and API docs |

> **Say this in the Q&A:** React redirects guests for convenience, but the real check is on the server. Laravel middleware refuses a member on every admin route, even if they type the address.

### Automated

@test backend/tests/Feature/Admin/AdminAccessTest.php :: sends a guest to the admin login

Proves that a guest cannot open the admin panel.

@test backend/tests/Feature/Admin/AdminAccessTest.php :: shows the forbidden page when a member opens the admin panel

Proves that a logged-in member gets the "admins only" page (code 403).

Evidence: `e2e-2026-12-10/07-admin-home.png`, `ph8/v01-v04/README.md` (V02 table).

## TC07. You cannot change someone else's listing

Priority: P0.

If any member could edit any listing, the app would be useless. Rubric: secure storage, role-based access.

Before you start: log in as Ben. The "Denim jacket" belongs to Ana.

### Steps

1. Go to `http://localhost:5173/browse` and click **Denim jacket**.
2. Look at the buttons.
3. Add `/edit` to the end of the address and press Enter.

### Expected result

- At step 2 you see **Message seller**, **Ask to buy** and **Save**. There is no **Edit listing** button.
- At step 3 you see "This is not your listing" and "Only the seller can edit it."

> **Say this in the Q&A:** A policy in Laravel compares the listing's owner with the logged-in user. If they differ, the server answers 403, which means "not allowed", whatever the screen shows.

### Automated

@test backend/tests/Feature/Api/ListingTest.php :: answers 403 when another member updates a listing

Proves that the server refuses an edit sent by someone who is not the owner.

@test backend/tests/Feature/Api/ListingTest.php :: answers 403 when another member deletes a listing

Proves the same for delete.

Evidence: `ph8/v01-v04/README.md` (V03 table: edit by another member, in the browser and straight to the API).

## TC08. Bad form input shows field errors

Priority: P0.

The course requires the server to check all input and show useful errors. Rubric: forms and validation, error handling.

Before you start: log in as Ana for part A. Sign out before part B.

### Steps

Part A, an empty listing form:

1. Go to `http://localhost:5173/listings/new`.
2. Without typing anything, click **Publish**.

Part B, a bad registration:

3. Sign out and go to `http://localhost:5173/register`.
4. Name: "Test". Email: `ana@demo.test`. Type `short` in both password fields.
5. Click **Create account**.

### Expected result

- After step 2, each field has its own message: "Choose a photo.", "Enter a title.", "Describe the item.", "Choose a category." and "Enter a price above 0." Nothing is saved.
- After step 5, under Email: "The email has already been taken." Under Password: "The password field must be at least 8 characters."

> **Say this in the Q&A:** React checks some fields for quick feedback. Laravel checks everything again in a Form Request class and answers 422 with a message for each wrong field.

### Automated

@test backend/tests/Feature/Api/ListingTest.php :: rejects bad input with 422 and saves nothing

Proves that the server refuses each kind of bad listing input and saves no listing.

@test frontend/src/components/selling/ListingForm.test.jsx :: puts a 422 error beside its field and keeps what was typed

Proves that a message from the server appears next to the right field and your typing is not lost.

Evidence: `ph8/v01-v04/listing-form-errors-1280.png`, `ph8/v01-v04/register-errors-1280.png`.

## TC09. A bad photo file is rejected

Priority: P1.

Uploads are a common way to break a website. Shelfie accepts only real JPEG or PNG pictures up to 10 MB. Rubric: forms and validation, error handling.

Before you start: log in as Ana. On a Mac, make two bad files on your Desktop:

```bash
echo "not a photo" > ~/Desktop/fake.jpg
mkfile 11m ~/Desktop/huge.jpg
```

### Steps

1. Click your name, then **Sell an item**.
2. Click **Choose a photo** and pick `fake.jpg`.
3. Click **Choose a photo** again and pick `huge.jpg`.

### Expected result

- After step 2: "The photo field must be an image."
- After step 3: "That photo is over 10 MB. Choose a smaller one."
- You stay on the "Sell an item" page both times.

### Automated

@test backend/tests/Feature/Api/UploadTest.php :: rejects a text file renamed to jpg

Proves that the server looks inside the file and does not trust its name.

@test frontend/src/pages/SellPage.test.jsx :: rejects a file over 10 MB without sending anything

Proves that the browser stops a too-large file before uploading it.

Evidence: `e2e-2026-12-10/05-bad-file.png`, `ph8/v05-v06/README.md` (V05 steps 13 to 15).

## TC10. Search, filter and save, also at phone width

Priority: P1.

Buyers have to find things, and the course asks for a responsive interface, meaning it works on a phone and on a computer. Rubric: interface design, user interaction.

Before you start: log in as Ben.

### Steps

1. Go to `http://localhost:5173/browse`.
2. Type `mouse` in **Search listings**.
3. Clear the search box. Click **Filters** and type 200 in **Highest price (₱)**.
4. Change it to 1. Then click the **Clear filters** button in the middle of the page.
5. Click the bookmark icon on **Wireless mouse**.
6. Click your name, then **Saved**.

Phone width, by hand:

7. In Chrome, right-click the page and choose **Inspect**. Click the phone and tablet icon (Toggle device toolbar) and set the width to 375.
8. Visit `/browse`, open one listing, and press **Filters**.

### Expected result

- Step 2 shows Wireless mouse only.
- Step 3 shows the items that cost ₱200 or less, such as Potted snake plant at ₱180.
- Step 4 says "No matches for these filters", and **Clear filters** brings everything back.
- Step 6 shows Wireless mouse on the Saved tab.
- Steps 7 and 8: you never need to scroll sideways, listings sit in two columns, the Filters button becomes an icon, and all buttons can be tapped.

### Automated

@test backend/tests/Feature/Api/DiscoveryTest.php :: searches the title and description

Proves that search looks in both places.

@test frontend/src/pages/FeedPage.test.jsx :: an impossible filter shows the empty state and Clear filters restores the feed and address

Proves that the "no matches" screen and its button work.

There is no automated test for layout. The phone check in steps 7 and 8 is manual, so you have to look.

Evidence: `e2e-2026-12-10/04-search.png`, `e2e-2026-12-10/04-saved-tab.png`, `ph8/v07-v09/feed-375.png`, `ph8/v07-v09/README.md` (V07 table).

## TC11. Messages stay private between two people

Priority: P1.

A chat is between one buyer and one seller. Nobody else may read it. Rubric: user interaction, secure storage.

Before you start: a normal window logged in as Ben, and a private window logged in as Ana.

### Steps

1. Ben: open **Electric kettle** from `/browse` and click **Message seller**.
2. Type "Is this still available?" and click **Send**.
3. Note the address, such as `http://localhost:5173/messages/1`.
4. Ana: click the speech bubble icon at the top, open Ben's chat, type "Yes it is." and click **Send**.
5. Ben: wait about five seconds.
6. In Ben's window, sign out and log in as Cara.
7. Cara: type the address from step 3 into the address bar.

### Expected result

- At step 5 Ana's reply appears for Ben without reloading.
- At step 7 Cara sees "Page not found", and nothing from the chat.

> **Say this in the Q&A:** Laravel checks that you are the buyer or the seller of that chat. The open chat asks the server for new messages every five seconds, which is called polling.

### Automated

@test backend/tests/Feature/Api/ConversationsTest.php :: lets a third member neither read nor write a conversation

Proves that a third person is refused both reading and sending.

@test backend/tests/Feature/Api/ConversationsTest.php :: lets the buyer and the seller post messages

Proves that the two people in the chat can both write.

Evidence: `e2e-2026-12-10/05-ben-sees-reply.png`, `e2e-2026-12-10/05-cara-forbidden.png`.

## TC12. Two buyers, one item, only one sale

Priority: P0.

Selling one object to two people would be the worst bug in a marketplace. Rubric: persistent data (integrity), user interaction.

Before you start: use "Scientific calculator". A normal window for the buyers and a private window logged in as Ana.

### Steps

1. Log in as Ben, open **Scientific calculator** and click **Ask to buy**.
2. Sign out, log in as Cara, open the same item and click **Ask to buy**.
3. Ana: click your name, then **My listings**, then the **Requests** tab.
4. Under "For your items", click **Accept** on Ben Santos's request.
5. Cara: click your name, then **My listings**, then **Requests**.
6. Sign out and open `/browse`.

### Expected result

- Steps 1 and 2 turn the button into "Request sent".
- After step 4, Ben's request says "Accepted" and Cara's says "Declined".
- At step 5 Cara sees "Declined" under "Sent by you".
- At step 6 the calculator is gone from the list, because it is sold.

> **Say this in the Q&A:** Accepting runs inside a database transaction, so all the changes happen or none do. Laravel also locks the listing's row, so a second accept has to wait and then finds the item already sold.

### Automated

@test backend/tests/Feature/Api/PurchaseRequestsTest.php :: lets the seller accept: the listing is sold and other pending requests are declined

Proves that one accept sells the item and turns down everyone else.

@test backend/tests/Feature/Api/PurchaseRequestsTest.php :: does not sell twice when the seller accepts twice

Proves that a second accept is refused.

Be honest about the limit. These tests send the requests one after another on a test database (SQLite). Two accepts arriving at exactly the same instant on the real database (PostgreSQL) have not been tested.

Evidence: `e2e-2026-12-10/06-ana-accepted.png`, `e2e-2026-12-10/06-cara-requests.png`, `ph8/v05-v06/README.md` (V06 steps 12 to 15).

## TC13. Admin hides a listing and manages categories

Priority: P1.

Someone has to remove unsuitable items and keep the categories tidy. These pages are built with Blade, Laravel's own page templates, which the course asks for. Rubric: role-based access, persistent data, Blade interface.

Before you start: a private window logged in as the admin at `http://localhost:8000/admin/login`. A normal window on `http://localhost:5173/browse`.

### Steps

1. Admin: click **Listings**. In the row "Potted snake plant", click **Hide**.
2. Normal window: reload `/browse`.
3. Admin: click **Unhide** in the same row. Reload `/browse` again.
4. Admin: click **Categories**. Type "Toys" in **New category** and click **Add category**.
5. Type "Toys" again and click **Add category**.
6. Click **Edit** next to Toys, change the **Name** to "Games" and click **Save**.
7. Click **Delete** next to Games and confirm.
8. Click **Delete** next to Books and confirm.

### Expected result

| Step | What you should see |
|---|---|
| 1 | "Hid Potted snake plant." and the row says "Hidden" |
| 2 | The plant is gone |
| 3 | "Unhid Potted snake plant." and the plant is back |
| 4 | "Added Toys." |
| 5 | "A category with this name already exists." |
| 6 | "Saved Games." |
| 7 | "Deleted Games." |
| 8 | "Books still has 1 listing, so it cannot be deleted." (the number is higher if you added more books) |

### Automated

@test backend/tests/Feature/Admin/ListingModerationTest.php :: hides a listing from the public and shows it again

Proves that hide and unhide change what the public can see.

@test backend/tests/Feature/Admin/CategoryManagementTest.php :: adds a category with a slug made from its name

Proves that a new category is saved with its web-friendly name, called a slug.

Evidence: `e2e-2026-12-10/07-admin-hidden.png`, `ph8/v05-v06/admin-categories-1280.png`, `ph8/v05-v06/README.md` (V06 steps 20, 21 and 24 to 26).

## TC14. Admin blocks a member

Priority: P1.

The admin needs a way to stop a member who misuses the app. Rubric: role-based access, secure storage.

Before you start: a normal window logged in as Ana, and a private window logged in as the admin.

### Steps

1. Admin: click **Users**. In the row "Ana Reyes", click **Block** and confirm.
2. Ana: click the speech bubble icon.
3. Ana: try to log in again.
4. Go to `http://localhost:5173/browse`.
5. Admin: click **Unblock** in Ana's row.
6. Ana: log in again.

### Expected result

- Step 1 shows "Blocked Ana Reyes." and the status "Blocked".
- Step 2 sends Ana to the login page with "Your session expired. Please sign in again."
- Step 3 shows "This account has been blocked."
- At step 4 none of Ana's items are listed.
- Step 5 shows "Unblocked Ana Reyes." After step 6 she is back in, and so are her items.

> **Say this in the Q&A:** Blocking records the time on the user's row and deletes their sessions, so they are logged out everywhere at once. Their listings are filtered out, and come back if the admin unblocks them.

### Automated

@test backend/tests/Feature/Admin/UserBlockingTest.php :: signs out a member who is blocked while signed in to the API

Proves that a blocked member loses access even if they were already logged in.

@test backend/tests/Feature/Admin/UserBlockingTest.php :: hides a blocked seller's listings from the public until unblocked

Proves that their items disappear and later return.

Evidence: `e2e-2026-12-10/07-admin-blocked.png`, `e2e-2026-12-10/07-ben-login-blocked.png`, `ph8/v05-v06/README.md` (V06 steps 22 and 23).

## TC15. An ended session sends you to login

Priority: P2.

A session is the server's memory that you are logged in, and it can end while a page is still open. The app should say so instead of failing silently. Rubric: error handling.

Before you start: log in as Ben in a normal window.

### Steps

1. Open `http://localhost:5173/browse` in a tab. Call it tab 1.
2. Open the same address in a second tab. In tab 2, click your name, then **Sign out**.
3. Go back to tab 1. Do not reload it.
4. Click the speech bubble icon.
5. Log in as Ben again.

### Expected result

- After step 4 you see the login page with "Your session expired. Please sign in again."
- After step 5 you land on Messages, the page you were trying to open.

### Automated

@test frontend/src/components/SessionExpiredRedirect.test.jsx :: sends a member whose session ended from a public page to login with a message

Proves that the app moves you to login and shows the message.

@test frontend/src/auth/AuthProvider.test.jsx :: marks the session as expired when a signed-in member gets a 401, and clears it on login

Proves that React notices the server's "log in first" answer and forgets it once you log in.

Evidence: `ph8/v07-v09/README.md` (V08 step 26) records that an earlier version showed no message. The screenshot `ph8/v07-v09/session-expired-messages-375.png` is from before the fix. We found no newer screenshot, so rely on your own run and the tests.
