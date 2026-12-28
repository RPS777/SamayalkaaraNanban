# Samayalkaara Nanban: Build Plan

How we go from PRD to a submitted, working app. Read with `prd.md`, which says **what** we build. This file says **how and in what order**.

- **Track:** Save More Money
- **Submissions close:** 12 AM IST, Dec 30. **Our own deadline: Dec 29, 6 PM**
- **P1:** kitchen and AI (voice, photos, dishes, nutrition)
- **P2:** app and experience (screens, login, budget, calories, deployment)

---

## 1. The order in one line

**Confirm stack and architecture → test Sarvam (P1) while sketching screens and deploying an empty app (P2) → nouns and actions → schema → API contracts → build one feature at a time → freeze → test → submit**

We do not build all of the design, then all of the database, then all of the front end. After the short setup, each feature is built **from screen to database, finished, and put online** before the next one starts. There is always a working app to show.

---

## 2. Files in the repo

| File | What it is for | Who | When |
|---|---|---|---|
| `docs/prd.md` | What we are building and why | Done | Done |
| `docs/build-plan.md` | This file: order, tasks, progress | Both | Done |
| `AGENTS.md` | Rules every AI coding assistant must follow | Done | Update when tools change |
| `CLAUDE.md` | One line telling Claude Code to read `AGENTS.md` | P2 | Done |
| `.env.example` | Names of the secret settings, with **no real values** | P2 | Done |
| `.gitignore` | Keeps the real secrets file out of GitHub | P2 | Done |
| `README.md` | What it does, setup steps, Sarvam products, languages, links | P2 | Start in step 4, finish Dec 29 |
| `docs/sarvam-tests.md` | What worked and failed in our Sarvam tests | P1 | Step 1 |

**Do we need a skills file?** Not for this sprint. A `SKILL.md` teaches an AI a task you repeat often. `AGENTS.md` covers what we need. Sarvam also offers its own documentation connection for AI coding tools at https://docs.sarvam.ai/_mcp/server, which is more useful than writing a skill by hand.

---

## 3. Tools

| Part | Choice | Why |
|---|---|---|
| Screens | **React** with Vite and TypeScript | Simple, fast setup |
| Styling | **Tailwind CSS** | Fast, good on phones |
| Server | **FastAPI** (Python) | Holds the fixed rules and every Sarvam call |
| Database and login | **Supabase** | It is a hosted Postgres database with login included. One database, not two |
| Hosting | **Vercel** for both React and FastAPI | https for mic and camera. Render's free plan sleeps after 15 idle minutes and takes about a minute to wake |
| Database code | **No ORM:** `supabase-py`, Pydantic and SQL files | See the trade-off below |
| Analytics | **PostHog**, after the full loop works | A few events, no personal data |
| AI | **Sarvam** | Voice, label reading, reasoning, speech |

**No ORM: the trade-off**

| We gain | We give up |
|---|---|
| The user's token goes with every query, so the database keeps users' data separate | Python classes that match the tables. Pydantic covers part of this |
| No database connections to manage from Vercel | Automatic migrations. We write the SQL ourselves |
| Less to set up for seven small tables | Easy complex queries and multi-step saves. We use SQL views and functions |

Reconsider after the hackathon if the tables or queries become much more complex, or if we leave Supabase.

**No admin dashboard for now.** Use Supabase's table editor for data and the starter list, PostHog for usage, and Sarvam's dashboard for credits.

**PostHog rules**
- Events: `signed_up`, `groceries_saved`, `dish_suggested`, `cook_started`, `dish_cooked`, `ai_failed`.
- Never send weight, allergies, calories, spending, transcripts, photos, names or emails. Use a random user ID.
- Turn off autocapture and session replay.
- Mention it in the privacy note and let users opt out.

**How the parts connect**
1. The user logs in with Google through Supabase Auth in the React app and gets a token. Judges do the same, so the Google login must be published before we submit.
2. React sends that token with every FastAPI request. React never reads tables or calls Sarvam directly.
3. FastAPI checks the token, then uses the same user token when talking to Supabase, so the database's own row rules still apply. An admin (service role) key would skip those rules.
4. React and FastAPI are on different addresses, so FastAPI must allow the React site's address (CORS).
5. Shrink packet photos in the browser before upload. Vercel's standard request limit is 4.5 MB.

**Folders:** one repo with `frontend/` (React), `backend/` (FastAPI), `supabase/migrations/` (database files) and `docs/`.

Check the free-plan limits of each service before relying on it.

---

## 4. Sarvam facts that shape the build

| Fact | What we do |
|---|---|
| Normal speech requests allow **30 seconds** of audio | Show a timer, stop at about 25 seconds, and let users tap again to add more items to the same list |
| Current speech model is `saaras:v4` | Use this one, not older versions |
| Label extraction lets us choose the fields and returns a **confidence score** for each | Highlight low-confidence fields on the check-and-save list |
| Label extraction appears to run as a job, so the answer may not be instant | Show "Reading your packet..." and measure the time in step 1 |
| Speech output supports 11 languages, up to 2,500 characters per request | Speak one cooking step at a time |

---

## 5. Data we store

This is a summary. `data-model.md` and `0001_initial_schema.sql` have the full version, which also adds **stock used in each meal** and **AI requests per day**.

| Table | Main contents |
|---|---|
| **Profile** | Age, sex, height, weight, activity, maintenance calories, diet type, allergies, favourite tastes, language, taste mode (nudge or block), taste limit |
| **Items** | Name, category, quantity bought, quantity left, unit, price, purchase date, expiry date, is the date approximate?, status (in stock, used, thrown away) |
| **Starter ingredients** | Name, calories, protein, carbs, fat and fibre per 100 g, grams per piece and per ml (to convert "2 tomatoes" or "half a litre" into grams), usual shelf life, source |
| **Dishes** | Name, servings, steps, ingredients in grams, nutrition, taste (sweet, spicy, neither), source tag |
| **Meals** | Dish (empty for outside food), name, taste, date and time, servings eaten, calories |

**Three rules**
1. **Never delete an item when it is used up.** Change its status, or past spending disappears from the budget.
2. **Don't store totals** such as "spent this month". Calculate them from items and meals.
3. **Every row belongs to one user,** and the database itself blocks access to other people's rows.

---

## Feature list and progress (agreed Dec 26)

This order replaces the feature order in section 6. The details in section 6 still apply.

| # | Feature | When | Status |
|---|---|---|---|
| 1 | Login | Dec 27 | Done. Google sign-in works. Email sign-in was removed on Dec 28: judges use Google like everyone else |
| 3 | Profile | Dec 27 | Done, as a chat. A real profile has been saved |
| 4 | Kitchen, with typed groceries | Dec 27 | Done. Real groceries have been saved. Please check the shelf life numbers marked "ours" in `docs/ingredient-check.md` |
| 5 | Add by voice | Dec 27 | Built on Dec 27, and works with the real Sarvam key. Results are in `docs/sarvam-tests.md`. **Still to try:** more real voices, and phones once online |
| 6 | Starter ingredient list | Dec 27 | Built on Dec 27 with 83 groceries, tested on a local Postgres and the practice setup. Files `0004` and `0005` were run in Supabase on Dec 27. **Waiting for:** the team's check of the Tamil names |
| 7 | Dish suggestions and nutrition | Dec 27 | Built on Dec 27. Works with the real Sarvam and the practice database. Results are in `docs/sarvam-tests.md`. **Still to try:** the real app, a phone, a real voice for the wish, and comparing 10 dishes with trusted calorie values |
| 8 | "I cooked this" and outside food, with a separate list of kitchen basics | Dec 27 | Built on Dec 27. Works with the real Sarvam and the practice database. **Waiting for:** file `0006` to be run in Supabase, then a try in the real app |
| 9 | Cook with me, with a timer and free questions | Dec 27 | Built on Dec 27. Works with the real Sarvam and the practice database. **Waiting for:** the team to choose the voices and check three Tamil safety sentences in `backend/app/ask.py`. **Still to try:** the real app, and a phone |
| 10 | Budget | Dec 27 | Built on Dec 27, and tried in the practice setup. No new database file. **Still to try:** the real app, and a phone |
| 11 | Taste control | Dec 27 | Built on Dec 27. Works with the real Sarvam and the practice database. No new database file. Results are in `docs/sarvam-tests.md`. **Still to try:** the real app, and a phone |
| 12 | Add by photo | Not now | Dropped on Dec 27 to leave time for going online and polishing. The plan is kept |
| 13 | Tamil and Hindi | Dec 28 | Language picker and Tamil screens built on Dec 27, before photo (the user's choice). Tried at 360 pixels in the practice setup. **Waiting for:** someone who reads Tamil to check every line, before going online. Hindi words come later |
| 14 | Home, privacy page, delete account, sample kitchen | Dec 27 | Built on Dec 27, before photo (the user's choice). Works in the practice setup. The sample rows, clearing and deleting were also tried in a real Postgres with our SQL files. **Still to do:** the public email address, and a phone |
| 15 | Nanban, the talking character | Dec 28 | The user's choice. Meeting him (replaces the profile chat) built on Dec 28 in English, Tamil and Tanglish. Works with the real Sarvam and the practice database. The user ran file `0007` on Dec 28, and tried a conversation in the practice app. **Waiting for:** a real phone, and a Tamil reader for `backend/app/lines.py`. Online since Dec 28. **Dropped by the user on Dec 28:** Nanban in Cook with me and on other screens, and Hindi |
| 2 | Go online | Dec 28, after the features | The files and `docs/go-online.md` are ready. **Waiting for:** the clicks in Vercel, Supabase and Google. After that, features are polished one by one |

### Build order and plans (approved Dec 27)

Every feature is now planned. They are built one at a time in this order, which replaces the order of the table above:

1. Language picker in Profile (first part of 13)
2. Ingredient list (6)
3. Voice (5)
4. Dishes and nutrition (7)
5. "I cooked this" and outside food (8)
6. Cook with me (9)
7. Budget (10)
8. Taste control (11)
9. Photo (12)
10. Home, privacy, delete account and sample kitchen (14)
11. Tamil, then Hindi, hidden until checked (rest of 13)
12. Go online (2), then a clear block of time for phone fixes, because the mic and camera can't be tried on a phone before that

**If time runs short, drop photo first.** Free questions while cooking are already built.

**Database files.** Several features need changes, so they are grouped into two sittings for the person who runs them:

| When | Files | What is inside |
|---|---|---|
| Before 6 | `0004`, `0005` | New columns for features 6, 7, 10, 11, 12 and 14, and the ingredient list |
| Before 8 | `0006` | Finished kitchen basics, cooking with bought items, undo, outside spending, clearing the sample kitchen |
| Before 15 | `0007` | What Nanban speaks, and whether he shows on every screen |

**Before going live:** the mic and camera must be tried on a real phone, and the Google login must be published. Both need the live link, so leave time for them on Dec 28.

---

## 6. Step by step

### Today, Dec 26

**Step 1. Test Sarvam (P1, about 2 hours)**
- [ ] Speak a 5-item grocery list in English, Tamil and Hindi
- [ ] Turn each transcript into a list of name, quantity, price and expiry
- [ ] Read 5 to 10 real packets, front and back
- [ ] Ask for one dish from a fixed stock list
- [ ] Hear one cooking step spoken in Tamil
- [ ] Write results in `docs/sarvam-tests.md`

*Decision:* if fewer than about 7 in 10 expiry dates read correctly, photo fills in the name and label, and the user speaks or types the date.

**Step 2. Sketch the screens (P2, about 1 hour)**
- [x] First version of Home, Add groceries (check-and-save), Kitchen, Cook, Cooking mode, Budget and Profile, for laptop and phone: https://claude.ai/artifact/AnkubNkRAML672Pm7sHX9t
- [ ] Both review the screens and agree on changes

**Look:** light theme by default, with a dark switch. Off-white `#EFECE6`, near-black `#161412`, one orange accent `#FF5B1F` for main buttons and anything that needs attention. Thin and bold headings, thin-lined boxes, dotted masala dabba on Home. Fonts: Anek Latin, Anek Tamil, Anek Devanagari, and JetBrains Mono for small labels.

**Layout:** one responsive web app. Menu at the top on laptops, at the bottom on phones.

**Step 3. Agree on the data and APIs (both, 1 to 1.5 hours, after steps 1 and 2)**
- [x] First draft of nouns and actions: `data-model.md`
- [x] First draft of the database schema: `0001_initial_schema.sql`
- [x] Kitchen basics, no AI limits for the hackathon, and optional budget fields decided: see `api-contracts.md`
- [ ] Both review the schema and contracts together
- [x] First draft of the API contracts, as OpenAPI from FastAPI: `api-contracts.md` and `contracts.py`. A sample backend returns made-up data for every endpoint
- [x] Set up Supabase, step by step: `docs/supabase-setup.md`

This lets P2 build screens with sample data while P1 builds the real thing.

**Step 4. Set up and go online (P2, about 2 hours; start before step 3, add tables after it)**
- [x] GitHub repo, with `.gitignore` in the **first** commit
- [x] Add the files from section 2, plus `frontend/` and `backend/` (still to come: `docs/sarvam-tests.md`)
- [x] Five empty screens with navigation
- [ ] FastAPI online, and the live React page gets a reply from it
- [ ] Database tables and login
- [ ] Live link opens on both phones
- [ ] Privacy policy page online, then publish the Google login: end of step 6 in `docs/supabase-setup.md`
- [ ] Sarvam key saved in the hosting service's private settings

**Tonight**
- [ ] One Sarvam call in the repo code
- [ ] Both commit
- [ ] Send the first progress update, and share one post

### Dec 27: groceries in, dish out

**Feature 1. Add by voice**
- [ ] P1: audio → text → item list
- [ ] P2: mic button with timer, check-and-save list, saving

**Feature 2. Kitchen and expiry**
- [ ] P2: Expired, Use soon and Fresh groups; edit; throw away
- [ ] P1: estimated dates from the starter list

**Feature 3. Dish suggestions**
- [ ] P1: about three dishes from unexpired stock, with stock and allergy checks by fixed rules
- [ ] P2: dish cards, missing-item question, polite "nothing possible" message

**Feature 4. Add by photo**
- [ ] P1: packet photo → item details with confidence
- [ ] P2: camera button leading to the same check-and-save list

*Checkpoint, 10 PM:* on a phone, speak groceries, see them in Kitchen and get a dish.

### Dec 28: finish the loop

**Feature 5. Nutrition Checker**
- [ ] P1: starter list of about 60 ingredients with sources, calculations, rule checks, tags

**Feature 6. Profile and calories**
- [ ] P2: sign-up questions, maintenance calories, calories left today

**Feature 7. Cook**
- [ ] P2: recipe card, "I cooked this" updates stock, calories and taste count
- [ ] P1: "Cook with me" voice with next and repeat

**Feature 8. Budget**
- [ ] P2: spent this month, month-wise chart, money wasted

**Feature 9. Taste control and languages**
- [ ] P1: sweet and spicy count, nudge or block
- [ ] Both: Tamil and Hindi on every main screen, checked by someone who reads them

**Then, only if the full loop works: PostHog**
- [ ] P2: the six events in section 3, and the opt-out

*Checkpoint, 10 PM:* **feature freeze.** Anything unfinished is hidden, not half-shown.

### Dec 29: polish and submit

- [ ] **Morning:** 2 or 3 bachelors try it without help. Fix what confuses them.
- [ ] **By 1 PM:** the sample kitchen works for a new customer, signed in with a Google account that was never on the test list, and a final check on a fresh phone
- [ ] **By 3 PM:** two-minute demo video
- [ ] **By 4 PM:** README finished
- [ ] **By 6 PM:** final submission sent, following the steps on Discord
- [ ] **Evening:** last progress update, product feedback form, social post

---

## 7. If we fall behind, cut in this order

1. PostHog analytics
2. Vitamins and minerals
3. Photo adding (keep typing as backup)
4. Free questions while cooking
5. Block mode (keep nudge)

**Never cut:** voice adding, expiry, dish suggestions, allergy checks, "I cooked this", the budget screen.

---

## 8. How we work together

- One feature, one branch, one person. Merge only when it works on the live link.
- Don't edit the same file at the same time. Say what you're touching.
- Commit at least once a day each.
- 10-minute call every morning and night.
- When a decision changes, update `prd.md` or this file first, then tell your AI assistant.

### Giving a task to an AI coding assistant
Ask for one small feature at a time:

> "Read AGENTS.md, prd.md and build-plan.md. Build Feature 2 only. First tell me your plan in simple words and which files you'll change. Wait for my OK. Then build it and tell me how to test it on my phone."

---

## 9. A feature is done when

- It works on a real phone through the live link
- It handles bad input, such as silence, a blurry photo or an empty kitchen
- Wrong AI output can be corrected by the user
- No key or personal data is in the repo
- The other teammate has tried it
