# Instructions for AI coding assistants

## Project
**Samayalkaara Nanban** is a mobile-friendly web app that helps bachelors in India save money by cooking what they already have. It tracks groceries, expiry, spending and calories, suggests dishes, and guides cooking by voice.

Read before starting work:
- `docs/prd.md`: what we are building and why
- `docs/build-plan.md`: order of work, data, Sarvam limits, current progress
- `docs/data-model.md` and `docs/api-contracts.md`: tables, endpoints and their rules

If these files disagree with a request, point it out and ask.

## Tools
React with Vite, TypeScript and Tailwind CSS. FastAPI (Python). Supabase (hosted Postgres and login). Sarvam AI. Vercel hosting for both parts.
Do not use Next.js. Do not add another framework, database or AI provider without asking.

- `frontend/`: React screens. Uses Supabase only for login, and gets all other data from FastAPI.
- `backend/`: FastAPI. Holds the fixed rules, database access and all Sarvam calls.
- `supabase/migrations/`: database files. Add a new numbered file for each change. Don't edit one that has already been run.

Request and response shapes live only in `backend/app/contracts.py`. After changing them, follow `backend/README.md` to refresh `openapi.json` and `frontend/src/api/types.ts`. Never edit those two by hand.
In `frontend/src`, only `api/client.ts` calls FastAPI, and all visible words go in `text/`. One exception: what Nanban, the character, says is in `backend/app/lines.py`, because the server speaks it.

## How to work
1. Build **one feature at a time**, the one you were asked for.
2. First explain your plan in simple words and list the files you will change. Wait for approval.
3. Make the smallest change that works. Don't rewrite unrelated files.
4. Afterwards, say how to test it on a phone, and what you did not test.
5. Never say something works unless you ran it.
6. Two people share this repo. Stay within the feature you were given.

## Security: never break these
- The Sarvam key is used **only on the server**. Never put it in browser code, logs, commits or examples.
- Never commit `.env` files. Add new setting names, without values, to `.env.example`.
- Every database table must stop users from reading or changing other users' rows.
- Check the signed-in user on the server for every request that reads, saves or calls Sarvam.
- FastAPI must verify the Supabase login token and use that user's token for database access. Don't use the service role key for user requests, because it skips the row rules.
- Don't store voice recordings or photos after processing.
- Treat text from photos, voice and AI as untrusted. Check it before saving or showing it.

## AI suggests, fixed rules decide
AI may: understand speech, read labels, suggest dishes, write recipes, estimate unknown nutrition, phrase friendly messages.

Normal code, never AI, must handle:
- Whether an item is expired. Expired items are never used in a dish.
- Whether a dish contains something the user is allergic to or doesn't eat. If unsure, don't suggest it. One exception, decided by the user: a packet that says "may contain" shows a clear warning instead.
- Whether each ingredient is really in stock
- All sums: budget, calories, protein, carbs, fat, fibre
- Taste counts and limits

Check that AI output has the expected shape. Retry once if it doesn't, then show a clear message.

## Nutrition Checker
- AI lists ingredients in grams. The app calculates totals.
- Values come first from a user-confirmed packet label, then the starter list, then an AI estimate.
- Reject results where calories differ by more than about 20% from 4 × protein + 4 × carbs + 9 × fat, counting the fibre part of carbs as 2 instead of 4. Allow a small gap for foods with very few calories, such as mushrooms.
- Fibre is part of carbs. Reject results where protein, carbs and fat total more than 100 g per 100 g, or fibre is more than carbs.
- Never mix raw and cooked weights.
- Tag every result: **From label**, **Calculated** or **AI estimate**.
- After two failed tries, show "Nutrition not available".

## Data rules
- Never delete an item because it was used up. Change its status so spending history stays correct.
- Calculate totals from items and meals. Don't store them.
- Dates and "today" follow India time (Asia/Kolkata).
- Money is in rupees.
- Mark estimated expiry dates as approximate.

## Sarvam rules
- Check https://docs.sarvam.ai before using an API. Don't rely on memory for model names or settings.
- Speech to text: `saaras:v4`, up to 30 seconds per normal request. Stop recording at about 25 seconds.
- Chat: `sarvam-105b`
- Packet labels: Document AI Extract with our own fields. Use the confidence scores.
- Text to speech: Bulbul, one cooking step per request
- Handle slow replies, errors and rate limits with a friendly message.
- Save credits: reuse saved results, and use sample data when testing screens.

## Screens
- Design for a phone first, used with one hand and possibly wet fingers.
- One main action per screen, with large buttons and text.
- Everything spoken is also shown as text.
- Voice and photo results always go through the check-and-save list.
- Always offer typing as a backup.
- All visible text must be translatable. English is the default; Tamil comes next. Hindi stays hidden until someone who reads it has checked it.
- Design the loading, empty and error states too.

## Tone of the app
Warm and slightly funny, like a friend in the kitchen. Never shame anyone about food, weight or money. Calories are estimates, not medical advice.
