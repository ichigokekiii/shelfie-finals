# Shelfie: slide flow for the PowerPoint

This file is for the two teammates who build the slides. Copy each slide's title, bullets and speaker text into PowerPoint. The **Show** line tells you what to put on the slide or what to open during the live demo.

Written 9 December 2026 from the code on `main` (commit `c1729012`) and the unmerged `ph7-admin` branch. Read [SHELFIE-HANDBOOK.pdf](SHELFIE-HANDBOOK.pdf) first if you are new to the system. Its glossary explains every technical word used below.

## How to read the status tags

The marketplace API is not finished, so most screens still run on sample data. Never present a tagged screen as more than its tag says.

| Tag | Meaning |
|---|---|
| **[REAL]** | Works end to end today. The browser talks to Laravel and the database. |
| **[REAL, ph7-admin]** | Built and tested on the `ph7-admin` branch. It becomes real on `main` once the owner merges that branch. |
| **[SAMPLE DATA]** | The screen is built and responsive, but the data is fixed sample content in the React code. Buttons do not save anything. Say "prototype with sample data" out loud when you show it. |
| **[NOT BUILT]** | Planned in the API contract. The server route returns HTTP 501. Show it on a slide as planned, never in the live demo. |

**Before the presentation, ask the owner for the latest status.** Two teammates (Remiel and Glenn) are building the API routes. Each time one of their pull requests merges, some slides change from `[SAMPLE DATA]` to `[REAL]`. The slides most likely to change are 11, 12, 13, 14 and 17. The owner updates `handoff/STATUS.md`, and you can also run `cd backend && php artisan route:list` to see which routes exist.

## Rubric map

The course sheet gives two groups of points. Every graded item has at least one slide.

**Presentation (graded on the sheet's second page)**

| Graded item | Points | Slides |
|---|---:|---|
| Introduction | 5 | 1, 2, 3, 4, 5 |
| Live demonstration (user interaction and data persistence) | 20 | 10 to 17 |
| Challenges and solutions | 10 | 19 |
| Testing and quality assurance | 10 | 20 |
| Future enhancements | 5 | 22 |
| Q&A | 15 | 23 (preparation) |
| Overall presentation (flow, clarity, polish) | 20 | The whole deck. See "Delivery tips" at the end. |

**Web application (graded on the sheet's third page)**

| Graded item | Points | Slides |
|---|---:|---|
| Project scope and objectives | 10 | 2, 3, 4, 5 |
| User interface design | 20 | 12, 14, 18 |
| User interaction | 20 | 11, 12, 13, 14 |
| Persistent data | 30 | 8, 9, 10, 15 |
| Forms and validation | 15 | 10, 11 |
| Error handling | 5 | 10, 16, 19 |
| REST API implementation (full CRUD, clean routes, documented) | not listed | 7, 17 |

The sheet gives the two blocks different totals: 50% for the web application on page 2, but the table heading on page 3 says 60%. The group has not yet asked the instructor which one applies, so do not quote a total score on any slide.

## Time plan

About 15 minutes for 24 slides if you move fast. Suggested split: slides 1 to 9 take 4 minutes, the live demo (10 to 17) takes 6 minutes, and slides 18 to 24 take 5 minutes. If time is short, skip slides 7, 18 and 21, and fold slide 4 into slide 3.

---

## Slide 1. Shelfie

**What it is about.** The title slide. It names the project, the course and the five members.

**Slide text**
- Shelfie: one photo, many listings
- ITELEC3C, Back-End Frameworks for Web Applications Development, section 4ITE
- Group 3: John Constantine Acuesta, Emanuel Ceniza, Luis Gabriel Araneta, Remiel Andrei Mortiz, Glenn Gabriel Naguimbing

**Speaker text.** "Good day. We are Group 3 from section 4ITE. Our project is Shelfie, a web app that turns one photo of a cluttered shelf into several secondhand listings. We will show the problem, how we built it with Laravel and React, a live demo, how we tested it, and what we would build next."

**Show.** Big "Shelfie" wordmark on a warm off-white background with deep green accents, matching the real app. Screenshot: `screenshots/s01-landing.jpg`, which is the landing page at http://localhost:5173/ while signed out. If the file is missing, capture it: start the apps (see the handbook, "Run it locally"), open the address in a private window at 1280 px wide, and capture the top of the page. **[REAL]**

---

## Slide 2. The problem

**What it is about.** Why Shelfie exists. This is the main introduction slide (5 points).

**Slide text**
- Many people own unused clothes, books, gadgets and decor.
- Listing each object means one photo, one title, one description and one price, again and again.
- That effort is why usable things stay in closets.
- Buyers want an easy way to find cheap pre-loved goods and contact the owner.

**Speaker text.** "Most of us have things we no longer use. Selling them on a marketplace is slow, because every object needs its own photo, title, description and price. So the items stay in the closet. Sellers are our main audience. Buyers are the second group: they want to browse affordable secondhand items and message the owner without friction."

**Show.** A photo of a messy shelf or desk with jacket, textbook, kettle and plant (use a stock or team-taken photo with permission). No app screenshot needed. This is a talk slide.

---

## Slide 3. Goals and who uses it

**What it is about.** The goal of the app and its two kinds of users. Also shows that the roles in the app are member and admin.

**Slide text**
- Goal: turn one photo into several listings in a few minutes.
- Seller (primary): uploads a photo, picks items, edits details, publishes.
- Buyer (secondary): browses, searches, saves, messages, requests to buy.
- One account does both. The only other role is the admin, who moderates.

**Speaker text.** "Our goal is simple. A seller uploads one photo, picks which items to sell, fixes the details, and publishes each item as its own listing. A buyer browses the feed, saves things, and messages the seller. We use one account for both jobs, so anyone can buy and sell. A separate admin role exists to moderate the marketplace."

**Show.** Two columns, Seller and Buyer, with three bullets each. Optional small image: `screenshots/s09-profile-menu.jpg`, the signed-in profile menu (Sell an item, My listings, Saved, Sign out). Steps: log in at http://localhost:5173/login, then click your name at the top right. **[REAL]** for the menu itself. The pages behind its links are sample data.

---

## Slide 4. Sustainable Development Goals

**What it is about.** How the project meets the course rule that the app must address at least one SDG. The proposal names two.

**Slide text**
- SDG 12, Responsible Consumption and Production. Target 12.5: reduce waste through prevention, reduction, recycling and reuse.
- SDG 11, Sustainable Cities and Communities. Target 11.6: reduce the environmental impact of cities, including waste management.
- Shelfie makes reuse easier by cutting the effort of selling.

**Speaker text.** "Shelfie supports SDG 12, target 12.5, because reuse keeps usable items in circulation instead of ending up as waste. It also supports SDG 11, target 11.6, because usable goods stay in the community instead of in the waste stream. We describe these as intended benefits. We have not measured how much waste Shelfie actually prevents."

**Show.** The two SDG icons from the UN website, with the two target numbers beside them. Use the official icons and credit the UN. Do not add any statistic about waste saved. **[Talk slide]**

---

## Slide 5. What Shelfie does

**What it is about.** The whole story in one picture, so the audience knows what the demo will show.

**Slide text**
1. Seller uploads one photo of a shelf.
2. The system suggests items with boxes (Qwen vision AI). If it fails, the seller will draw boxes by hand (planned; the button is disabled today).
3. The seller keeps some items, edits each one, and publishes. Each item becomes its own listing.
4. A buyer finds an item, saves it and messages the seller.
5. The buyer sends a purchase request. The seller accepts one, and the item becomes sold.
6. The admin can hide listings and block members.

**Speaker text.** "Here is the full story. A seller uploads one shelf photo. A vision model called Qwen suggests the items it can see, each with a box. The seller keeps the jacket and kettle, skips the textbook and plant, adds a price to each, and publishes. Two separate listings now exist. A buyer finds the kettle, saves it and asks a question. The seller replies and accepts the buyer's purchase request, and the kettle is marked sold. The admin watches over the marketplace."

**Show.** A simple six-step diagram, one icon per step. Add a small footer to the slide: "Photo detection is built and tested with fake replies. The first real Qwen test is still pending." **[Diagram slide]**

---

## Slide 6. Tech stack and why

**What it is about.** The tools we chose and the reason for each. This supports the course objectives: routing, controllers, models, migrations, Eloquent, authentication and authorization.

**Slide text**
| Part | Tool | Why |
|---|---|---|
| Server | Laravel 13 (PHP 8.4 or newer) | Required by the course. Routes, controllers, Eloquent, migrations. |
| Login | Laravel Sanctum | Cookie sessions. Laravel owns accounts and roles. |
| Member screens | React 19 + Vite + Tailwind | Fast, app-like screens. The course allows React as an enhancement. |
| Admin screens | Blade + Tailwind | Satisfies the "Blade templates and a CSS framework" requirement. |
| Database and photos | Supabase (Postgres + Storage) | Hosted database and photo storage. Local SQLite works for development. |
| Photo detection | Qwen vision model (hosted API) | Returns item names and boxes from one photo. |
| Tests | Pest and Vitest | Laravel tests and React tests. |

**Speaker text.** "Laravel runs the back end: routes, controllers, Eloquent models and migrations. Sanctum handles login with cookie sessions, so Laravel stays in charge of accounts and roles. Members use a React app, which makes selecting items on a photo feel quick. The admin uses Blade pages with Tailwind, which keeps the course's Blade requirement. Supabase hosts the Postgres database and the photos. Qwen is the vision model that suggests items. We test with Pest on the Laravel side and Vitest on the React side."

**Show.** The table above as a slide. No screenshot. **[Talk slide]**

---

## Slide 7. How the pieces connect

**What it is about.** The path of one request, from the browser to the database. Also introduces the REST API, which the rubric grades separately.

**Slide text**
- Browser: React app on port 5173. The member only ever talks to this address.
- Vite forwards `/api` and `/sanctum` to Laravel on port 8000, so the browser sees one site and cookies just work.
- Laravel: route, then controller, then Form Request (validation), then Gate (permission; policies are planned for the marketplace routes), then Eloquent (database), then API Resource (JSON reply).
- The admin uses Blade pages at `/admin` on port 8000.
- The server takes the seller, buyer and sender from the signed-in user. It ignores any such ID sent by the browser.

**Speaker text.** "Members open the React app. When React needs data, it calls an address starting with slash api. Vite passes that call to Laravel, so the browser thinks it is one website. Laravel finds the route, runs a controller, validates the input with a Form Request, checks permission with a gate (policies are planned for the marketplace routes), reads or writes the database through Eloquent, and returns JSON. One rule matters for security: the server decides who the seller or buyer is from the login session. It never trusts an ID that the browser sends."

**Show.** A flow diagram of the five steps. Build it from the text above. **[Diagram slide]** Add a footnote: "29 API routes are registered. The 5 auth and health routes work. The other 24 marketplace routes are planned and return 501 for now."

---

## Slide 8. The database

**What it is about.** The ten tables and how they relate. Supports the "persistent data" criterion.

**Slide text**
- Users have many listings. A listing belongs to one user and one category.
- A listing has many images, saves, conversations and purchase requests.
- One photo upload has many detection candidates (suggested boxes).
- Prices are whole centavos, so ₱1,850 is stored as 185000.
- Sold, hidden and deleted listings never show in the feed.

**Speaker text.** "We have ten application tables. Users own listings. A listing has a category, images, saves, conversations and purchase requests. An upload is the private shelf photo. Its detection candidates are the boxes the system suggests. We store prices as whole centavos to avoid rounding errors. Every table is created by a migration, so any teammate can rebuild the database with one command."

**Show.** A relationship diagram with these tables: users, categories, listings, listing_images, uploads, detection_candidates, saves, conversations, messages, purchase_requests. Source: the table in the handbook's "Database tables" chapter. **[REAL]** The tables exist and are tested. Run `cd backend && php artisan migrate:fresh --seed` on a throwaway SQLite database only if you want to show the command live. The proposal listed seven tables. We adapted them: favorites became saves and orders became purchase requests.

---

## Slide 9. Roles, security and ownership

**What it is about.** How the app protects data. This covers hashed passwords, roles and the rule that members can only change their own things.

**Slide text**
- Passwords are hashed. Nobody can read them, not even us.
- Registration always creates a `member`. A forged `role` field is ignored.
- The admin account is created only by a seeder.
- The Blade admin pages are behind an `admin` gate. Members get HTTP 403.
- Login is limited to 5 tries a minute per email and address.
- A blocked member cannot sign in, and an open session ends on its next request. **[REAL, ph7-admin]**

**Speaker text.** "Passwords are stored as hashes. Registration always creates a normal member, and if someone forges a role field it is ignored. The admin account comes only from a seeder. Admin pages sit behind a gate, so a member who opens one gets a 403. Login is rate-limited to five tries a minute. On our admin branch, the admin can also block a member, and that member's sessions end."

**Show.** `screenshots/s16-member-403-1280.png`. Steps to capture: register a member at http://localhost:5173/register, then in the same browser open http://localhost:8000/admin. The page is titled "Access restricted" and says it is for Shelfie admins. **[REAL]**

---

## Slide 10. Demo 1: sign up, sign in, stay signed in

**What it is about.** The first live demo. It shows registration, validation errors, login, and that the session survives a reload. This is real, working code.

**Slide text** (keep it short, the demo does the talking)
- Register with name, email, password.
- Wrong password and duplicate email show clear messages.
- Reload the page: you are still signed in.
- Sign out and back in.

**Speaker text.** "Now the demo. I register a new account. If I use an email that already exists, the form tells me beside the field. A wrong password gives an error and nothing else. After I sign in, I reload the page and I am still signed in, because the session lives in a cookie that Laravel manages. Then I sign out."

**Show (live).** Open http://localhost:5173/register in a private window.
1. Submit the empty form. The browser asks you to fill in the first field. Then submit an email that already exists to see the server's error beside the field.
2. Register as `Demo Seller`, an email such as `seller@demo.test`, and a password of at least 8 characters, entered twice.
3. You land on the home page. Reload with the browser button. You stay signed in.
4. Open the name menu at the top right and choose **Sign out**.
5. Open http://localhost:5173/login. Enter a wrong password. An error shows.
6. Enter the correct password. You are back in.

Backup screenshots: `s10-register-1280.png`, `s10-duplicate-email-1280.png`, `s10-wrong-password-1280.png`, `s10-after-reload-1280.png`. **[REAL]** Use a throwaway SQLite database for the demo, never the real Supabase one (see the README in this folder).

---

## Slide 11. Demo 2: one photo to several listings

**What it is about.** The core feature. The two-step sell flow: pick items, then edit each one. Be honest that this is a prototype.

**Slide text**
- Step 1: the photo with numbered boxes and a checklist. Tick what to sell.
- Step 2: edit each chosen item: crop, title, description, category, condition, price.
- Validation: a missing price shows an error beside the field.
- Publish creates one listing per item.

**Speaker text.** "This is our main idea. Step one shows the photo with numbered boxes and a matching checklist. By default the jacket, textbook and kettle are ticked. I untick the textbook and tick the plant, or leave the plant out, to show that the choice is mine. Step two shows one form per item, with the crop, title, description, category, condition and price. If I leave the price empty, the form says so beside the field. Publishing will create one listing per item. In today's demo this screen uses a sample photo and sample boxes, so nothing is saved yet. The server routes for upload, detect and publish are the next piece of work."

**Show (live).** Sign in, then open http://localhost:5173/sell.
1. Click **Try it with the sample photo**. The sample shelf drawing appears with four boxes.
2. Tick and untick items in the list (jacket, textbook and kettle start ticked). The outlines on the photo change. The "Add a box by hand" button is disabled for now.
3. Click the next button to reach http://localhost:5173/sell/details.
4. Click in the price box, clear it, then click out of it. "Enter a price above 0." shows under the field.
5. Optional: open http://localhost:5173/listings/new to show the single-item form ("Add a single item by hand").

Screenshots: `s11-sell-step1-select.jpg`, `s11-sell-step2-details.jpg`. **[SAMPLE DATA]** Choosing your own photo is disabled on this screen. The upload, detect and publish routes return 501. Say "prototype" when you show it. If lane A has merged and the real flow works by presentation time, change the tag to REAL and demo with a real photo.

---

## Slide 12. Demo 3: browse and open a listing

**What it is about.** The buyer's view: the image feed with search, categories and filters, then a listing page and a seller profile.

**Slide text**
- Image-led masonry feed with category tabs.
- Search by text. Filter by condition and price. Sort by newest, cheapest, priciest.
- An empty result offers "Clear filters".
- Listing page: photo, peso price, condition, description, seller, availability.

**Speaker text.** "A buyer lands on the feed. It is a grid of photos with category tabs. I can search by text, open Filters to limit condition and price, and sort. If nothing matches, the screen says so and offers to clear the filters. Opening an item shows the large photo, the price in pesos, the condition, the description, and who is selling it. Sold items never appear in the feed."

**Show (live).** Open http://localhost:5173/browse.
1. Type `jacket` in the search box. The grid narrows.
2. Click the **Clothes** tab, or open **Filters** and pick a condition and a price range. Skip the Books tab: its only sample book is sold, so it shows the empty state.
3. Type a word that matches nothing. The empty state shows with **Clear filters**.
4. Click any card to open `/listings/<id>`. Then click **View profile** to open `/users/<id>`.

Screenshots: `s12-feed.jpg`, `s12-listing-detail.jpg`, `s12-seller-profile.jpg`. **[SAMPLE DATA]** The feed filters run in the browser over 13 available sample items (15 in total, 2 sold). The real routes `GET /api/listings`, `GET /api/listings/{id}` and `GET /api/users/{id}` return 501 for now.

---

## Slide 13. Demo 4: save, message, purchase request

**What it is about.** The buyer and seller interaction. Saving an item, chatting about it, and the purchase request that ends in a sale.

**Slide text**
- Save is private to you. Saving twice does not duplicate.
- Each buyer gets a private conversation per listing. A third member cannot read it.
- A buyer sends a purchase request. The seller accepts or declines.
- Accepting one request marks the item sold and declines the others, in one database transaction.

**Speaker text.** "Buyers can save an item, which only they can see. They can message the seller about a specific listing, and each buyer gets a private thread. To buy, a buyer sends a purchase request. The seller accepts one request. That marks the item sold and declines the other requests in a single transaction, so one item can never be sold twice. Payment and delivery happen outside the app. These screens are built, and the server side is the next piece of work."

**Show (live, sample screens).**
1. Open http://localhost:5173/messages and click a conversation (`/messages/<id>`). The thread shows the listing and messages.
2. Open http://localhost:5173/me/requests to see incoming and outgoing purchase requests.
3. Open a listing while signed in and click **Save**. A note says a save is not kept after you leave the page. **Message seller** and **Ask to buy** are disabled ("coming soon"), and so are the Send, Accept, Decline and Cancel buttons, so do not click them live.

Screenshots: `s13-inbox.jpg`, `s13-thread.jpg`, `s13-purchase-requests.jpg`. **[SAMPLE DATA]** The save, conversation, message and purchase-request routes return 501 for now. The no-double-sale rule is designed (`lockForUpdate`) but **[NOT BUILT]** yet. Do not claim it works until a test proves it.

---

## Slide 14. Demo 5: seller profile and dashboard

**What it is about.** Where a seller manages listings, saved items, purchase requests and profile details.

**Slide text**
- Four tabs: Listings, Saved, Requests, About.
- Owner controls: Edit, and Mark sold (disabled today).
- Edit profile: name, location, photo (the form is disabled today).

**Speaker text.** "A signed-in member has a profile page with four tabs. Listings shows what they are selling and links to edit each one. Saved shows items they bookmarked. Requests shows purchase requests they sent and received. About holds their name and location, and they can edit their profile."

**Show (live).**
1. Signed in, open http://localhost:5173/me/listings. Click through the tabs: `/me/saved`, `/me/requests`, `/me/about`.
2. Open http://localhost:5173/me/edit to show the profile form.

Screenshot: `s14-my-listings.jpg`. **[SAMPLE DATA]** Your real name, email and location show in the header and About tab. The tab contents (listings, saved items, requests) are sample items. The profile update and listings routes return 501 for now.

---

## Slide 15. Demo 6: admin moderation (Blade)

**What it is about.** The admin side, built with Blade and Tailwind. It satisfies the course's Blade requirement and shows role-based access.

**Slide text**
- Sign in at `/admin/login` with the seeded admin account.
- Categories: add, rename, delete (a category with listings cannot be deleted).
- Listings: hide, unhide, delete. Hidden listings leave the public feed.
- Users: block and unblock. A blocked seller's listings are hidden too.

**Speaker text.** "The admin uses Blade pages. After signing in at slash admin slash login, the admin manages categories, listings and users. A category that still has listings cannot be deleted. The admin can hide a listing so the public no longer sees it, or delete it. Listings with conversations or purchase requests are soft deleted, so their history stays. The admin can also block a member. Their listings disappear from the public, and they cannot sign in until unblocked."

**Show (live).** Open http://localhost:8000/admin/login and sign in with the admin email and password the owner set in `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the demo database.
1. Dashboard, then **Categories**: add `Toys`, rename it, then delete it.
2. **Listings**: click **Hide** on a row. The visibility column changes to Hidden. Click **Unhide**.
3. **Users**: click **Block** on a member. Then try to sign in as that member in React at `/login`. It is refused. Click **Unblock**.

Screenshots: `s15-admin-dashboard.jpg`, `s15-admin-categories.jpg`, `s15-admin-listings.jpg`, `s15-admin-users-blocked.jpg`, `s15-blocked-login-375.jpg`. **[REAL, ph7-admin]** On `main` today, the admin pages are read only with disabled buttons. The actions exist on the `ph7-admin` branch, which is built, reviewed and tested, but not yet merged. Ask the owner which branch the demo machine is running. The check that hidden listings leave the public feed and API needs the teammates' routes, so show it only when those are merged.

---

## Slide 16. Demo 7: a denied action

**What it is about.** Authorization in action. The same URL gives different results to different roles. Also shows error handling.

**Slide text**
- Signed out: protected pages redirect to login.
- Member opens `/admin`: HTTP 403, with a clear message.
- Admin opens `/admin`: allowed.
- Unknown React address: a friendly not-found page.

**Speaker text.** "Now permissions. If I am signed out and open a member page like Sell, I am sent to the login page and then returned. If I am a member and I open the admin address, the server answers 403 forbidden with a readable page. As the admin, the same address works. And if I open an address that does not exist, I get a friendly not-found page, not a crash."

**Show (live).**
1. In a private window, open http://localhost:5173/sell. You are sent to `/login`. Sign in as the member. You return to `/sell`.
2. In the same browser, open http://localhost:8000/admin. The 403 page shows.
3. Open http://localhost:5173/nothing-here. The not-found page shows.

Screenshots: `s16-member-403-1280.png`, `s16-admin-login-1280.png`. **[REAL]**

---

## Slide 17. REST API and its documentation

**What it is about.** The rubric grades the REST API separately: full CRUD, clean routes and documentation. The key resource is the listing.

**Slide text**
- Listing CRUD: `GET /api/listings`, `GET /api/listings/{id}`, `POST /api/listings`, `PATCH /api/listings/{id}`, `DELETE /api/listings/{id}`.
- Clean JSON shapes, money in centavos, standard error codes (401, 403, 404, 409, 419, 422, 429).
- Documented on a Blade page at `/admin/api-docs` with example requests and responses.
- 29 routes are registered. 5 work today. 24 are planned.

**Speaker text.** "Our REST API follows one contract. The listing is the key resource, with create, read, update and delete routes. Every response uses the same shapes, prices are whole centavos, and errors use standard status codes. The routes and their example requests and responses are documented on an admin page. All 29 routes are registered. The login, logout, register, current-user and health routes already work. The listing routes are being built by two teammates, so for now they return 501, which means not implemented."

**Show (live).** Sign in as admin and open http://localhost:8000/admin/api-docs. Scroll through one route and show its example request and response. For a quick proof, open http://localhost:5173/health: it says "Database connected" because React called `GET /api/health`.

Screenshot: `s17-admin-api-docs.jpg`. **[REAL]** for the docs page, register, login, logout, user and health routes. **[NOT BUILT]** for the 24 marketplace routes. The slide must say "29 registered, 5 working" if the listing CRUD is not merged by then. Update the numbers after each merge. The REST rubric row asks for full CRUD, so this slide's honesty matters.

---

## Slide 18. Responsive design

**What it is about.** The course requires a layout that works on desktop, tablet and phone. One shared design for React and Blade.

**Slide text**
- Tested at 375, 768 and 1280 px wide.
- Tailwind classes handle the layout. React and Blade share colors and type.
- On phones, tables scroll inside their own box and the selection bar pins to the bottom.

**Speaker text.** "Every screen was checked at phone, tablet and desktop widths. We use Tailwind for styling, and both the React app and the Blade admin share the same colors and fonts, so they look like one product. On phones the item checklist moves below the photo with a pinned bottom bar, and admin tables scroll sideways inside their own box."

**Show (live).** In the browser, open http://localhost:5173/browse. Press F12, turn on the device toolbar, and switch between 375, 768 and a full-width window. Backup screenshots: `s18-feed-375.jpg`, `s18-components-768.jpg`, `s18-feed-1280.jpg`. **[REAL]** for the layout. The content is sample data.

---

## Slide 19. Challenges and solutions

**What it is about.** Real problems from the project record and how each was fixed. This is graded for detail, so tell each as problem, cause, fix.

**Slide text**
1. Cookies across two servers. React (port 5173) and Laravel (port 8000) are different origins. Fix: a Vite proxy and Sanctum's stateful session cookies. Login without a session returns 419.
2. Passwords the hasher cannot store. Review found inputs longer than bcrypt's 72 bytes. Fix: a `BcryptPassword` validation rule, with tests written first.
3. Blocked members kept their session. QA showed a blocked member's open session stayed valid. Fix: blocking now deletes the member's database sessions.
4. A category named `@` slipped past validation. QA found the slug dictionary turned it into `at`. Fix: the request now rejects it.
5. Five people working at once. Fix: an approved API contract, empty route stubs, and screens on sample data, so each lane built without waiting.
6. Supabase. The pooler needs a specific connection string, and the database tables were readable through Supabase's public `anon` role. Fix for the first: the session pooler string (noted in the README). The second is still open and needs a setting change.

**Speaker text.** "We hit real problems. Our first was cookies. The React app and Laravel run on two ports, so login cookies did not work until we added a proxy and Sanctum's session mode. Second, our reviewers found that very long passwords could not be stored by the hasher, so we wrote a validation rule, test first. Third, our QA run showed that a blocked member's open session stayed valid, so blocking now deletes their sessions. Fourth, a category named at-sign got through validation, and we fixed that too. For teamwork, we agreed an API contract first and built screens on sample data so five people could work in parallel. Finally, Supabase exposes tables to a public role, which we still need to switch off."

**Show.** A numbered list slide. Optional: `handoff/assets/evidence/qa-2026-12-09/README.md` has the QA findings, if you want to quote a line. Do not invent extra challenges. Sources: `handoff/SESSION-LOG.md`, `handoff/ARCHITECTURE.md` and the QA report. **[Talk slide]** Items 3 and 4 are fixed on `ph7-admin`.

---

## Slide 20. Testing and quality assurance

**What it is about.** How we checked the app. The rubric wants methods and results.

**Slide text**
- Four levels: L1 unit, L2 integration, L3 system (browser), L4 acceptance (26 expected results).
- One command runs everything: `bash scripts/check.sh`.
- Today on `main`: 184 Pest (Laravel) tests and 115 Vitest (React) tests pass, and both builds succeed.
- `ph7-admin`: 255 Pest tests pass.
- Browser checks at 375, 768 and 1280 px, on throwaway databases.
- Independent reviewers checked each task, and QA found two real bugs that we fixed.
- Qwen is tested with fake replies. The real call is not tested yet.

**Speaker text.** "We test at four levels. Unit tests check small pieces. Integration tests call the real routes on a test database. System tests drive the running app in a browser at three screen widths. Acceptance tests check twenty-six expected results written before we built. One command, check dot sh, runs all the automated tests. Today the Laravel side has 184 passing tests on the main branch and 255 on the admin branch, and the React side has 115. Each build task also had a separate reviewer, and our QA pass found two bugs, which we fixed. One honest limit: the photo detection is tested with fake replies, and the real Qwen call is still to be tested."

**Show.** A terminal screenshot of `bash scripts/check.sh` ending in "All checks passed". Steps: from the repository root run `bash scripts/check.sh` and capture the output (takes about a minute). A second image: a table of the four levels. **[REAL]** The L3 and L4 full passes are planned for phase PH8 and are not complete. Do not say acceptance has passed.

---

## Slide 21. Where we stand

**What it is about.** A short honest status. It protects the group from a bad Q&A moment.

**Slide text**
- Done and real: accounts, roles, sessions, Blade admin (login, pages, moderation on `ph7-admin`), database schema, design, tests.
- Built on sample data: every marketplace screen.
- In progress: the 24 marketplace API routes (two teammates).
- Pending: real Qwen detection test, Supabase hardening, full acceptance testing.

**Speaker text.** "To be clear about status: accounts, roles, the database, the admin and the designed screens are done. The marketplace screens run on sample data while the teammates finish the API routes behind them. Real photo detection and the full acceptance pass are still ahead."

**Show.** A four-row status table. Ask the owner for the latest numbers before the talk. Source: `handoff/STATUS.md`. **[Talk slide]** Update this slide last.

---

## Slide 22. Future enhancements

**What it is about.** Ideas tied to real limits today. Each one says who benefits.

**Slide text**
- Tune Qwen detection and show cut-out ("masked") item photos, so listings look cleaner. Sellers benefit.
- Push notifications and live messaging instead of polling. Buyers and sellers get faster replies.
- Password reset and email verification (the mockups hint at them). Everyone gains account recovery.
- Report-a-listing button and a moderation queue. The admin gets help finding bad listings.
- Payments and delivery partners. Today, payment and handover happen outside the app.
- A mobile app version of the member screens.

**Speaker text.** "Next steps come from our limits. Better detection and cut-out photos would help sellers. Live messaging and notifications would speed up replies. Password reset and email verification are missing and every member would use them. A report button would help the admin. Payment and delivery are outside the app today, and adding them would help both sides, but it needs careful design."

**Show.** A bulleted slide with one icon each. **[Talk slide]** Keep to items we really lack. Do not promise a date.

---

## Slide 23. Questions we should be ready for

**What it is about.** Preparation for Q&A (15 points) and the peer evaluation (10%). Everyone must be able to explain their own part and the whole flow.

**Slide text** (this slide is for the team; show a "Questions?" slide to the audience)

Rehearse short answers to these:
1. Why can one photo create several listings? (An upload has many detection candidates. Publishing creates one listing per selected candidate, each with its own cropped image.)
2. How do roles differ from ownership? (The role says admin or member. Ownership says who owns a listing. The marketplace ownership checks are planned work. Today only the admin gate exists.)
3. Why are conversations private? (A conversation belongs to one listing and one buyer. Only that buyer and the listing's seller may read it.)
4. What if Qwen fails or finds nothing? (The design lets the seller draw boxes by hand, labeled `manual`. That button is disabled today and is planned work.)
5. How do you stop duplicate sales? (Accepting a request locks the listing row inside a transaction and marks it sold. This is designed and not yet built.)
6. How do you stop duplicate publishing on retry? (An idempotency key on publish. Designed, not yet built.)
7. Why React and Blade both? (Blade satisfies the course requirement and the admin. React gives members faster screens. Both share one Laravel backend.)
8. What do the SDG claims support? (Intended benefits only. We have not measured waste reduction.)
9. Trace one request. (React, Vite proxy, route, controller, Form Request, Policy, Eloquent, API Resource.)
10. What is still not working? (The 24 marketplace routes and real Qwen detection. See slide 21.)

**Speaker text.** "If we are asked something we do not know, we say so, and explain how we would find out."

**Show.** Do not show this slide in the talk. End the talk with a "Thank you, questions?" slide.

---

## Slide 24. Thank you

**What it is about.** The closing slide.

**Slide text**
- Shelfie: one photo, many listings.
- Thank you. Questions?
- Group 3, section 4ITE.

**Speaker text.** "Thank you for listening. Shelfie helps people give secondhand things a second life with less effort. We are happy to take questions."

**Show.** The Shelfie wordmark again and the repository link if the group wants to share it. **[Talk slide]**

---

## Delivery tips (Overall presentation, 20 points)

- Start the demo machine early: both servers running, a throwaway SQLite database seeded, one admin and two member accounts created, and the private window ready.
- Keep one backup: the screenshots in `screenshots/`. If the network fails, show them and say they are backups.
- One speaker per section: introduction (slides 1 to 5), architecture (6 to 9), demo (10 to 17), quality (18 to 21), closing and Q&A (22 to 24). Each member must be able to explain their own part, because the peer evaluation asks.
- Say "sample data" every time you show a `[SAMPLE DATA]` screen. The rubric asks for a live demonstration, so show real clicks and name the prototype parts plainly.
- Rehearse the full demo once on the presentation machine and time it.
