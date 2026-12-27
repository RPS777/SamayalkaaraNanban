# Handoff: Samayalkaara Nanban

Written Dec 27, 2026. Read `AGENTS.md` first (its rules are binding), then this file, then `docs/build-plan.md`.

## 1. Goal

**What:** a mobile-friendly web app, "Nanban", a cooking friend. It tracks groceries, expiry, spending and calories, suggests dishes from what is already at home, and guides cooking by voice.

**For whom:** bachelors in India who live away from home, cook for one, and have little money and a small kitchen.

**Why now:** the Sarvam AI Year-End Hackathon, track **Save More Money**. Submissions close **12 AM IST on Dec 30**. Our own deadline is **Dec 29, 6 PM**. Feature freeze is Dec 28, 10 PM.

**Done means:**
- The full loop works: add groceries, see expiry, get a dish, cook it, and stock, calories and budget update.
- It is online, works on a real phone, and judges can sign in with a sample account.
- The Sarvam products are really used in code: speech to text, chat, label reading, text to speech.
- README, a two-minute demo video and the final submission (steps are on Discord) are finished.

A single feature is done when it meets `docs/build-plan.md` section 9.

## 2. Current state

Feature numbers follow the agreed list in `docs/build-plan.md`. Number 2, Go online, was moved to the end.

| # | Feature | State |
|---|---|---|
| 1 | Login | **Works** with real Google sign-in. The judges' email and password account has not been confirmed |
| 3 | Profile, as a chat | **Works.** A real profile was saved |
| 4 | Kitchen, with typed groceries | **Works.** Real saves and one "Spoiled" went through. Change, Finished it, Delete and "Still good?" were tested only with the practice setup |
| 5 | Add by voice | Not started. `POST /v1/groceries/voice` returns sample data |
| 6 to 13 | Ingredients, dishes, "I cooked this", cook with me, budget, taste control, photo, languages | Not started. Endpoints that exist return samples from `backend/app/samples.py` |
| 14 | Home, privacy page, delete account, sample data | Not started. `DELETE /v1/account` answers 204 but **deletes nothing yet** |
| 2 | Go online | Not started. Last, on purpose |

**Partial**
- Home shows only a status card ("Nanban's kitchen is open."). Cook and Budget say "Coming soon."
- The Add groceries heading says "Say it, check it, save it.", but only typing works.
- Saved groceries have `allergens = null` (unknown) and `ingredient_id = null` until feature 6.
- "Spoiled" removes everything left of an item. A part can't be thrown away.
- The unsaved grocery list survives changing screens, but not a page refresh. The profile chat also restarts if left halfway.

**Broken:** nothing known.

**Not tested:** a real phone, the live site, Tamil and Hindi screens. A few Kitchen messages were reworded after the last browser test.

**Waiting on the team**
- `SARVAM_API_KEY` is empty in `backend/.env`. Voice can't work without it.
- `supabase/migrations/0002_outside_food_estimate.sql` and `0003_delete_account.sql` can't be checked from outside. Ask whether `supabase/check_setup.sql` shows 8 rows of PASS.
- The shelf life numbers marked `# ours` in `backend/app/groceries.py` are our own guesses and need a check.
- The Google app is in **Testing**, so only listed test users should expect to sign in. Publishing needs a live home page and privacy policy.

**Git:** branch `main`, remote `RPS777/SamayalkaaraNanban`. Features 1, 3 and 4 and this file were committed and pushed on Dec 27, when the user asked. The hackathon gives points for daily commits, so offer one after each feature.

Last checks, Dec 27: `105 passed` in pytest, lint and build both exit 0. The build prints a "chunks are larger than 500 kB" warning, which is harmless.

## 3. Key decisions, and what we rejected

| Decision | Why | Rejected |
|---|---|---|
| React + Vite, FastAPI, Supabase | The user's choice. Simple, and one database with login included | Next.js |
| No ORM: `postgrest` with the user's token on every query | Supabase's row rules then keep users apart | An ORM; the secret (service role) key, which skips those rules; the full `supabase` package, which we don't need |
| FastAPI checks each login with Supabase's public keys (ES256) | Fast, and needs no secret | Asking Supabase on every request |
| Google is the main login. Email is only for the judges' account | Supabase's built-in email reaches only the project's team | Email sign-up |
| Login doesn't check `iat` (when it was made) | The user's computer clock was about 12 s slow, so real logins were refused with 401 | The strict default check |
| Profile is a **scripted** chat | Exact, instant and free | A form (user preferred chat); an AI chat, which could misread an allergy |
| Male and female only in the calorie formula | The user's choice | "Prefer not to say" |
| Calories: Mifflin-St Jeor × activity, rounded to 50 | Published formula, fixed code | AI |
| Groceries: build a list, check it, save all at once | Voice and photo will reuse the same list | Saving one by one; parsing "1 kg rice 60" |
| Shelf life from our fixed list first, always marked approx. | Free, instant, same answer each time | Making people guess; asking AI for everything |
| Grocery names must match fully | "milk powder" must never get milk's two days | Partial matching |
| "Finished it" is separate from "Spoiled" | Only spoiled food is waste | Only editing the amount |
| No "Still good?" for meat and fish | They can be unsafe even if they look fine | Asking for every item |
| India time is a fixed +5:30 | Windows Python fails with `No time zone found with key Asia/Kolkata` | `ZoneInfo` |
| Salt, sugar, oil and similar are "kitchen basics", assumed to be at home | Keeps suggestions practical | Naming each one on the board |
| No AI request limits | 1,000 Sarvam credits are enough for the hackathon | Daily limits. Add them before real users |
| Build everything on localhost, then deploy | The user's choice on Dec 27 | Deploying after login |

## 4. Files

**Docs**

| File | What it is |
|---|---|
| `AGENTS.md` (`CLAUDE.md` points to it) | Binding rules: security, AI limits, Sarvam, tone |
| `docs/prd.md` | What and why |
| `docs/build-plan.md` | Feature list, progress, what to cut if late |
| `docs/data-model.md`, `docs/api-contracts.md` | Tables, endpoints and their rules |
| `docs/supabase-setup.md` | Click-by-click Supabase and Google setup |
| `.agents/artifacts/` | Private notes per feature, git-ignored. `practice/` holds the practice setup |

**Backend, `backend/`**

| File | What it does |
|---|---|
| `app/contracts.py` | The only source of request and response shapes |
| `app/main.py` | All endpoints and the shared error shape |
| `app/auth.py` | Checks logins, loads `backend/.env`, gives `User(id, token)` |
| `app/database.py` | `Database` and `SignedIn`, for use in endpoints |
| `app/kitchen.py` | Save, sort, edit, finish, throw and delete groceries. Copy this pattern |
| `app/groceries.py` | About 80 common groceries, with other names and shelf life |
| `app/calories.py`, `app/dates.py`, `app/errors.py` | Calorie formula, India's date, `ApiError` |
| `app/samples.py` | Made-up answers. Remove each part as it becomes real |
| `tests/conftest.py` | Stand-in for Supabase's login and database |
| `tests/test_*.py` | Contracts, login, profile, kitchen |
| `openapi.json` | Generated. Never edit by hand |

**Frontend, `frontend/src/`**

| File | What it does |
|---|---|
| `App.tsx` | Welcome, then the profile chat, then the app. Holds the profile and the unsaved grocery list |
| `auth/auth.ts` | The only file that uses Supabase |
| `api/client.ts` | The only file that calls FastAPI. Adds the login, and renews it once after a 401 |
| `api/types.ts` | Generated. Never edit by hand |
| `text/en.ts` | Every visible word |
| `screens/` | One file per screen |
| `profile/` | Chat questions, answer boxes and the answer list |
| `groceries/GroceryForm.tsx` | One grocery's details. Used for adding, fixing and changing |
| `groceries/KitchenItem.tsx` | One kitchen item and its buttons |
| `groceries/amounts.ts`, `dates.ts`, `useKnown.ts` | kg to g, date wording, known groceries |
| `readNumber.ts` | Reads "1,000" as a thousand and "1,5" as one and a half |

**Database, `supabase/`:** `migrations/0001` to `0003`, run in order. Never edit one that has been run; add a new number. `check_setup.sql` checks the setup.

## 5. Run and test

Windows PowerShell, from the project folder. Settings go in `backend/.env` and `frontend/.env.local`; the names are in the `.env.example` files. For a first install, see `README.md`.

Backend, in one terminal:

```powershell
cd backend
.venv\Scripts\python -m uvicorn app.main:app --reload
```

Frontend, in another:

```powershell
cd frontend
npm run dev
```

Open http://localhost:5173. In the Claude app, `.claude/launch.json` has preview servers named `backend` and `frontend`. That `backend` doesn't reload by itself, so restart it after changing Python code.

Checks:

```powershell
cd backend; .venv\Scripts\python -m pytest -q
cd ..\frontend; npm run lint; npm run build
```

After changing `contracts.py`, refresh `openapi.json` and `types.ts` with the two commands in `backend/README.md`.

**Practice setup:** a full copy of the app with a pretend login and database, at http://localhost:5174. Any email works with the password `right-password`. In Git Bash:

```bash
bash .agents/artifacts/practice/run.sh
```

It handles only profiles and groceries, and it allows some things real Postgres wouldn't. `db-rules.mjs` beside it runs the real migration files in a local Postgres. Copy it to an empty temporary folder, run `npm install @electric-sql/pglite` there, then `node db-rules.mjs <path to supabase/migrations>`.

**Errors you may meet**

| Message | Meaning |
|---|---|
| `Found another Vite dev process for this project` | Vite is already running. Use that one, or stop it |
| "You were signed out. Please sign in again." right after signing in | FastAPI refused the login. Its log says `Login refused: <reason>` |
| `SUPABASE_URL is missing. Add it to backend/.env` | Settings are missing |
| "Nanban can't reach the kitchen shelf right now..." (503 `app_busy`) | Supabase refused or couldn't be reached. The log says `Database problem: ...` with a code |
| `404 profile_missing` | Normal for a new person. The chat opens |

## 6. The user's preferences and constraints

**How to work**
- Follow the HumanLayer QRSPI steps for each feature: questions, research, structure, plan, then build. The user knows it from https://github.com/humanlayer/skills. Matt Pocock's skills (https://github.com/mattpocock/skills) may be used where they fit; writing tests first does.
- For each feature: research, ask the choices that matter with a recommended option, **explain the feature from first principles**, show the plan and files, then **wait for "build it"**.
- One feature at a time. Smallest change that works.
- **Ask before anything hard to undo.** Ask before every commit and push; an earlier yes doesn't carry over.
- Afterwards, say how to test it and what was not tested. Never claim something works without running it.

**How to talk**
- Simple words, short sections, step-by-step instructions. The user may be new to coding.
- The user often dictates, so words get misheard: "Seven" or "server products" is Sarvam, "super base" is Supabase, "bill plan" is build plan.

**Rules that matter most** (all are in `AGENTS.md`)
- Never put keys in chat, code, logs or commits. The user types passwords and keys themselves.
- AI suggests, fixed code decides: expiry, allergies, stock and all sums.
- No new framework, database or AI provider without asking.
- Phone first, large buttons, warm and slightly funny, never shaming.
- Two people share the repo. Stay inside the feature.

## 7. Next steps, in order

1. **Start feature 5, add by voice, with questions and research.** Don't build yet. The user was last asked whether to start this, and asked for this handoff instead, so confirm first. While planning:
   - Read https://docs.sarvam.ai for the current speech-to-text and chat APIs. `AGENTS.md` names `saaras:v4` (up to 30 seconds per request; stop recording at about 25) and `sarvam-105b`. Confirm both.
   - Reuse what exists: `DraftList` and `DraftItem` in `contracts.py`, and the list in `AddGroceries.tsx`. That screen currently saves everything as `added_by: 'typed'`, so voice items need `'voice'`.
   - Missing or unclear details must be highlighted through `check_fields`, never guessed silently.
   - Ask Sarvam for the shelf life of groceries not in `groceries.py`, as agreed. Mark it approx.
   - Check the audio length on the server too. Never store recordings. Retry bad AI output once, then show a clear message.
   - Errors to use: `nothing_heard`, `ai_failed` (502), `app_busy` (503).
2. **Ask the user to add `SARVAM_API_KEY`** to `backend/.env` before testing voice, then restart the backend.
3. Build feature 5 after approval. Test English, Tamil and Hindi with a real voice.
4. Offer to commit and push it. Check for keys first.
5. Feature 6: move `groceries.py` into the `ingredients` table with nutrition and allergens, keep `GET /v1/ingredients` the same, and link saved items.
6. Feature 7: dishes and nutrition. Match allergy words people typed ("prawns" is shellfish, "cashew" is tree nuts). If unsure, don't suggest the dish.
7. Features 8 to 14, in the order in `docs/build-plan.md`.
8. Feature 2, go online: Vercel for both parts, add the live address in Supabase and Google, publish the Google login, and test the mic and camera on a real phone.
9. Dec 29: try it with 2 or 3 bachelors, demo video, README, final submission by 6 PM.

If time runs short, cut in the order given in `docs/build-plan.md` section 7. Never cut voice, expiry, dishes, allergy checks, "I cooked this" or the budget screen.
