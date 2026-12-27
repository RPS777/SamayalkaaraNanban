# Handoff: Samayalkaara Nanban

Written on Dec 27, 2026, in the evening, after Home was built.
Read `AGENTS.md` first (its rules are binding), then this file, then `docs/build-plan.md`.

**In one line:** twelve features are built: login, profile, kitchen, language picker, ingredient list, voice groceries, dishes with nutrition, "I cooked this" with outside food, Cook with me, the budget, taste control, and Home with the sample kitchen, privacy page and account deletion. Adding by photo (12) was moved to the end by the user. The next is the Tamil screens (13, part 2) or going online (2): ask. **The user wants to see a summary and say yes before any code.**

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
| 13 | Languages | **Part 1 works:** a picker in Profile with English and Tamil. **Part 2, not built:** the Tamil screen words, `text/ta.ts`, near the end |
| 6 | Ingredient list | **Works.** 83 groceries in the real database. The user ran `0004` and `0005`, and saw a suggestion for "thakkali" |
| 5 | Voice groceries | **Works** with the real Sarvam. The user tried it in Tamil, found a bug, and it is fixed |
| 7 | Dishes and nutrition | **Works** with the real Sarvam and the practice database. Not yet tried in the real app |
| 8 | "I cooked this", undo, outside food, today's line, kitchen basics | **Works** with the real Sarvam and the practice database. The user ran `0006` on Dec 27 |
| 9 | Cook with me: spoken steps, commands, questions, timer | **Works** with the real Sarvam and the practice database. Not yet tried in the real app or on a phone. The user still has to choose the voices |
| 10 | Budget: this month, months, kinds, waste, monthly budget | **Works** in the practice setup. Not yet tried in the real app |
| 11 | Taste control: count, limit, remind or block, correct a label | **Works** with the real Sarvam and the practice database. Not yet tried in the real app |
| 14 | Home, sample kitchen, delete account, privacy page | **Works** in the practice setup. Not yet tried in the real app. The email address on the privacy page is still empty |
| 12 | Photo, last, if there is time | **Planned, not built.** Endpoints that exist return made-up answers from `backend/app/samples.py` |
| 2 | Go online | **Planned, not built.** Last, on purpose |

**Partial**
- With Tamil chosen, grocery names are in Tamil and everything else is in English. Profile says "Tamil screens are coming. You'll see English for now." The user chose this.
- The privacy page shows no email address until `CONTACT_EMAIL` in `screens/Privacy.tsx` is filled in. It says nothing about photos or Vercel yet: add those with features 12 and 2.
- "Start my own" removes meals cooked with samples. Real food used in those meals isn't put back.
- The timer only beeps while Nanban is open. One timer at a time.
- Outside food has no protein or fibre. Only today's meals can be added or undone.
- A packet with an unknown amount is named on the Cook screen as "Left out". Edit can't change its unit, so it must be deleted and added again.
- A spoken packet of something that is weighed, such as "1 packet milk", is highlighted but can be saved, because we don't know how much is in it.
- "Spoiled" removes everything left of an item. A part can't be thrown away.
- The unsaved grocery list survives changing screens and changing the language, but not an ordinary page refresh. The profile chat restarts if left halfway.
- 10 groceries have no nutrition numbers: curry leaves, buttermilk, poha, dosa batter, biscuits, noodles, jaggery, sambar powder, tea powder, coffee powder.

**Broken:** nothing known. Weak spot: Sarvam often misses the date in Hindi "एक्सपायरी डेट 30 दिसंबर है". The app leaves it empty and highlights it.

**Last checks, Dec 27:** pytest `782 passed`, lint and build exit 0. The build warns "Some chunks are larger than 500 kB after minification", which is harmless.

**Not tested**
- A real phone, a real iPhone, and the live site.
- Saving an item in the **real** app since the ingredient list was added. The practice setup does it correctly: "thakkali" shows as "Tomatoes". Ask the user to try it.
- Voice with more people, in noise, and Hindi from a real person.

**Waiting on the user or team**
- **Sarvam's dashboard, before recording other people:** set Settings > Workspace > Data policy to no retention, and turn off Settings > Organisation > General > Model training. Until then, Sarvam keeps the data indefinitely. The user was asked twice and hasn't confirmed.
- The team's check of the Tamil names, and of the numbers marked "(ours)", in `docs/ingredient-check.md`. `0005` has been run, so corrections go in a new numbered file.
- Someone who reads Hindi (nobody yet).
- 5 to 10 real food packets, a public email address for the privacy page, a Vercel account, an Android phone and an iPhone.
- Is the GitHub repo public, as the hackathon asks? Not checked.
- The Google app is in **Testing**, so only listed test users can expect to sign in.

**Git:** branch `main`, remote `RPS777/SamayalkaaraNanban`. The last pushed commit when this was written was `63fb1ce`, "Add groceries by voice with Sarvam". This version of the file came after it.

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
| The language is remembered on the phone, and the page reloads once when it changes | Much simpler than switching live. The unsaved list is kept, but only for the same person | Switching live |
| Tamil can be chosen before its screens exist | So Tamil grocery names can be tested early | "Coming soon", not tappable |
| Groundnut oil (peanuts) and gingelly oil (sesame) are their own groceries | They used to count as "Cooking oil", which hid two allergens. The user's choice | Only removing the two names |
| The ingredient list lives in the database, and its IDs never change | Saved items point to it. An item never has fewer allergens than its grocery | The old `groceries.py`, now deleted |
| Mixed or packaged foods have **unknown** allergens (`null`), never "none" | Bread, biscuits, noodles, sambar powder and dosa batter differ from packet to packet | Guessing |
| For voice, Sarvam only lists what it heard. Our code finds each price and date **in the words** | It made up prices and dates, tied them to the wrong grocery, and listed one twice, whatever the instructions said | Trusting the AI's own matching; asking it to copy each item's stretch of speech, which made things worse |
| Fields Sarvam may leave out have defaults in our shape | When it had to write every empty field, it sometimes printed blank space until it was cut off | Making every field required; `json_object` mode, which failed our shape almost every time |
| India time is a fixed +5:30 | Windows Python fails with `No time zone found with key Asia/Kolkata` | `ZoneInfo` |

### Approved for the features still to build

| Feature | Decision and why | Rejected |
|---|---|---|
| All | Plan every feature first, then build one by one. The user's choice | Plan and build each in turn |
| 13 Languages | Everyday style. Tamil first, Hindi hidden until checked. Sign-in and the first chat stay in English | A language button before sign-in; formal wording; all 11 languages now |
| 7 Dishes | 9 kitchen basics are assumed at home (`is_staple`): salt, sugar, oil, mustard seeds, cumin, turmeric, chilli powder, coriander powder, pepper. They are still checked for allergies | Asking about each one |
| 8 Basics | The user's own design: a list apart from the main groceries, at home or finished, never measured. Buying one again adds its price to the budget. "Missing something?" on Cook changes the same list | Taking basics out of stock when cooking (Claude's suggestion) |
| 7 Dishes | People allergic to peanuts, sesame, soy or mustard get a reminder to use an oil that is safe for them, because we only assume which oil is at home. Promised to the user | Saying nothing |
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

**Nutrition rules:** fibre is part of carbs. Protein + carbs + fat is at most 100 g, and fibre no more than carbs. The 20% calorie rule allows a small gap for foods with very few calories. Numbers come from USDA FoodData Central (public domain), not the Indian Food Composition Tables 2017, whose copyright notice forbids it.

**Decided by the user on Dec 27:** fibre counts as 2 kcal a gram, not 4, in the 20% rule. And the Cook screen says what was left out because its weight is unknown.

**Changed while building 7, because of what we measured:** Sarvam picks foods by exact name, not by number. Dish names are translated by the chat model, and steps by Translate. See `docs/sarvam-tests.md`.

## 4. Sarvam facts, checked in its docs on Dec 27

The base address is `https://api.sarvam.ai`. The key goes in the header `api-subscription-key`, only from the backend. Check https://docs.sarvam.ai again before using each one.

| Job | Call | Notes |
|---|---|---|
| Speech to text | `POST /speech-to-text`, `saaras:v4` | **Used.** Up to 30 s, about 0.5 s to answer. WebM and MP4 accepted. `language_code=unknown` detects the language. `keyterms` (up to 50 words) isn't used yet. ₹0.49 a minute |
| Chat | `POST /v2/chat/completions`, `sarvam-105b` | **Used,** through `sarvam.ask()`. Usually under 1 s. `response_format` with `json_schema` and `strict: true`. Send `reasoning_effort: "none"`, because `null` rambled. Always set `max_tokens`. **60 requests a minute for the whole app.** Its price is introductory until the end of 2026 |
| Translate | `POST /translate`, `mayura:v1` | `modern-colloquial` mode, 1,000 characters a request, ₹2 per 1,000 |
| Text to speech | `POST /text-to-speech`, `bulbul:v4-flash` | Worked in a small test, 1 to 4 s. Name the model, or v3 is used. Returns base64 in `audios[0]`. Voices belong to one language. ₹2 per 1,000 characters |
| Decisions | `POST /v2/systemone`, `sarvam-prism` | Probabilities, no text |
| Labels | `POST /doc-ai/v1/job/extract` | A job: ask `/status`, then `/results`. Basic mode ₹1 a page. HEIC isn't listed as accepted |

Errors: 402 no credits, 429 too many, 503 overloaded, all shown as our `app_busy`. A bad key gives 403, but 401 on `/doc-ai/v1`. Only 500 and 502 are tried once more. Measured results are in `docs/sarvam-tests.md`.

## 5. Files

**Docs**

| File | What it is |
|---|---|
| `AGENTS.md` (`CLAUDE.md` points to it) | Binding rules: security, AI limits, nutrition, Sarvam, tone |
| `docs/prd.md` | What and why |
| `docs/build-plan.md` | Feature list, **build order**, database files, what to cut if late |
| `docs/data-model.md`, `docs/api-contracts.md` | Tables, endpoints and their rules. "Planned changes" sections list what isn't built |
| `docs/sarvam-tests.md` | What we measured with the real Sarvam, and what we learned. Add a section for each feature |
| `docs/ingredient-check.md` | The 83 groceries, for the team to check |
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
| `app/sarvam.py` | **The only file that calls Sarvam.** `speech_to_text()`, and `ask(instructions, data, shape, max_tokens)`, which gives a checked Pydantic answer and retries once. Dishes should use `ask()` |
| `app/spoken.py` | Turns speech into a list to check: units, prices, dates, and `match_to_words()`, which ties each price and date to its grocery |
| `app/ingredients.py` | Reads the ingredient list from the database, remembers it for 10 minutes, and finds a grocery by its full name in any language. `ALLERGY_WORDS` says which allergen a typed word means |
| `app/safety.py` | **What a person may eat.** Diet, allergies, foods to avoid, and food words in steps. The rules for dishes live only here |
| `app/nutrition.py` | The Nutrition Checker: sums, impossible numbers, most grams on a plate |
| `app/dishes.py` | Suggests, checks, saves, translates and shows dishes. `Cook` holds one person's rules and usable stock, `take()` picks which items to use |
| `app/taste.py` | Prism's sweet or spicy label, the count, and nudge or block |
| `app/budget.py` | Puts the months together from the database's totals, and decides the budget warning |
| `app/ask.py` | Cook with me: the command words, questions and their checks, and the hand-written safety sentences. Voices are in `sarvam.py`, `VOICES` |
| `app/meals.py` | "I cooked this", undo, outside food and today's totals. The stock changes happen in the database functions of `0006` |
| `app/calories.py`, `app/dates.py`, `app/errors.py` | Calorie formula, India's date, `ApiError` |
| `app/sample_kitchen.py` | The pretend groceries, meals and spending, chosen by the diet and allergy rules |
| `app/samples.py` | Made-up answers for what isn't built. Remove each part as it becomes real |
| `tests/conftest.py` | Stand-ins for Supabase and Sarvam. Tests never use the internet or the real key |
| `tests/pretend_database.py` | `cook_meal` and `undo_meal` in Python, for the tests and the practice setup. Keep it the same as `0006` |
| `tests/test_*.py` | Tests for contracts, login, profile, kitchen, voice, and the 83 rows in `0005` |
| `openapi.json` | Generated. Never edit by hand |

**Frontend, `frontend/src/`**

| File | What it does |
|---|---|
| `App.tsx` | Welcome, then the profile chat, then the app. Holds the profile and the unsaved grocery list |
| `auth/auth.ts` | The only file that uses Supabase |
| `api/client.ts` | The only file that calls FastAPI. Renews the login once after a 401. Gives up after 10 seconds, or 60 for uploads |
| `api/types.ts` | Generated. Never edit by hand |
| `text/en.ts` | Every visible word, in English |
| `text/index.ts` | Picks the words for the chosen language. Screens import from here: `import { words as en } from '../text'`. To add Tamil, make `ta.ts` and add it to `ready` |
| `voice/useRecorder.ts`, `voice/MicButton.tsx` | Records up to 25 seconds, and the mic button with its messages. Reuse for the spoken dish wish |
| `screens/` | One file per screen |
| `profile/` | Chat questions, answer boxes and the answer list |
| `groceries/GroceryForm.tsx`, `KitchenItem.tsx` | One grocery's details, and one kitchen item with its buttons |
| `groceries/amounts.ts`, `dates.ts`, `useKnown.ts`, `keepList.ts` | kg to g, date wording, known groceries and their names, and keeping the list through a language change |
| `groceries/Basics.tsx` | The kitchen basics list |
| `cook/CookedCheck.tsx`, `cook/OutsideFood.tsx` | The check screen before saving a cooked dish, and food eaten outside |
| `cook/taste.ts`, `cook/EnoughToday.tsx`, `cook/TastePicker.tsx`, `profile/TasteSettings.tsx` | The friendly lines, the message at the limit, correcting a label, and the settings |
| `budget/BudgetBox.tsx`, `budget/MonthBars.tsx` | The monthly budget with its warning, and the bars, drawn without a chart library |
| `profile/changeProfile.ts` | Saves a few profile answers and keeps the rest. Use it for any small profile change |
| `screens/CookWithMe.tsx`, `cook/AskNanban.tsx`, `cook/Timer.tsx` | One step at a time, the mic and questions, and the timer |
| `cook/sound.ts`, `cook/useStepSound.ts`, `cook/useAwake.ts` | The one sound player and the beep, fetching and playing steps, and keeping the screen on |
| `components/TodayLine.tsx` | Calories eaten and left, and today's meals with Undo. On Home and Cook |
| `home/`, `components/cups.ts` | Use soon with the dabba, the sample offer, the label on every screen, and the last idea |
| `profile/DeleteAccount.tsx`, `screens/Privacy.tsx` | Deleting everything, and the page that opens without signing in |
| `cook/inWords.ts` | A dish's amounts, prices and notes in words |
| `readNumber.ts` | Reads "1,000" as a thousand and "1,5" as one and a half |

**Database, `supabase/migrations/`,** the first five are run in the real project. Never edit those. **`0006` is waiting for the user to run it.** The next is `0007`.

| File | What it does |
|---|---|
| `0001_initial_schema.sql` | Tables, row rules, `cook_dish()`, budget totals |
| `0002_outside_food_estimate.sql`, `0003_delete_account.sql` | Marks estimated calories, and `delete_my_account()` |
| `0004_columns_for_all_features.sql` | Columns for features 6, 7, 10, 11, 12 and 14. For dishes: `dishes.translations` |
| `0005_ingredient_rows.sql` | The 83 groceries, one line each |
| `0006_cooking_and_basics.sql` | `finished_basics`, `cook_meal()` (replaces `cook_dish`), `undo_meal()`, outside spending, `clear_sample_kitchen()` |

`supabase/check_setup.sql` changes nothing. It should show 11 rows of PASS.

## 6. Run and test

Windows PowerShell, from the project folder. Settings go in `backend/.env` and `frontend/.env.local`; the names are in the `.env.example` files. For a first install, see `README.md`.

Backend, in one terminal. It picks up code changes by itself:

```powershell
backend\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --port 8000 --reload --reload-dir backend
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

It handles only profiles, groceries, the ingredient list, dishes and meals, and it allows some things real Postgres wouldn't. Its Sarvam key is empty.
To use the real Sarvam with the pretend database, run `run-real-sarvam.sh` from the same folder. That costs a little credit.

**Measuring voice** with the real Sarvam, from the project folder. It costs a little credit, and two runs within a minute hit the 60 a minute limit:

```powershell
backend\.venv\Scripts\python .agents/artifacts/practice/measure-voice.py all
```

`measure-voice-new-sentences.py x` does the same with 7 other sentences. Run both after changing `spoken.py`, and don't tune on the second set.

**Measuring dishes:** `measure-dishes.py tune` or `new`, then a language such as `ta-IN`. Don't tune on `new`. `person.py` makes someone with an empty kitchen. `check-samples.py` and `check-samples.mjs` try the sample rows in a real Postgres. `seed.py` fills the running practice kitchen, and `seed-budget.py` adds six months of spending. `measure-taste.py` compares Prism with labels written by hand. `measure-outside.py` tries calorie guesses for outside food. `measure-ask.py` and `measure-spoken-ask.py` try questions and spoken commands, and `make-voices.py` makes voice samples.

**Database rules:** `.agents/artifacts/practice/db-rules.mjs` runs the real migration files in a local Postgres. Copy it to an empty temporary folder, run `npm install @electric-sql/pglite` there, then `node db-rules.mjs <path to supabase/migrations>`. Try every new migration this way before the user runs it. `check-0006.mjs` and `check-0004-0005.mjs`, in the same folder, show how to test one against data saved earlier.

**Errors you may meet**

| Message | Meaning |
|---|---|
| `Found another Vite dev process for this project` | Vite is already running. Use that one, or stop it |
| "You were signed out. Please sign in again." right after signing in | FastAPI refused the login. Its log says `Login refused: <reason>` |
| `SUPABASE_URL is missing. Add it to backend/.env` | Settings are missing |
| "Nanban can't reach the kitchen shelf right now..." (503 `app_busy`) | Supabase refused or couldn't be reached. The log says `Database problem: ...` with a code |
| A blank page | The screen crashed. It happened when the frontend was newer than the running backend. Check http://localhost:8000/openapi.json, and restart the backend |
| `SARVAM_API_KEY is missing. Add it to backend/.env` | In the backend log. The person sees "My ears are busy right now" |
| `Sarvam /v2/chat/completions: 429` | Over 60 requests in a minute. Wait a minute |
| `Sarvam answered in the wrong shape` | It is asked once more by itself. Twice in a row gives 502 `ai_failed` |
| `404 profile_missing` | Normal for a new person. The chat opens |
| `gh: command not found` | The GitHub command line tool isn't installed. Plain `git` works |

## 7. The user's preferences and constraints

**How to work**
- Planning follows the HumanLayer QRSPI steps (https://github.com/humanlayer/skills) and is finished. Write tests first where a plan says so.
- One feature at a time. Smallest change that works.
- **The rhythm so far:** ask "Shall I prepare the summary?", give a summary with steps, files and decisions, wait for "Start", build, test, report, then ask to commit and push.
- End with one clear yes or no question. The user often answers in two or three words, such as "Commit and push".
- **Ask before anything hard to undo.** Ask before every commit and push; an earlier yes doesn't carry over.
- If something changes an earlier plan, note it and ask. Don't change it silently.
- Afterwards, say how to test it and what was not tested. Never claim something works without running it.
- Offer choices with a recommended option. The user reads them and often picks differently, so follow the answer, not the recommendation.

**How to talk**
- Simple words, short sections, step-by-step instructions. Explain a new feature from first principles. The user may be new to coding.
- When something is wrong, the user sends a screenshot. Reproduce it with the exact words first, then fix it and make it a test.
- The user runs commands in the Terminal panel of the Claude app. Give each command its own block.
- The user often dictates, so words get misheard: "Seven" or "server products" is Sarvam, "super base" is Supabase, "bill plan" is build plan, "Anthropic" was once anjarai petti.

**Rules that matter most** (all are in `AGENTS.md`)
- Never put keys in chat, code, logs or commits. The user types passwords and keys themselves.
- AI suggests, fixed code decides: expiry, allergies, stock and all sums.
- No new framework, database or AI provider without asking.
- Phone first, large buttons, warm and slightly funny, never shaming.
- Two people share the repo. Stay inside the feature.

## 8. Next steps, in order

1. **The user chooses the voices** (`.agents/artifacts/cook-with-me/voices/listen.html`), and a Tamil reader checks the three sentences in `backend/app/ask.py`.
2. **Ask the user to try dishes, "I cooked this", basics, Cook with me, the budget, taste control and Home in the real app,** and to have a few Tamil recipes read.
3. **Prepare the next summary, show it, and wait for a yes.** Suggested order: go online, then Tamil screens, then photo.
4. **Put the public email address** in `screens/Privacy.tsx`, once the user gives it.
5. **Tamil screens,** checked by the team, with the Tamil word for DELETE. Then Hindi, hidden until checked.
6. **Go online (2),** then fix what real phones show. The mic and camera can't be tried on a phone before this, because they need https.
7. **Dec 29:** try it with 2 or 3 bachelors, demo video, README, final submission by 6 PM.
8. **After submitting:** open the app every few days until judging ends, because free Supabase projects pause after about 7 quiet days. Check the Sarvam balance daily.

After each feature: run the checks, say how to test it, then offer to commit and push. The hackathon gives points for daily commits.

**Time is the biggest risk.** Going online, the Tamil screens and photo are left, and the freeze is Dec 28 at 10 PM. If it runs short, drop photo first. Never cut voice, expiry, dishes, allergy checks, "I cooked this" or the budget screen.
