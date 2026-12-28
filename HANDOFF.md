# Handoff: Samayalkaara Nanban

Written on Dec 28, 2026, around noon, after Nanban the character went online.
Read `AGENTS.md` first (its rules are binding), then this file, then `docs/build-plan.md`.

**In one line:** all planned features are built and online at https://nanban-sepia.vercel.app, and every push to `main` changes it. A new person now sets up their profile by **talking to Nanban**, a character who asks questions and listens without any tapping. He appears **only there**: the user decided on Dec 28 not to add him to Cook with me or other screens. Photo (12) was dropped on Dec 27. What is left: trying it on real phones, a few design improvements, and submitting. **Start with section 8, step 1.** **The user wants to see a summary and say yes before any code.**

**New name, Dec 28: the app is now called Anjaraipetti** (the spice box). Nanban is still the character's name. An animation plays over the app: the box spins, everything flies out and falls back in, and Nanban catches it. The full one (6 seconds) plays when the app is opened and after signing out. A short one without Nanban (2 seconds) plays after a refresh and after signing in. `intro/when.ts` decides. Never on a Cook with me page, on the privacy page, or when the app reloads itself for a new language. A tap or key skips it, and phones set to reduce motion don't get it. The files are `frontend/src/intro/` (`scene.ts` moves everything, `box.ts` is also the logo). Not changed: the web address, the Google sign-in name, the repo, and what Nanban says aloud in `backend/app/lines.py`, where two messages (18 and over, privacy) still call the app Nanban. The demo pages are in `.agents/artifacts/logo/`.

**Redesign, Dec 28 afternoon:** Cook, the recipe page, Profile, Kitchen, Add groceries, Budget and Home have a new look, from the user's review notes. New screens use the `card` style in `index.css`, one large orange button, solid black for the second one, and `danger` red only for expired food. Profile changes go through `profile/useSaving.ts`, which saves them one after another. Only tested with made-up data, not on a phone.

**Polish pass, Dec 28 evening:** long names, huge amounts, large text and Tamil on small phones no longer break a screen. Screens keep their space while they load: the sample label is remembered on the phone (`home/keptSample.ts`), and the `Like Anek` fonts in `index.css` are the phone's own letters resized to match ours, so don't change their numbers by hand. Everything shows when it is pressed (`index.css`, base layer), so new buttons need no press style of their own. `appear` is for something a tap just opened. `BusyWords` keeps a button's width while it works. Tested with made-up data on a computer, not on a phone.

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
| 1 | Login | **Works** with real Google sign-in, also on the live app: a screenshot from Dec 28 shows the user signed in there. Email sign-in was removed on Dec 28, so judges need the Google login to be published |
| 3 | Profile: saving and changing it | **Works.** A real profile was saved, with the old chat |
| 15 | Meeting Nanban, which replaced the profile chat | **Works** in the practice app with the real Sarvam, and is online since commit `51a0689`. The user tried it by voice on Dec 28: "looking good for now". A whole English conversation was tested by voice, and the first few questions in Tamil and Tanglish. **Not tried:** the live app, a phone, or a real new person |
| 4 | Kitchen, with typed groceries | **Works.** Real saves and one "Spoiled" went through. Change, Finished it, Delete and "Still good?" were tested only with the practice setup |
| 13 | Languages | **Works** in the practice setup, at 360 pixels: a picker in Profile, and every screen in Tamil. **Nobody who reads Tamil has checked the words yet.** That must happen before the link is shared. Hindi isn't written |
| 6 | Ingredient list | **Works.** 83 groceries in the real database. The user ran `0004` and `0005`, and saw a suggestion for "thakkali" |
| 5 | Voice groceries | **Works** with the real Sarvam. The user tried it in Tamil, found a bug, and it is fixed |
| 7 | Dishes and nutrition | **Works** with the real Sarvam and the practice database. Not yet tried in the real app |
| 8 | "I cooked this", undo, outside food, today's line, kitchen basics | **Works** with the real Sarvam and the practice database. The user ran `0006` on Dec 27, and added outside food in the real app |
| 9 | Cook with me: spoken steps, commands, questions, timer | **Works** with the real Sarvam and the practice database. Not yet tried in the real app or on a phone. The user still has to choose the voices |
| 10 | Budget: this month, months, kinds, waste, monthly budget | **Works** in the practice setup. Not yet tried in the real app |
| 11 | Taste control: count, limit, remind or block, correct a label | **Works.** The user tried it in the real app on Dec 27 and saw no warning: it was at the top, out of view. Fixed in the practice app. The user hasn't confirmed it in the real one |
| 14 | Home, sample kitchen, delete account, privacy page | **Works** in the practice setup. Not yet tried in the real app. The email address on the privacy page is still empty |
| 12 | Photo | **Dropped on Dec 27.** The made-up endpoint and `samples.py` are removed. The plan is kept |
| 2 | Go online | **Online since Dec 28.** Steps 1 to 4 of `docs/go-online.md` are done. Checked from outside: pages open, `/kitchen` survives a refresh, no login gives 401, only the live app may call the backend, Google sign-in starts, and the Sarvam key isn't in the public code. After the push of `51a0689`: both parts updated, and `/v1/talk/profile` gives 401 without a login. **Not checked:** saving, and Sarvam on the live app |

**Live addresses**

| Part | Address | Vercel project |
|---|---|---|
| The app | https://nanban-sepia.vercel.app | `nanban`, folder `frontend` |
| The backend | https://nanban-api.vercel.app (try `/health`) | `nanban-api`, folder `backend`, runs in Seoul (`icn1`) |

The front address of the backend says "We couldn't find that." That is normal. The database is in Seoul too. The keys are typed into Vercel, and only the user can see or change them.

**Partial**
- The welcome page has Sign up and Sign in, and both do the same thing. One "Continue with Google" button was suggested twice, and they haven't answered yet, see section 8.
- **Nanban, the character:**
  - Speaks English, Tamil and Tanglish. For any other language he says he is still learning it.
  - In Tanglish, he writes in English letters, but the person's own words appear in Tamil letters. The buttons are in English.
  - If someone only dislikes fish, he may ask whether they are allergic to it. That is safe.
  - The conversation starts over if the page is closed or refreshed halfway.
  - `profiles.nanban_language` is saved but nothing else reads it, and `profiles.nanban_on` isn't used. Both were for the dropped parts.
  - `/talk-test` is a hidden page with two fixed English questions, only for trying sound and mic on phones. It doesn't understand anything, on purpose.
- With Tamil chosen, these stay in English: sign-in, foods typed by hand, sample outside food, and a recipe's steps if translating fails. After meeting Nanban in Tamil, the screens are in Tamil too. After Tanglish they are in English.
- The privacy page shows no email address until `CONTACT_EMAIL` in `screens/Privacy.tsx` is filled in. It already names Vercel.
- "Start my own" removes meals cooked with samples. Real food used in those meals isn't put back.
- Anyone can get past a taste block by relabelling the dish as "Neither". Left on purpose: it is their own limit.
- The timer only beeps while Nanban is open. One timer at a time.
- Outside food has no protein or fibre. Only today's meals can be added or undone.
- A packet with an unknown amount is named on the Cook screen as "Left out". Edit can't change its unit, so it must be deleted and added again.
- A spoken packet of something that is weighed, such as "1 packet milk", is highlighted but can be saved, because we don't know how much is in it.
- "Spoiled" removes everything left of an item. A part can't be thrown away.
- The unsaved grocery list survives changing screens and changing the language, but not an ordinary page refresh.
- 10 groceries have no nutrition numbers: curry leaves, buttermilk, poha, dosa batter, biscuits, noodles, jaggery, sambar powder, tea powder, coffee powder.

**Broken:** nothing known in the app.
- **One unexplained problem, only in the practice app:** in the user's normal Chrome, sign-in at `localhost:5174` said "That sign-in didn't work. Please try again." The browser came back with a code but never asked for the login. It works in an Incognito window and in a clean Chrome 159. The cause wasn't found.
- Weak spot: Sarvam often misses the date in Hindi "एक्सपायरी डेट 30 दिसंबर है". The app leaves it empty and highlights it.

**Last checks, Dec 28, on the pushed code:** pytest `890 passed`, lint and build exit 0. The build warns "Some chunks are larger than 500 kB after minification", which is harmless.

**Not tested**
- In Tamil: dish suggestion cards, taste messages and most error messages were not seen on screen, only built. The real app wasn't tried in Tamil.
- **Any real phone.** The main risk is an iPhone: his voice may go quiet after the mic was used, or the mic may not open again by itself. `useTurn.ts` has an untested fix for the first (`audioSession`). Also the mic straight from Home, and the timer's beep.
- Nanban with real voices other than the user's, in noise, and a whole conversation in Tamil or Tanglish to the end.
- Deleting an account in the real project. It was tried in the practice app and in a local Postgres with our SQL files. **Never try it in the user's own account.**
- The real app for most of features 7 to 10 and 14.
- Saving an item in the **real** app since the ingredient list was added. The practice setup does it correctly: "thakkali" shows as "Tomatoes". Ask the user to try it.
- Voice with more people, in noise, and Hindi from a real person.

**Waiting on the user or team**
- **Sarvam's dashboard, before recording other people:** set Settings > Workspace > Data policy to no retention, and turn off Settings > Organisation > General > Model training. Until then, Sarvam keeps the data indefinitely. The user was asked several times and hasn't confirmed. **More urgent now,** because new people say their allergies and weight aloud.
- The team's check of the Tamil names, and of the numbers marked "(ours)", in `docs/ingredient-check.md`. `0005` has been run, so corrections go in a new numbered file.
- Hindi: the user said on Dec 28 that they have a reader. Hindi for Nanban was dropped, and there are no Hindi screens yet.
- **Trying `/talk-test` on a phone.** The user was asked on Dec 28 and hasn't reported back. Then the checklists in `docs/go-online.md`, steps 5 and 6.
- **Someone without a profile,** to meet Nanban on the live app. The user already has one, so they never see that conversation there. The person's email must be on the Google test list.
- A public email address for the privacy page. Needed before the Google login is published.
- In Supabase: switch **Email** sign-in off, and delete the judges' account if one was made (`docs/supabase-setup.md`, step 7).
- **The voices:** listen to `.agents/artifacts/cook-with-me/voices/listen.html` and choose one English and one Tamil voice. Until then `VOICES` in `app/sarvam.py` uses Shubh and Vijay, also for Nanban.
- **A Tamil reader** for about an hour: `frontend/src/text/ta.ts`, read in the app, starting with allergies and expiry. Then `backend/app/lines.py`, everything Nanban says in Tamil and Tanglish, allergies first. Then the three hand-written safety sentences near the top of `app/ask.py`.
- The Google app is in **Testing**, so only listed test users can expect to sign in. **Judges sign in with Google too, so it must be published before submitting.**

**Git:** branch `main`, remote `RPS777/SamayalkaaraNanban`. The repo is public, so never commit a key. The last pushed commit when this was written was `51a0689`, "Meet Nanban by talking instead of the profile chat". **Not committed:** this file and `docs/build-plan.md`, which record that the other Nanban parts were dropped. The teammate (`kmVikram`) and other Claude sessions push here too, so **run `git fetch` and `git status -sb` before starting**. If it says "behind", run `git pull --ff-only origin main`.

## 3. Key decisions, and what we rejected

### Already built

| Decision | Why | Rejected |
|---|---|---|
| React + Vite, FastAPI, Supabase | The user's choice. Simple, and one database with login included | Next.js |
| No ORM: `postgrest` with the user's token on every query | Supabase's row rules then keep users apart | An ORM; the secret (service role) key, which skips those rules; the full `supabase` package |
| FastAPI checks logins with Supabase's public keys (ES256) | Fast, and needs no secret | Asking Supabase on every request |
| Google is the only login. Judges are treated like every other user. The user's choice on Dec 28 | Everyone gets their own account and kitchen. Supabase's built-in email reaches only the project's team | Email sign-up; one shared account for judges, which any of them could delete |
| Login doesn't check `iat` (when it was made) | The user's computer clock was about 12 s slow, so real logins got 401 | The strict default check |
| Profile is a **conversation with Nanban** (Dec 28, the user's choice). Our code decides what to ask and checks every answer. Sarvam only works out which answers were said. An allergy counts only after a yes | Feels like a friend, hands-free | The scripted chat it replaced; letting AI lead the conversation |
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

### Nanban, the character (15), Dec 28

| Decision | Why | Rejected |
|---|---|---|
| He appears only when a new person sets up their profile | The user's choice, after first planning him everywhere | Cook with me, other screens with a switch to hide him, Hindi. **Don't build these unless the user asks** |
| The mic opens by itself after each question, and closes after 1.2 seconds of silence | The user wants a normal conversation | Tapping to talk; tapping to finish, which stays as a "Done" button for noisy rooms |
| The phone notices the end of speech from loudness (`speechEnd.ts`), then sends one short clip | The key stays on our server, and it needs no library | Sarvam's realtime connection, which our Vercel functions don't suit; the `vad-web` library, which is large |
| The mic is off while he speaks | He never hears himself, and iPhones play sound softly while a mic is open | Letting people talk over him. They can tap Pause |
| Our code decides what he asks next, and checks every answer | Exact, and safe for allergies | Letting AI lead |
| An answer nobody asked for needs its own word or number in what was said | Sarvam guessed activity, sex and weight | Trusting it |
| A spoken allergy is said back and counts only after a yes. Our own word list looks for allergies too | A misheard allergy is dangerous. "இல்ல" can mean "none" or "wrong", so he asks once more | Saving it at once |
| Sarvam may write a short friendly reaction, but never about allergies, age, sex, height, weight or activity | It once said "a pretty sedentary day" | AI for every sentence; only fixed sentences |
| "I'd rather tap and type" sends nothing to Sarvam | Privacy, and a backup when the mic fails | Voice only |
| The phone holds the conversation and sends it each time | The server stores nothing | A table for conversations |
| Tanglish is shown in English letters and spoken from Tamil letters | Sarvam reads Tamil letters better | One form for both |

### Features 7 to 14, languages and going online (photo, 12, isn't built)

| Feature | Decision and why | Rejected |
|---|---|---|
| All | Plan every feature first, then build one by one. The user's choice | Plan and build each in turn |
| 13 Languages | The Tamil menu says "நான்" (me) for Profile, because "ப்ரொஃபைல்" doesn't fit. Names never get Tamil word endings. DELETE also works in Tamil, because some phones have no Tamil keyboard | A smaller menu font |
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
| 9 Cook with me | "Repeat", "next" and "stop" are found by our own word list. Questions about spoiled or unsafe food get fixed, hand-written sentences | Asking the AI what the person meant; translating safety sentences, because the translator once reversed one |
| 11 Taste | It acts on the limit itself: a limit of 3 acts on the third. Outside food is always counted, even with Block. The server refuses a blocked dish, so an old screen can't get past it | Acting after the limit; blocking food already eaten |
| 11 Taste | Prism gets only the dish's name and a short question, which got 28 of 30 right. If it fails, the chat model's label is used | Longer questions, 26 of 30 |
| 11 Taste | Sarvam Prism labels sweet or spicy, and the person can correct it. They choose what is counted. Block is firm until tomorrow, but Profile can change it | One fixed rule for everyone |
| 12 Photo | We keep no photo. Sarvam does for a while (its docs say 8 or 45 days) and offers no delete, so people are told first | Keeping photos for a week |
| 12 Photo | "May contain nuts" shows a warning and doesn't block. The user's choice, and an exception in `AGENTS.md` | Treating it as an allergen |
| 14 Home | The big button is the mic. Every new customer can try a labelled sample kitchen, then clear it | Sample data only for judges |
| 14 Home | Samples are marked `is_sample` and chosen by the same diet and allergy rules as dishes. Offered only for an empty kitchen. "Start my own" is one database function, so it is all or nothing | Dates fixed in advance, which go stale; adding samples over real food |
| 14 Home | Deleting asks for a typed word, then calls `delete_my_account()` with the user's own login | The secret service role key |
| 2 Go online | Before polishing the design, so changes can be judged on a real phone. Only `main` is put online, for both projects | Polishing everything first |
| 14 Home | Built before photo. The user's choice on Dec 27, because everyone sees Home first | Photo first |
| 2 Go online | After localhost works. No daily AI limit. Every push to `main` goes live | Going online early; 60 AI uses a day |
| 2 Go online | The backend runs in Seoul, because the Supabase project turned out to be there | Mumbai, as planned; moving the database |

**Nutrition rules:** fibre is part of carbs. Protein + carbs + fat is at most 100 g, and fibre no more than carbs. The 20% calorie rule allows a small gap for foods with very few calories. Numbers come from USDA FoodData Central (public domain), not the Indian Food Composition Tables 2017, whose copyright notice forbids it.

**Decided by the user on Dec 27:** fibre counts as 2 kcal a gram, not 4, in the 20% rule. And the Cook screen says what was left out because its weight is unknown.

**Changed while building 7, because of what we measured:** Sarvam picks foods by exact name, not by number. Dish names are translated by the chat model, and steps by Translate. See `docs/sarvam-tests.md`.

## 4. Sarvam facts, checked in its docs on Dec 27

The base address is `https://api.sarvam.ai`. The key goes in the header `api-subscription-key`, only from the backend. Check https://docs.sarvam.ai again before using each one.

| Job | Call | Notes |
|---|---|---|
| Speech to text | `POST /speech-to-text`, `saaras:v4` | **Used,** also for talking to Nanban. Up to 30 s, about 0.5 s to answer. WebM and MP4 accepted. `language_code=unknown` detects the language. `keyterms` (up to 50 words) isn't used yet. ₹0.49 a minute |
| Chat | `POST /v2/chat/completions`, `sarvam-105b` | **Used,** through `sarvam.ask()`. Usually under 1 s. `response_format` with `json_schema` and `strict: true`. Send `reasoning_effort: "none"`, because `null` rambled. Always set `max_tokens`. **60 requests a minute for the whole app.** Its price is introductory until the end of 2026 |
| Translate | `POST /translate`, `mayura:v1` | **Used** for recipe steps and spoken answers. `modern-colloquial` mode, 1,000 characters a request, ₹2 per 1,000 |
| Text to speech | `POST /text-to-speech`, `bulbul:v4-flash` | **Used** in Cook with me and for Nanban. 1 to 4 s. For mixed text, write Tamil words in Tamil letters. Name the model, or v3 is used. Returns base64 in `audios[0]`. Voices belong to one language. ₹2 per 1,000 characters |
| Decisions | `POST /v2/systemone`, `sarvam-prism` | **Used** for taste, through `sarvam.decide()`. Each question has type `noul` and gives 0 to 1. No text. 4 s limit |
| Labels | `POST /doc-ai/v1/job/extract` | Not used yet, for photo (12). A job: ask `/status`, then `/results`. Basic mode ₹1 a page. HEIC isn't listed as accepted |

Errors: 402 no credits, 429 too many, 503 overloaded, all shown as our `app_busy`. A bad key gives 403, but 401 on `/doc-ai/v1`. Only 500 and 502 are tried once more. Measured results are in `docs/sarvam-tests.md`.

## 5. Files

**Docs**

| File | What it is |
|---|---|
| `AGENTS.md` (`CLAUDE.md` points to it) | Binding rules: security, AI limits, nutrition, Sarvam, tone |
| `docs/prd.md` | What and why. It doesn't mention Nanban the character yet |
| `docs/build-plan.md` | Feature list, **build order**, database files, what to cut if late |
| `docs/data-model.md`, `docs/api-contracts.md` | Tables, endpoints and their rules. "Planned changes" sections list what isn't built |
| `docs/sarvam-tests.md` | What we measured with the real Sarvam, and what we learned. Add a section for each feature |
| `docs/ingredient-check.md` | The 83 groceries, for the team to check |
| `docs/supabase-setup.md` | Click-by-click Supabase and Google setup |
| `docs/go-online.md` | Click-by-click Vercel, Supabase and Google steps, phone checks, and what to do when something breaks |
| `.agents/artifacts/<feature>/` | Questions, research and plan for each feature. **Git-ignored, so only on this computer** |
| `.agents/artifacts/changes-for-the-end.md` | How later plans changed earlier ones. All applied |
| `.agents/artifacts/practice/` | The practice setup, see section 6 |

Plan folders: `languages`, `ingredients`, `voice`, `dishes`, `cooked`, `cook-with-me`, `budget`, `taste`, `photo`, `home`, `go-online`, `character`. The plan itself is always `03-design-and-structure-<folder>.md`.

**Backend, `backend/`**

| File | What it does |
|---|---|
| `app/contracts.py` | The only source of request and response shapes |
| `app/main.py` | All endpoints and the shared error shape |
| `app/auth.py` | Checks logins, loads `backend/.env`, gives `User(id, token)` |
| `app/database.py` | `Database` and `SignedIn`, for use in endpoints |
| `app/kitchen.py` | Save, sort, edit, finish, throw and delete groceries. Copy this pattern |
| `app/sarvam.py` | **The only file that calls Sarvam.** `speech_to_text()`, `translate()`, `text_to_speech()`, `decide()` for Prism, and `ask(instructions, data, shape, max_tokens)`, which gives a checked Pydantic answer and retries once |
| `app/spoken.py` | Turns speech into a list to check: units, prices, dates, and `match_to_words()`, which ties each price and date to its grocery |
| `app/ingredients.py` | Reads the ingredient list from the database, remembers it for 10 minutes, and finds a grocery by its full name in any language. `ALLERGY_WORDS` says which allergen a typed word means |
| `app/safety.py` | **What a person may eat.** Diet, allergies, foods to avoid, and food words in steps. The rules for dishes live only here |
| `app/nutrition.py` | The Nutrition Checker: sums, impossible numbers, most grams on a plate |
| `app/dishes.py` | Suggests, checks, saves, translates and shows dishes. `Cook` holds one person's rules and usable stock, `take()` picks which items to use |
| `app/taste.py` | Prism's sweet or spicy label, the count, and nudge or block |
| `app/budget.py` | Puts the months together from the database's totals, and decides the budget warning |
| `app/ask.py` | Cook with me: the command words, questions and their checks, and the hand-written safety sentences. Voices are in `sarvam.py`, `VOICES` |
| `app/meals.py` | "I cooked this", undo, outside food and today's totals. The stock changes happen in the database functions of `0006` |
| `app/talk.py`, `app/lines.py` | Meeting Nanban: understanding answers, what he asks next, and everything he says in each language |
| `app/calories.py`, `app/dates.py`, `app/errors.py` | Calorie formula, India's date, `ApiError` |
| `app/sample_kitchen.py` | The pretend groceries, meals and spending, chosen by the diet and allergy rules |
| `tests/conftest.py` | Stand-ins for Supabase and Sarvam. Tests never use the internet or the real key |
| `tests/pretend_database.py` | The database functions and monthly totals in Python, for the tests and the practice setup. Keep it the same as `0006` |
| `tests/test_*.py` | One file per feature, such as `test_dishes.py`, `test_safety.py`, `test_taste.py` and `test_sample_kitchen.py` |
| `openapi.json` | Generated. Never edit by hand |

**Frontend, `frontend/src/`**

| File | What it does |
|---|---|
| `App.tsx` | Welcome, then meeting Nanban, then the app. Also `/privacy` without signing in. Holds the profile, the unsaved grocery list, the last suggestions, and whether there are samples |
| `auth/auth.ts` | The only file that uses Supabase |
| `api/client.ts` | The only file that calls FastAPI. Renews the login once after a 401. Gives up after 10 seconds, or 60 for uploads, dishes and guesses |
| `api/types.ts` | Generated. Never edit by hand |
| `text/en.ts`, `text/ta.ts` | Every visible word, in English and Tamil. A new line must go in both, or the build fails |
| `text/index.ts` | Picks the words for the chosen language. Screens import from here: `import { words as en } from '../text'`. To add a language, make its file and add it to `ready` |
| `nanban/` | The character, copied from the teammate's `nanban-character/`. `<Nanban mood width view />`, seven moods |
| `voice/useTurn.ts`, `voice/speechEnd.ts` | He speaks, the mic opens by itself, and closes when they stop talking |
| `screens/TalkTest.tsx`, `text/talkTest.ts` | The hidden page `/talk-test`, for trying hands-free talking on phones. Remove it, and `public/voice/`, when phones are tested |
| `screens/ProfileChat.tsx` | Meeting Nanban: the whole conversation screen, with the buttons, the answers so far and saving |
| `voice/useRecorder.ts`, `voice/MicButton.tsx` | Records up to 25 seconds, and the mic button with its messages. `startNow` listens at once, for the mic on Home |
| `screens/` | One file per screen |
| `profile/` | The profile's questions, answer boxes and the answer list, used by Profile and by meeting Nanban |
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

**Database, `supabase/migrations/`,** all seven are run in the real project. Never edit them. The next is `0008`.

| File | What it does |
|---|---|
| `0001_initial_schema.sql` | Tables, row rules, `cook_dish()`, budget totals |
| `0002_outside_food_estimate.sql`, `0003_delete_account.sql` | Marks estimated calories, and `delete_my_account()` |
| `0004_columns_for_all_features.sql` | Columns for features 6, 7, 10, 11, 12 and 14. For dishes: `dishes.translations` |
| `0005_ingredient_rows.sql` | The 83 groceries, one line each |
| `0006_cooking_and_basics.sql` | `finished_basics`, `cook_meal()` (replaces `cook_dish`), `undo_meal()`, outside spending, `clear_sample_kitchen()` |
| `0007_nanban.sql` | `profiles.nanban_language` and `profiles.nanban_on` |

`supabase/check_setup.sql` changes nothing. It should show 12 rows of PASS.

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

Open http://localhost:5173. In the Claude app, `.claude/launch.json` has preview servers named `backend` and `frontend`. Port 8000 is often the user's own running server, and 5173 may be one too: don't stop them. That `backend` doesn't reload by itself, so restart it after changing Python code.

Checks, each starting from the project folder:

```powershell
cd backend; .venv\Scripts\python -m pytest -q
```

It should say `890 passed`, in under a minute.

```powershell
cd frontend; npm run lint; npm run build
```

After changing `contracts.py`, refresh `openapi.json` and `types.ts` with the two commands in `backend/README.md`.

**Practice setup:** a full copy of the app with a pretend login and database, at http://localhost:5174. Tap **Sign in with Google**: nothing goes to Google, and you are `google@example.com`. Tried on Dec 28. In Git Bash:

```bash
bash .agents/artifacts/practice/run.sh
```

Fill that person's kitchen while it runs, with `ta-IN` instead of `en-IN` for Tamil:

```bash
backend/.venv/Scripts/python .agents/artifacts/practice/seed.py en-IN google@example.com
```

```bash
backend/.venv/Scripts/python .agents/artifacts/practice/seed-dish.py google@example.com
```

If it says "Can't reach the kitchen right now", the browser kept a login from an earlier run. If it says "That sign-in didn't work", the cause isn't known. For both, use an **Incognito window**.

**To meet Nanban again** as a new person, open `http://localhost:9999/set?rows=%7B%7D` while the practice app runs, then reload the app. It forgets the pretend profiles.

It handles only profiles, groceries, the ingredient list, dishes and meals, and it allows some things real Postgres wouldn't. Its Sarvam key is empty.
**Talking to Nanban needs the real Sarvam:** run `run-real-sarvam.sh` from the same folder instead. That costs a little credit. The practice app was stopped on Dec 28.

**Measuring voice** with the real Sarvam, from the project folder. It costs a little credit, and two runs within a minute hit the 60 a minute limit:

```powershell
backend\.venv\Scripts\python .agents/artifacts/practice/measure-voice.py all
```

`measure-voice-new-sentences.py x` does the same with 7 other sentences. Run both after changing `spoken.py`, and don't tune on the second set.

**Measuring how well Nanban understands,** about 30 requests a run, so wait a minute between runs. Last results: 32 of 32, and 24 of 25 with `new`. Don't tune on `new`:

```powershell
backend\.venv\Scripts\python .agents/artifacts/practice/measure-talk.py new
```

`node .agents/artifacts/practice/check-speech-end.mjs` tries the silence detector with pretend rooms, without Sarvam. `make-lines.py` makes the four recordings of `/talk-test`.

**Measuring dishes:** `measure-dishes.py tune` or `new`, then a language such as `ta-IN`. Don't tune on `new`. `person.py` makes someone with an empty kitchen. `check-samples.py` and `check-samples.mjs` try the sample rows in a real Postgres. `seed.py` fills the running practice kitchen, `seed-dish.py` adds a made-up Tamil dish so recipe screens can be seen without Sarvam, and `seed-budget.py` adds six months of spending. `measure-taste.py` compares Prism with labels written by hand. `measure-outside.py` tries calorie guesses for outside food. `measure-ask.py` and `measure-spoken-ask.py` try questions and spoken commands, and `make-voices.py` makes voice samples.

**Database rules:** `.agents/artifacts/practice/db-rules.mjs` runs the real migration files in a local Postgres. Copy it to an empty temporary folder, run `npm install @electric-sql/pglite` there, then `node db-rules.mjs <path to supabase/migrations>`. Try every new migration this way before the user runs it. `check-0007.mjs`, `check-0006.mjs` and `check-0004-0005.mjs`, in the same folder, show how to test one against data saved earlier.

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
| On the live app, "Can't reach the kitchen right now" on every screen | `FRONTEND_ORIGINS` in the `nanban-api` project must be exactly `https://nanban-sepia.vercel.app`, then Redeploy. More in the table in `docs/go-online.md` |
| "I can't hear you, because the mic is blocked..." | The browser refused the mic. Allow it for the page. Phones allow it only on https |
| "I lost my voice. Read along for now." | Sarvam's voice failed, or the browser didn't play it. The words are still on screen |
| `gh: command not found` | The GitHub command line tool isn't installed. Plain `git` works |

## 7. The user's preferences and constraints

**How to work**
- Planning follows the HumanLayer QRSPI steps (https://github.com/humanlayer/skills) and is finished. Write tests first where a plan says so.
- One feature at a time. Smallest change that works.
- **The rhythm so far:** for something new, research it and ask questions first, then give a plan, wait for "Approve" or "Start", build, test, **let the user try it on this computer**, then ask to commit and push.
- End with one clear yes or no question. The user often answers in two or three words, such as "Commit and push".
- **Ask before anything hard to undo.** Ask before every commit and push; an earlier yes doesn't carry over.
- If something changes an earlier plan, note it and ask. Don't change it silently.
- Afterwards, say how to test it and what was not tested. Never claim something works without running it.
- Offer choices with a recommended option. The user reads them and often picks differently, so follow the answer, not the recommendation.

**How to talk**
- Simple words, short sections, step-by-step instructions. Explain a new feature from first principles. The user may be new to coding.
- When something is wrong, the user sends a screenshot. Reproduce it with the exact words first, then fix it and make it a test.
- In Vercel, Supabase and Google, give exact clicks and the exact value to paste, a few at a time. The user sends screenshots when a page looks different.
- The user runs commands in the Terminal panel of the Claude app. Give each command its own block.
- The user often dictates, so words get misheard: "Seven" or "server products" is Sarvam, "super base" is Supabase, "bill plan" is build plan, "Anthropic" was once anjarai petti.

**Rules that matter most** (all are in `AGENTS.md`)
- Never put keys in chat, code, logs or commits. The user types passwords and keys themselves.
- AI suggests, fixed code decides: expiry, allergies, stock and all sums.
- No new framework, database or AI provider without asking.
- Phone first, large buttons, warm and slightly funny, never shaming.
- Two people share the repo. Stay inside the feature.
- **Don't build the dropped parts of Nanban.** The user said on Dec 28: "Let the character stay one there."

## 8. Next steps, in order

1. **The very next action: the welcome page.** Ask again: "Shall I replace Sign up and Sign in with one Continue with Google button?" They do the same thing. The suggestion: the title "Come on in", the button **"Continue with Google"**, and the line "New or coming back, it's the same button. It's free, and there's no new password to remember." If yes, change only `screens/Welcome.tsx` and the `welcome` part of `text/en.ts`. `ta.ts` reuses the English words there. If no, drop it.
2. **Ask how `/talk-test` went on a phone.** Every new person now starts by talking, so fix problems there first. The questions: was his second sentence as loud as the first, did the mic open again by itself, did he cut them off, did noise confuse him? The files are `voice/useTurn.ts` and `voice/speechEnd.ts`. If hands-free fails on iPhones, let that phone use the "Done" button, as the plan says.
3. **Have someone without a profile meet Nanban on the live app,** after Sarvam's no-retention setting is on. Then the rest of the phone checklist in `docs/go-online.md`, step 6.
4. **Once phones are tested, remove the test page:** `screens/TalkTest.tsx`, `text/talkTest.ts`, `public/voice/` and its route in `App.tsx`. Ask first.
5. **Polish the features one by one,** if there is time. The user calls the current ones a "basic scrappy idea" and wants a better, more unique way of presenting each. For each one: ask what feels plain or annoying, show two or three ideas, let them pick, build, test in English and Tamil at 360 pixels, push, and let them try it on a phone. Suggested order, not yet confirmed: Home, voice, dishes and recipe, Cook with me, Kitchen, Budget, the rest.
6. **A Tamil reader checks the words** in `text/ta.ts` and `backend/app/lines.py`, before the link is shared.
7. **Let everyone in** (`docs/go-online.md`, step 7): fill in `CONTACT_EMAIL`, fill in Google's Branding page, publish the Google login, and sign in with an account that was never on the test list.
8. **Dec 29:** try it with 2 or 3 bachelors, make the demo video (talking to Nanban is a strong opening), update the README (its status line still says going online is next, and it doesn't mention Nanban), and submit by 6 PM.
9. **After submitting:** open the app every few days until judging ends, because free Supabase projects pause after about 7 quiet days. Check the Sarvam balance daily.

**Smaller things to ask about:** the README in the teammate's `nanban-character/` mentions `frontend/src/pet/sheet.ts`, which isn't on GitHub. Is it needed? The app uses its own copy of the drawing, in `frontend/src/nanban/`.

**In between, when the user has a moment:** choose the voices, and try features 7 to 14 in the real app.

After each feature: run the checks, say how to test it, then offer to commit and push. The hackathon gives points for daily commits.

**Time is the biggest risk.** Phone fixes and polishing are left, and the freeze is Dec 28 at 10 PM. If it runs short, polish fewer features. Never cut voice, expiry, dishes, allergy checks, "I cooked this" or the budget screen.

### Going online: what is done and what is left

The steps are in `docs/go-online.md`. The user does everything in Vercel, Supabase and Google, and types the keys. Claude does the files, checks and instructions.

| Step of the guide | State |
|---|---|
| 1 to 4: both Vercel projects, and the live address in Vercel, Supabase and Google | Done on Dec 28. The user's sign-in on the live app worked |
| 5: check on a computer | Waiting for the user |
| 6: check on an Android phone and an iPhone | Waiting for the user |
| 7: publish the Google login | After the phone fixes, before submitting |

Only `main` goes online. If a push breaks the live app, Vercel's "Instant Rollback" goes back to the last good version. Database files can't be rolled back. `0007` can stay, because the older version works with it too.
