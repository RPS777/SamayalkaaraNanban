# Handoff: Samayalkaara Nanban

Written Dec 27, 2026, after all planning was finished and before building the remaining features.
Read `AGENTS.md` first (its rules are binding), then this file, then `docs/build-plan.md`.

**In one line:** login, profile and kitchen work. The other 11 features are planned and approved, but not built. The user said **"Don't start building"**, so wait for their go-ahead.

## 1. Goal

**What:** a mobile-friendly web app, "Nanban", a cooking friend. It tracks groceries, expiry, spending and calories, suggests dishes from what is already at home, and guides cooking by voice.

**For whom:** bachelors in India who live away from home, cook for one, and have little money and a small kitchen. When in doubt, think as a customer, not as a hackathon judge. The user asked for this.

**Why now:** the Sarvam AI Year-End Hackathon, track **Save More Money**.

| When (India time) | What |
|---|---|
| Dec 28, 10 PM | Feature freeze |
| Dec 29, 6 PM | Our own deadline for submitting |
| Dec 30, 12 AM | Submissions close |

**Done means:**
- The full loop works: add groceries, see expiry, get a dish, cook it, and stock, calories and budget update.
- It is online and works on a real phone. A new customer, or a judge, can try a sample kitchen.
- Sarvam is really used in code: speech to text, chat, translation, text to speech, label reading and Prism.
- English and Tamil screens work. Hindi appears only after someone who reads it has checked it.
- README, a two-minute demo video and the final submission (steps are on Discord) are finished.

A single feature is done when it meets `docs/build-plan.md` section 9.

## 2. Current state

| # | Feature | State |
|---|---|---|
| 1 | Login | **Works** with real Google sign-in. The judges' email and password account has not been confirmed |
| 3 | Profile, as a chat | **Works.** A real profile was saved |
| 4 | Kitchen, with typed groceries | **Works.** Real saves and one "Spoiled" went through. Change, Finished it, Delete and "Still good?" were tested only with the practice setup |
| 5 to 14 | Voice, ingredients, dishes, "I cooked this", cook with me, budget, taste, photo, languages, home | **Planned, not built.** Endpoints that exist return made-up answers from `backend/app/samples.py` |
| 2 | Go online | **Planned, not built.** Last, on purpose |

**Partial**
- Home shows only a status card ("Nanban's kitchen is open."). Cook and Budget say "Coming soon."
- `DELETE /v1/account` answers 204 but **deletes nothing yet**.
- **Voice groceries (5) are built.** A spoken packet of something weighed, such as milk, is highlighted but can be saved. In feature 7, treat an item whose `unit_label` differs from its grocery's as having unknown grams.
- **The ingredient list (6) is built.** The user ran `0004` and `0005` on Dec 27, and suggestions work in the real app. The Tamil names in `docs/ingredient-check.md` still need the team's check.
- "Spoiled" removes everything left of an item. A part can't be thrown away.
- The unsaved grocery list survives changing screens, but not a page refresh. The profile chat restarts if left halfway.
- Profile has a language picker (English and Tamil), tested with the practice setup only. Screens stay in English until `text/ta.ts` exists.

**Broken:** nothing known.

**Last checks, Dec 27:** pytest `105 passed`, lint and build exit 0. The build warns "Some chunks are larger than 500 kB after minification", which is harmless.

**Not tested:** a real phone, the live site, real voices with Sarvam, Tamil and Hindi screens. A few Kitchen messages were reworded after the last browser test.

**Waiting on the user or team**
- **Sarvam's dashboard, before recording real people:** the account owner should set Settings > Workspace > Data policy to no retention, and turn off Settings > Organisation > General > Model training. Until a period is set, Sarvam keeps the data indefinitely. Not confirmed yet.
- More real voices for voice groceries. One person tried it in Tamil on Dec 27. The mistakes found are fixed.
- The team's check of the Tamil names in `docs/ingredient-check.md`. `0005` has been run, so corrections go in a new numbered file.
- The shelf life numbers marked "ours" in `docs/ingredient-check.md` are our own guesses and need a check.
- Someone to check Tamil names and screens (the team can), and someone who reads Hindi (nobody yet).
- 5 to 10 real food packets, a public email address for the privacy page, a Vercel account, an Android phone and an iPhone.
- Is the GitHub repo public, as the hackathon asks? Not checked.
- The Google app is in **Testing**, so only listed test users can expect to sign in.

**Git:** branch `main`, remote `RPS777/SamayalkaaraNanban`. The last pushed commit when this was written was `615af92`, docs only. This version of the file came after it.

## 3. Key decisions, and what we rejected

### Already built

| Decision | Why | Rejected |
|---|---|---|
| React + Vite, FastAPI, Supabase | The user's choice. Simple, and one database with login included | Next.js |
| No ORM: `postgrest` with the user's token on every query | Supabase's row rules then keep users apart | An ORM; the secret (service role) key, which skips those rules; the full `supabase` package |
| FastAPI checks logins with Supabase's public keys (ES256) | Fast, and needs no secret | Asking Supabase on every request |
| Google is the main login. Email only for the judges' account | Supabase's built-in email reaches only the project's team | Email sign-up |
| Login doesn't check `iat` (when it was made) | The user's computer clock was about 12 s slow, so real logins got 401 | The strict default check |
| Profile is a **scripted** chat | Exact, instant and free | A form; an AI chat, which could misread an allergy |
| Calories: Mifflin-St Jeor × activity, rounded to 50. Male and female only | Published formula, fixed code. The user's choice | AI; "Prefer not to say" |
| Groceries: build a list, check it, save all at once | Voice and photo reuse the same list | Saving one by one; parsing "1 kg rice 60" |
| Shelf life from our fixed list, always marked approx. | Free, instant, same answer each time | Making people guess; asking AI for everything |
| Grocery names must match fully | "milk powder" must never get milk's two days | Partial matching |
| "Finished it" is separate from "Spoiled". No "Still good?" for meat and fish | Only spoiled food is waste. Meat can be unsafe even if it looks fine | Only editing the amount; asking for every item |
| India time is a fixed +5:30 | Windows Python fails with `No time zone found with key Asia/Kolkata` | `ZoneInfo` |

### Approved for the features still to build

| Feature | Decision and why | Rejected |
|---|---|---|
| All | Plan every feature first, then build one by one. The user's choice | Plan and build each in turn |
| 13 Languages | Chosen only in Profile. The page reloads once. Everyday style. Tamil first, Hindi hidden until checked | A language button before sign-in; formal wording; all 11 languages now |
| 6 Ingredients | One fixed ID per grocery, with names in English, Tamil and Hindi, so any name finds shelf life and allergens. 83 groceries: groundnut oil (peanuts) and gingelly oil (sesame) are separate from cooking oil, the user's choice. **In feature 7,** people allergic to peanuts, sesame, soy or mustard get a reminder to use an oil that is safe for them, because we only assume which oil is at home | Adding 20 more groceries for allergies. People type any allergy instead |
| 6 Ingredients | Nutrition from USDA FoodData Central, which is public domain. No trusted number: leave it empty | Indian Food Composition Tables 2017, whose copyright notice forbids product use without permission |
| 6 Ingredients | 9 kitchen basics assumed at home, like a masala dabba (anjarai petti): salt, sugar, oil, mustard seeds, cumin, turmeric, chilli powder, coriander powder, pepper | Asking about each one |
| 5 Voice | Sarvam writes down what was said. Our code converts units, prices and dates. A missing amount must be fixed before Save. A price means the total | Letting AI do sums; saving incomplete items |
| 5 Voice | Names appear in the language chosen in the profile, whatever was spoken | Always English |
| 7 Dishes | Remove forbidden food **before** asking Sarvam, then check every dish again, steps included | Trusting the AI with allergies |
| 7 Dishes | Recipes are written and checked in English, then translated. A word check in Tamil or Hindi can miss endings. Steps are translated when a dish is opened, about ₹1 each | Writing directly in Tamil or Hindi; translating every recipe |
| 7 Dishes | Starts with a button. At most one of three dishes needs shopping. No-date items allowed, except meat and fish. Over-calorie dishes shown with a note | Automatic suggestions; hiding dishes |
| 8 Cooked | Check screen, Undo until midnight, bought items on the same screen, calories follow the amounts really used | Saving at once; no undo |
| 9 Cook with me | Big Next and Repeat, tap-to-talk, free questions, a timer. `bulbul:v4-flash`, male voice, MP3 | Always listening |
| 10 Budget | Groceries and outside food (optional price), one budget for both, a line at 80% and when over | "Money saved", dropped by the user; a chart library |
| 11 Taste | Sarvam Prism labels sweet or spicy, and the person can correct it. They choose what is counted. Block is firm until tomorrow, but Profile can change it | One fixed rule for everyone |
| 12 Photo | We keep no photo. Sarvam does for a while (its docs say 8 or 45 days) and offers no delete, so people are told first | Keeping photos for a week |
| 12 Photo | "May contain nuts" shows a warning and doesn't block. The user's choice, and an exception in `AGENTS.md` | Treating it as an allergen |
| 14 Home | The big button is the mic. Every new customer can try a labelled sample kitchen, then clear it | Sample data only for judges |
| 2 Go online | Last, after localhost works. No daily AI limit. Every push to `main` goes live | Going online early; 60 AI uses a day |

**Nutrition rules changed on Dec 27:** fibre is part of carbs. Check protein + carbs + fat up to 100 g, and fibre no more than carbs. The old rule counted fibre twice and would have rejected urad dal. The 20% calorie rule allows a small gap for foods with very few calories.

## 4. Sarvam facts, checked in its docs on Dec 27

The base address is `https://api.sarvam.ai`. The key goes in the header `api-subscription-key`, only from the backend. Check https://docs.sarvam.ai again before using each one.

| Job | Call | Notes |
|---|---|---|
| Speech to text | `POST /speech-to-text`, `saaras:v4` | Up to 30 s. WebM and MP4 accepted. `language_code=unknown` detects the language. `keyterms` takes up to 50 words. ₹0.49 a minute |
| Chat | `POST /v2/chat/completions`, `sarvam-105b` | `response_format` with `json_schema` and `strict: true`. Send `reasoning_effort: "none"`. With `null` it once rambled until it was cut off. Always set `max_tokens` |
| Translate | `POST /translate`, `mayura:v1` | `modern-colloquial` mode, 1,000 characters a request, ₹2 per 1,000 |
| Text to speech | `POST /text-to-speech`, `bulbul:v4-flash` | Name the model, or v3 is used. Returns base64. Voices belong to one language. ₹2 per 1,000 characters |
| Decisions | `POST /v2/systemone`, `sarvam-prism` | Probabilities, no text |
| Labels | `POST /doc-ai/v1/job/extract` | A job: ask `/status`, then `/results`. Basic mode ₹1 a page. HEIC isn't listed as accepted |

Errors: 402 no credits, 429 too many, 503 overloaded, all shown as our `app_busy`. A bad key gives 403, but 401 on `/doc-ai/v1`. Reply times and Tamil accuracy are unknown until tested with the key.

## 5. Files

**Docs**

| File | What it is |
|---|---|
| `AGENTS.md` (`CLAUDE.md` points to it) | Binding rules: security, AI limits, nutrition, Sarvam, tone |
| `docs/prd.md` | What and why |
| `docs/build-plan.md` | Feature list, **build order**, database files, what to cut if late |
| `docs/data-model.md`, `docs/api-contracts.md` | Tables, endpoints and their rules. "Planned changes" sections list what isn't built |
| `docs/supabase-setup.md` | Click-by-click Supabase and Google setup |
| `.agents/artifacts/<feature>/` | Questions, research and plan for each feature. **Git-ignored, so only on this computer** |
| `.agents/artifacts/changes-for-the-end.md` | How later plans changed earlier ones. All applied |
| `.agents/artifacts/practice/` | The practice setup, see section 6 |

Plan folders: `languages`, `ingredients`, `voice`, `dishes`, `cooked`, `cook-with-me`, `budget`, `taste`, `photo`, `home`, `go-online`. The plan itself is always `03-design-and-structure-<folder>.md`.

**Backend, `backend/`**

| File | What it does |
|---|---|
| `app/contracts.py` | The only source of request and response shapes |
| `app/main.py` | All endpoints and the shared error shape |
| `app/auth.py` | Checks logins, loads `backend/.env`, gives `User(id, token)` |
| `app/database.py` | `Database` and `SignedIn`, for use in endpoints |
| `app/kitchen.py` | Save, sort, edit, finish, throw and delete groceries. Copy this pattern |
| `app/sarvam.py`, `app/spoken.py` | The only file that calls Sarvam, and the rules that turn speech into a list to check |
| `app/ingredients.py` | Reads the ingredient list from the database, finds a grocery by name in any language, and holds the allergy word list for feature 7 |
| `app/calories.py`, `app/dates.py`, `app/errors.py` | Calorie formula, India's date, `ApiError` |
| `app/samples.py` | Made-up answers. Remove each part as it becomes real |
| `tests/conftest.py`, `tests/test_*.py` | Stand-in for Supabase, and tests for contracts, login, profile and kitchen |
| `openapi.json` | Generated. Never edit by hand |

**Frontend, `frontend/src/`**

| File | What it does |
|---|---|
| `App.tsx` | Welcome, then the profile chat, then the app. Holds the profile and the unsaved grocery list |
| `auth/auth.ts` | The only file that uses Supabase |
| `api/client.ts` | The only file that calls FastAPI. Renews the login once after a 401. Gives up after 10 seconds, or 60 for uploads |
| `api/types.ts` | Generated. Never edit by hand |
| `text/en.ts` | Every visible word |
| `screens/` | One file per screen |
| `profile/` | Chat questions, answer boxes and the answer list |
| `groceries/GroceryForm.tsx`, `KitchenItem.tsx` | One grocery's details, and one kitchen item with its buttons |
| `groceries/amounts.ts`, `dates.ts`, `useKnown.ts` | kg to g, date wording, known groceries |
| `readNumber.ts` | Reads "1,000" as a thousand and "1,5" as one and a half |

**Database, `supabase/`:** `migrations/0001_initial_schema.sql`, `0002_outside_food_estimate.sql`, `0003_delete_account.sql`, run in order. Never edit one that has been run. `check_setup.sql` checks the setup and changes nothing.

## 6. Run and test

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

Checks, each starting from the project folder:

```powershell
cd backend; .venv\Scripts\python -m pytest -q
```

```powershell
cd frontend; npm run lint; npm run build
```

After changing `contracts.py`, refresh `openapi.json` and `types.ts` with the two commands in `backend/README.md`.

**Practice setup:** a full copy of the app with a pretend login and database, at http://localhost:5174. Any email works. The pretend password is in the first line of `run.sh`. In Git Bash:

```bash
bash .agents/artifacts/practice/run.sh
```

It handles only profiles and groceries, and it allows some things real Postgres wouldn't.

**Database rules:** `.agents/artifacts/practice/db-rules.mjs` runs the real migration files in a local Postgres. Copy it to an empty temporary folder, run `npm install @electric-sql/pglite` there, then `node db-rules.mjs <path to supabase/migrations>`. Try every new migration this way before the user runs it.

**Errors you may meet**

| Message | Meaning |
|---|---|
| `Found another Vite dev process for this project` | Vite is already running. Use that one, or stop it |
| "You were signed out. Please sign in again." right after signing in | FastAPI refused the login. Its log says `Login refused: <reason>` |
| `SUPABASE_URL is missing. Add it to backend/.env` | Settings are missing |
| "Nanban can't reach the kitchen shelf right now..." (503 `app_busy`) | Supabase refused or couldn't be reached. The log says `Database problem: ...` with a code |
| `404 profile_missing` | Normal for a new person. The chat opens |
| `gh: command not found` | The GitHub command line tool isn't installed. Plain `git` works |

## 7. The user's preferences and constraints

**How to work**
- Planning follows the HumanLayer QRSPI steps (https://github.com/humanlayer/skills) and is finished. Write tests first where a plan says so.
- One feature at a time. Smallest change that works.
- **Ask before anything hard to undo.** Ask before every commit and push; an earlier yes doesn't carry over.
- If something changes an earlier plan, note it and ask. Don't change it silently.
- Afterwards, say how to test it and what was not tested. Never claim something works without running it.
- Offer choices with a recommended option. The user reads them and often picks differently, so follow the answer, not the recommendation.

**How to talk**
- Simple words, short sections, step-by-step instructions. Explain a new feature from first principles. The user may be new to coding.
- The user often dictates, so words get misheard: "Seven" or "server products" is Sarvam, "super base" is Supabase, "bill plan" is build plan, "Anthropic" was once anjarai petti.

**Rules that matter most** (all are in `AGENTS.md`)
- Never put keys in chat, code, logs or commits. The user types passwords and keys themselves.
- AI suggests, fixed code decides: expiry, allergies, stock and all sums.
- No new framework, database or AI provider without asking.
- Phone first, large buttons, warm and slightly funny, never shaming.
- Two people share the repo. Stay inside the feature.

## 8. Next steps, in order

1. Done on Dec 27: the user said yes to building. Still ask before starting each feature.
2. **Language picker: built.** Choosing Tamil is saved now, with a note that Tamil screens are coming (the user's choice). Next is step 3.
3. **Ingredient list (6): built,** and in the real database. Corrections to names or numbers go in a new numbered file.
4. `SARVAM_API_KEY`: added, and it works.
5. **Voice (5): built.** Every later Sarvam feature uses `backend/app/sarvam.py`. Results are in `docs/sarvam-tests.md`. Our code finds every price and date in the words itself, because the AI makes some up or gives them to the wrong item. Expect the same in dishes. Chat allows 60 requests a minute for the whole app.
6. **Dishes and nutrition (7).** `backend/app/safety.py` is the most important file to test.
7. **"I cooked this" and outside food (8).** The user runs migration `0006` before testing.
8. **Cook with me (9),** then **budget (10),** **taste (11),** **photo (12),** and **home, privacy, delete account and sample kitchen (14).**
9. **Tamil screens,** checked by the team. Then Hindi, hidden until checked.
10. **Go online (2),** then fix what real phones show. The mic and camera can't be tried on a phone before this, because they need https.
11. **Dec 29:** try it with 2 or 3 bachelors, demo video, README, final submission by 6 PM.
12. **After submitting:** open the app every few days until judging ends, because free Supabase projects pause after about 7 quiet days. Check the Sarvam balance daily.

After each feature: run the checks, say how to test it, then offer to commit and push. The hackathon gives points for daily commits.

**Time is the biggest risk.** If it runs short, drop photo first, then free questions while cooking. Never cut voice, expiry, dishes, allergy checks, "I cooked this" or the budget screen.
