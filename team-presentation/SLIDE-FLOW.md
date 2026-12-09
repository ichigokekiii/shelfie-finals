# Shelfie: slide flow for the PowerPoint (14 slides)

Copy each slide's text into PowerPoint. The **Show** line says what to put on the slide or open in the live demo. Read [SHELFIE-HANDBOOK.pdf](SHELFIE-HANDBOOK.pdf) first if you are new to the system. Its glossary explains every technical word.

Written 9 December 2026 from `main` and the unmerged `ph7-admin` branch. About 12 minutes.

## Status tags

Most marketplace screens still run on sample data, so never present a screen as more than its tag says.

- **[REAL]** works end to end today.
- **[REAL, ph7-admin]** is built and tested but not yet merged into `main`.
- **[SAMPLE DATA]** is a built screen showing fixed content. Buttons save nothing. Say "prototype" out loud.
- **[NOT BUILT]** is planned and the route returns 501. Never demo it.

Before presenting, ask the owner which slides changed from sample to real. Slides 7, 8, 9 and 11 are the likeliest. Do not quote a total score. The rubric sheet says 50% for the application on page 2 and 60% on page 3, and the instructor has not been asked.

## Rubric map

| Graded item | Points | Slides |
|---|---:|---|
| Introduction | 5 | 1, 2, 3 |
| Live demonstration | 20 | 6 to 11 |
| Challenges and solutions | 10 | 12 |
| Testing and quality assurance | 10 | 13 |
| Future enhancements | 5 | 14 |
| Q&A | 15 | Appendix A |
| Overall presentation | 20 | The whole deck, and "Delivery tips" |
| Project scope and objectives | 10 | 1, 2, 3 |
| Interface design | 20 | 8, 9 |
| User interaction | 20 | 7, 8, 9 |
| Persistent data | 30 | 5, 6, 10 |
| Forms and validation | 15 | 6, 7 |
| Error handling | 5 | 6, 12 |
| REST API (full CRUD, clean routes, documented) | not listed | 4, 11 |

Time plan. Slides 1 to 5 take 3 minutes, the demo (6 to 11) takes 6, and slides 12 to 14 take 3.

---

## Slide 1. Shelfie: one photo, many listings

**About.** Title and introduction. States the project and the plan for the talk.
**Slide text.**
- Shelfie turns one photo of a cluttered shelf into several secondhand listings.
- ITELEC3C, section 4ITE. Group 3: John Constantine Acuesta, Emanuel Ceniza, Luis Gabriel Araneta, Remiel Andrei Mortiz, Glenn Gabriel Naguimbing.

**Speaker text.** "Good day, we are Group 3 from section 4ITE. Our project is Shelfie. We will show the problem, how we built it with Laravel and React, a live demo, how we tested it, and what we would build next."
**Show.** `s01-landing.jpg`, the landing page. To recapture, open http://localhost:5173/ signed out at 1280 px. **[REAL]**

## Slide 2. The problem and who uses Shelfie

**About.** Why it exists, and the users. Introduction and scope.
**Slide text.**
- Unused things stay in closets because listing each one needs its own photo, title, description and price.
- Seller (main user): uploads one photo, picks items, publishes.
- Buyer: browses, saves, messages, asks to buy.
- Admin: moderates. One account both buys and sells.

**Speaker text.** "Selling a secondhand item is slow, because every object needs its own photo, title, description and price. So things stay in the closet. Shelfie lets a seller photograph a whole shelf and publish several listings at once. Buyers get a visual feed to browse, save and message sellers. One account does both jobs, and a separate admin role moderates."
**Show.** A photo of a messy shelf (jacket, textbook, kettle, plant), taken by the team with permission. Two columns, Seller and Buyer.

## Slide 3. What Shelfie does, and why it matters

**About.** The full story in six steps, plus the SDG link.
**Slide text.**
1. Seller uploads one photo.
2. Qwen vision AI suggests items with boxes. A hand-drawn box fallback is planned and its button is disabled today.
3. Seller picks, edits and publishes. Each item becomes its own listing.
4. Buyer saves an item and messages the seller.
5. Buyer sends a purchase request. Seller accepts one and the item is sold.
6. Admin hides listings and blocks members.

SDG 12, target 12.5 (reuse reduces waste) and SDG 11, target 11.6 (usable goods stay in the community).

**Speaker text.** "Here is the whole story. A seller uploads one shelf photo and Qwen suggests the items it sees. The seller keeps the jacket and kettle, skips the rest, adds prices and publishes. A buyer saves the kettle, asks a question, and sends a purchase request. The seller accepts and the kettle is sold. This supports SDG 12.5 and 11.6. These are intended benefits. We have not measured waste reduction."
**Show.** A six-step diagram and the two UN SDG icons. Footer note, "Photo detection is tested with fake replies. The first real Qwen test is pending."

## Slide 4. Tech stack and how a request travels

**About.** The tools and why. It also introduces the REST API.
**Slide text.**
- Laravel 13 (PHP 8.4+): routes, controllers, Eloquent, migrations. Sanctum cookie login.
- React 19, Vite, Tailwind: member screens. Blade and Tailwind: the admin.
- Supabase Postgres and Storage (SQLite for local work). Qwen vision API.
- Pest and Vitest for tests.
- The server takes the seller, buyer and sender from the session and ignores IDs sent by the browser.

**Speaker text.** "Laravel runs the server, and Sanctum keeps people logged in with a cookie. Members use a React app. The admin uses Blade, which keeps the course's Blade requirement. Vite forwards slash api calls to Laravel, so the browser sees one website. Laravel then runs the route, controller, validation, permission check, Eloquent and returns JSON. The server decides who you are from the session, never from an ID the browser sends."
**Show.** A flow diagram, Browser, Vite proxy, route, controller, Form Request, gate, Eloquent, API Resource. Footnote, "29 API routes are registered. 5 work today. 24 are planned and return 501."

## Slide 5. Database, roles and security

**About.** Ten tables and how data is protected. Persistent data is the biggest rubric item.
**Slide text.**
- Ten tables: users, categories, listings, listing_images, uploads, detection_candidates, saves, conversations, messages, purchase_requests.
- Prices are whole centavos (₱1,850 is stored as 185000).
- Passwords are hashed. Registration always creates a `member`. The admin comes only from a seeder.
- Admin pages sit behind a gate. Members get 403. Login is limited to 5 tries a minute.
- Sold, hidden and deleted listings never show in the feed.

**Speaker text.** "We have ten tables, each created by a migration, so anyone can rebuild the database with one command. Prices are stored in centavos to avoid rounding errors. Passwords are hashed. Registration always creates a normal member, and a forged role field is ignored. The admin account comes only from a seeder, and admin pages answer 403 to members."
**Show.** A relationship sketch (see handbook chapter 7). **[REAL]**

## Slide 6. Demo 1: sign up, log in, and a denied action

**About.** The first live demo. It is real, working code. Covers forms, validation, sessions and error handling.
**Slide text.**
- Register. A duplicate email and a wrong password show clear errors.
- Reload and you stay logged in.
- A member opening `/admin` gets 403. A logged-out visitor to `/sell` is sent to login.
- An unknown address shows a friendly not-found page.

**Speaker text.** "I register an account. A duplicate email shows an error beside the field, and a wrong password is refused. After login I reload and stay signed in, because Laravel keeps the session in a cookie. Now I open the admin address as a member, and the server answers 403. A logged-out visitor trying the Sell page is sent to login. An address that does not exist shows a friendly page, not a crash."
**Show (live).**
1. Open http://localhost:5173/register in a private window. Submit it empty. The browser asks for the first field.
2. Register with a name, an email and a password of 8+ characters, twice. Reload. You stay logged in.
3. Register again with the same email to see the server error. Try a wrong password at `/login`.
4. Open http://localhost:8000/admin as this member. The page is titled "Access restricted".
5. In a private window open http://localhost:5173/sell. You land on `/login`. Then open `/nothing-here`.

Backups: `s10-*`, `s16-*`. **[REAL]** Use a throwaway SQLite database, never the real Supabase one.

## Slide 7. Demo 2: one photo to several listings

**About.** The core feature. Be clear that this is a prototype.
**Slide text.**
- Step 1: photo with numbered boxes and a checklist.
- Step 2: one form per chosen item. A missing price shows an error.
- Publish will create one listing per item.

**Speaker text.** "Step one shows the photo with numbered boxes and a matching checklist. By default the jacket, textbook and kettle are ticked. I untick the textbook and tick the plant. Step two has one form per item, and an empty price is flagged. Publishing will create one listing per item. In today's demo this runs on a sample photo, so nothing is saved. The upload, detect and publish routes are the next piece of work."
**Show (live).** Log in, open http://localhost:5173/sell.
1. Click "Try it with the sample photo". Tick and untick items. "Add a box by hand" is disabled.
2. Go to `/sell/details`. Clear the price, click out, and "Enter a price above 0." appears.

Backups: `s11-*`. **[SAMPLE DATA]** Choosing your own photo is disabled. Retag as REAL if lane A has merged.

## Slide 8. Demo 3: browse and open a listing

**About.** The buyer's view, and responsive design.
**Slide text.**
- Image feed with category tabs, search, filters and sort.
- An empty result offers "Clear filters".
- Listing page shows photo, peso price, condition, seller and availability.
- Works at 375, 768 and 1280 px.

**Speaker text.** "A buyer lands on a grid of photos. I search, open Filters for condition and price, and sort. When nothing matches, the screen offers to clear the filters. Opening an item shows the photo, price in pesos, condition and seller. Sold items never show in the feed. The layout adapts from phone to desktop, and the admin shares the same colors and fonts."
**Show (live).** Open http://localhost:5173/browse.
1. Search `jacket`. Click the Clothes tab or open Filters. Skip Books, because its only sample book is sold.
2. Search a word that matches nothing to see "Clear filters".
3. Open a card, then "View profile".
4. Press F12, turn on the device toolbar, and switch between 375, 768 and full width.

Backups: `s12-*`, `s18-*`. **[SAMPLE DATA]** Filters run over 13 available sample items. The feed routes return 501.

## Slide 9. Demo 4: save, message, purchase request, profile

**About.** Buyer and seller interaction, and the seller's profile.
**Slide text.**
- A save is private. Each buyer has a private conversation per listing.
- A buyer sends a purchase request. Accepting one marks the item sold and declines the others, in one transaction.
- Profile tabs: Listings, Saved, Requests, About.

**Speaker text.** "Saves are private. Messages belong to one listing and one buyer, so a third person cannot read them. To buy, a buyer sends a purchase request. When the seller accepts one, the item is marked sold and the other requests are declined in a single transaction, so one item can never be sold twice. Payment and delivery happen outside the app. These screens are built and the server side is the next piece of work."
**Show (live, screens only).** Open `/messages` and a thread, then `/me/requests`, then `/me/listings` and its tabs. "Message seller", "Ask to buy", Send, Accept, Decline and Cancel are disabled, so do not click them. Backups: `s13-*`, `s14-*`. **[SAMPLE DATA]** Your real name shows in the header, and the tab contents are sample. The no-double-sale rule is designed (`lockForUpdate`) and **[NOT BUILT]**.

## Slide 10. Demo 5: admin moderation (Blade)

**About.** The admin side, built with Blade and Tailwind.
**Slide text.**
- Log in at `/admin/login` with the seeded admin.
- Categories: add, rename, delete (blocked while a category has listings).
- Listings: hide, unhide, delete.
- Users: block and unblock. A blocked seller's listings are hidden.

**Speaker text.** "The admin uses Blade pages. The admin adds, renames and deletes categories, but a category that still has listings cannot be deleted. The admin can hide or delete a listing. A listing with conversations or purchase requests is soft deleted, so history stays. The admin can also block a member, who then cannot log in until unblocked."
**Show (live).** Open http://localhost:8000/admin/login with the demo admin.
1. Categories: add `Toys`, rename it, delete it.
2. Listings: Hide, see "Hidden", then Unhide.
3. Users: Block a member, try to log in as them at `/login` (refused), then Unblock.

Backups: `s15-*`. **[REAL, ph7-admin]** On `main` the admin pages are read only. Ask the owner which branch the demo machine runs.

## Slide 11. REST API and its documentation

**About.** The REST API is graded separately. The key resource is the listing.
**Slide text.**
- Listing CRUD: `GET`, `POST`, `PATCH`, `DELETE` on `/api/listings`.
- Money in centavos. Standard errors: 401, 403, 404, 409, 419, 422, 429.
- Documented at `/admin/api-docs` with example requests and responses.
- 29 routes registered, 5 working, 24 planned.

**Speaker text.** "Our REST API follows one contract. The listing has create, read, update and delete routes. Every response uses the same shapes and standard status codes. The routes and examples are documented on an admin page. Login, logout, register, current user and health already work. The listing routes are being built by two teammates and return 501 for now."
**Show (live).** Log in as admin and open http://localhost:8000/admin/api-docs. Then open http://localhost:5173/health, which says "Database connected". Backup: `s17-*`. **[REAL]** for the docs page and 5 routes. **[NOT BUILT]** for the 24 marketplace routes. Update the counts after each teammate merge.

## Slide 12. Challenges and solutions

**About.** Real problems from the project record. Tell each as problem, cause and fix.
**Slide text.**
1. Cookies across two servers (ports 5173 and 8000). Fix: a Vite proxy and Sanctum sessions.
2. Passwords longer than bcrypt's 72 bytes. Fix: a validation rule, tests first.
3. A blocked member's open session stayed valid (found by QA). Fix: blocking deletes their sessions.
4. A category named `@` passed validation (found by QA). Fix: the request rejects it.
5. Five people building at once. Fix: an API contract first, plus screens on sample data.
6. Supabase tables readable by the public `anon` role. Still open.

**Speaker text.** "Our first problem was cookies, because React and Laravel run on two ports. A proxy and Sanctum's session mode fixed it. Reviewers found passwords the hasher cannot store, so we added a rule, test first. QA found that a blocked member's open session stayed valid, and that a category named at-sign passed validation. We fixed both. To work in parallel we agreed an API contract first. One problem is still open. Supabase exposes tables to a public role, and we still need to switch that off."
**Show.** A numbered list. Add no invented challenges. Sources are `handoff/SESSION-LOG.md` and the QA report. Items 3 and 4 are fixed on `ph7-admin`.

## Slide 13. Testing, quality assurance and where we stand

**About.** How we checked the app, and an honest status.
**Slide text.**
- Four levels: unit, integration, system (browser), acceptance (26 expected results).
- `bash scripts/check.sh` runs everything. `main`: 184 Pest and 115 Vitest tests pass. `ph7-admin`: 255 Pest tests pass.
- Browser checks at 375, 768 and 1280 px. Every build task had a separate reviewer. QA found two bugs, both fixed.
- Done: accounts, roles, database, admin, designed screens. In progress: the 24 marketplace routes. Pending: real Qwen test and full acceptance testing.

**Speaker text.** "We test at four levels, from small units to acceptance checks written before we built. One command runs all the automated tests. Laravel has 184 passing tests on main and 255 on the admin branch, and React has 115. Each build task had a separate reviewer, and QA found two bugs that we fixed. To be clear about status, accounts, the database and the admin are done. The marketplace screens run on sample data while teammates finish the routes. Real photo detection and full acceptance testing are still ahead."
**Show.** A screenshot of `bash scripts/check.sh` ending in "All checks passed" (run from the repo root, about a minute), and a status table. **[REAL]** Do not say acceptance has passed.

## Slide 14. Future enhancements and questions

**About.** Next steps tied to real limits. Ends the talk.
**Slide text.**
- Tune Qwen and add cut-out item photos. Sellers get cleaner listings.
- Notifications and live messaging. Replies come faster.
- Password reset and email verification. Every member gets account recovery.
- Report button and moderation queue. The admin finds bad listings faster.
- Payments and delivery, which happen outside the app today.

Thank you. Questions?

**Speaker text.** "Our next steps come from our limits. Better detection and cut-out photos would help sellers. Live messaging would speed up replies. Password reset and email verification are missing, and every member would use them. A report button would help the admin. Payment and delivery are outside the app today. Thank you, we are happy to take questions."
**Show.** A bulleted slide with one icon each, then the Shelfie wordmark. Promise no dates.

---

## Appendix A. Q&A preparation (not a slide)

Each member should answer these in two sentences.
1. Why can one photo create several listings? An upload has many detection candidates. Publishing creates one listing per chosen candidate, each with its own crop.
2. Roles versus ownership? The role says admin or member. Ownership says who owns a listing. Marketplace ownership checks are planned. Today only the admin gate exists.
3. Why are conversations private? A conversation belongs to one listing and one buyer. Only that buyer and the seller may read it.
4. What if Qwen fails? The design lets the seller draw boxes by hand. That button is disabled today.
5. How do you stop double sales or duplicate publishing? A transaction with a row lock, and an idempotency key. Both are designed and not built.
6. Why React and Blade? Blade meets the course requirement and runs the admin. React gives members faster screens. Both share one Laravel backend.
7. What do the SDG claims support? Intended benefits only. Waste reduction is not measured.
8. Trace one request. React, Vite proxy, route, controller, Form Request, gate, Eloquent, API Resource.
9. What is not working yet? The 24 marketplace routes and real Qwen detection.

If asked something you do not know, say so and explain how you would find out.

## Delivery tips

- Start both servers early on a throwaway SQLite database, with one admin and two members created and a private window ready.
- Keep the screenshots in `screenshots/` as a backup if the network fails.
- Suggested speakers: slides 1 to 5, 6 to 8, 9 to 11, 12 to 14. Each member explains their own part.
- Say "sample data" every time you show a sample screen.
- Rehearse the demo once on the presentation machine and time it.
