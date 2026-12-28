# Samayalkaara Nanban: API Contracts

Draft 1, Dec 26, 2026. The exact shapes are in `backend/app/contracts.py`. FastAPI turns that file into the OpenAPI contract, and React's types are generated from it. Change the contract only in `contracts.py`.

## Rules for every request

- Addresses start with `/v1`. Send the Supabase login token as `Authorization: Bearer <token>`.
- Quantities are in `g`, `ml` or `piece`. Money is in rupees. Dates follow India time.
- `null` means unknown, never zero.
- The app makes the IDs for saved items and meals, so a double tap saves once.
- Every error has the same shape: `{"error": {"code": "...", "message": "...", "field": null}}`. The message can be shown to the user.

## Endpoints

| Action | Request | Returns | Uses Sarvam |
|---|---|---|---|
| Get the profile | `GET /profile` | Profile. 404 means show the sign-up questions | |
| Save the profile | `PUT /profile` | Profile | |
| Meet Nanban, one turn | `POST /talk/profile` | What he says, his voice, and the conversation so far. The phone keeps it, the server stores nothing. An allergy counts only after a yes | Sarvam, unless `quiet` |
| Delete the account | `DELETE /account` | Nothing. Everything is really deleted | |
| Is there a sample kitchen? | `GET /sample-kitchen` | Yes or no | |
| Try a sample kitchen | `POST /sample-kitchen` | Yes. 409 `kitchen_not_empty` over real food | |
| Start my own | `DELETE /sample-kitchen` | Nothing. Only samples, and meals cooked with them, go | |
| Speak groceries | `POST /groceries/voice` | List to check. Nothing saved | yes |
| Save the checked list | `POST /items` | Saved items | |
| See the kitchen | `GET /items` | Expired, use soon, fresh, and the kitchen basics apart | |
| A basic ran out | `POST /basics/{ingredient_id}/finish` | Basic | |
| It is at home after all | `POST /basics/{ingredient_id}/have` | Basic | |
| Edit an item | `PATCH /items/{id}` | Item | |
| Finished without cooking | `POST /items/{id}/finish` | Item. Stays in spending, not waste | |
| Common groceries | `GET /ingredients` | Fixed ID, names in each language, category, unit and approximate shelf life | |
| Throw away | `POST /items/{id}/throw` | Item and value wasted | |
| Delete a mistake | `DELETE /items/{id}` | Nothing | |
| Suggest dishes | `POST /dishes/suggest` | Up to 3 dishes, or a short shopping list | yes |
| Open a dish | `GET /dishes/{id}` | Dish | |
| Correct its taste | `PATCH /dishes/{id}` | Dish | |
| Hear a step | `GET /dishes/{id}/steps/{n}/audio?language=ta-IN` | MP3, in the language the screen shows. Kept on the phone for a day | yes |
| Talk while cooking | `POST /dishes/{id}/ask` | `kind`: next, repeat, stop or answer. An answer has its words and MP3 | yes, but not for typed commands |
| Speak a wish | `POST /voice/text` | Text | yes |
| "I cooked this" | `POST /meals/cook` | Meal and today's totals | |
| Guess outside food | `POST /meals/outside/guess` | Calories and taste to check. Nothing saved | yes |
| Add outside food | `POST /meals/outside` | Meal and today's totals | |
| Undo a meal | `DELETE /meals/{id}` | Today's totals | |
| Today's totals | `GET /today` | Calories, taste counts, what happens at the next sweet or spicy dish, meals | |
| Budget | `GET /budget?month=2026-12` | Groceries and outside food, waste, up to 6 months, kinds of groceries, and the warning. 422 for a month to come | |

Typed groceries go straight to `POST /items`. Next, Repeat and Stop in cooking mode need no request, except to fetch each step's sound once.

## Example: "I cooked this"

`POST /v1/meals/cook`

```json
{
  "request_id": "5b0c5b5e-6a0e-4b39-9a51-0f0f4f0d7c11",
  "dish_id": "00000000-0000-4000-8000-000000000101",
  "servings": 1,
  "used": [{"item_id": "00000000-0000-4000-8000-000000000002", "quantity": 200}],
  "bought": [{"id": "00000000-0000-4000-8000-000000000003", "ingredient_id": 5, "unit": "g", "quantity": 500, "price": 35, "expires_on": "2027-03-27", "expiry_is_approx": true}]
}
```

`servings` is how much was eaten: 0.5 counts half the calories, but all the food leaves the kitchen. `bought` holds things bought for the dish; they join the kitchen in the same save. Basics are never in `used`.

It returns the meal and today's new totals. If the curd has expired, the answer is 409 with code `item_expired`, and nothing changes.

## AI requests and credits

No request limits in the hackathon version. Sarvam gives 1,000 credits per participant. Watch the balance on Sarvam's dashboard. If Sarvam is busy or the credits run out, return 503 `app_busy`. Typing, the kitchen, saved recipes and the budget keep working.

If the app goes to real users later, add daily limits then.

## Decided

- Kitchen basics (salt, sugar, oil, mustard and similar) are assumed to be at home. The hanging board on the Cook screen just says "kitchen basics". They are never measured, and are a separate list from the main groceries. Each is at home until the person marks it finished or its date passes. "Missing something?" shows the same saved list, from `basics`. Dishes that need a finished one mark it as something to buy. To buy one again, save it with `POST /items`, so its price counts in the budget.
- The monthly budget is optional, and `null` until the user sets it. It covers groceries and outside food. Money saved was dropped.

- **Suggestions** carry an `outcome` (dishes, empty_kitchen, nothing_possible) and dishes carry `notes` by kind. The words are in the app, so they can be translated.
- **A wish is followed, or explained** (Dec 28). If they name a dish, or ask for something sweet or spicy, the answer carries `wish` with a `result`: `ready`, `needs_shopping`, `not_for_you` (against their diet, allergies or foods to avoid) or `not_found`. Our code drops every dish that isn't what they asked for. Other wishes, such as "quick", only guide Sarvam.
- **Things to buy:** at most 2 in a normal suggestion. A dish asked for by name lists everything it needs, and so does a sweet or spicy one when nothing at home will do. `why_buy` says why something on the shelf can't be used: too little, expired, meat without a date, or an unknown amount.
- **`left_out`** names things that can't be weighed, such as a packet of milk, and the unit to add them again in.
- **Opening a dish** checks stock, diet and allergies again. If it no longer fits the profile, the answer is 404.
- **Undo** works until midnight, India time. Codes: `meal_too_old`, and `item_thrown` if something from the meal was thrown away since. Things bought for the dish stay in the kitchen.
- **Outside food** with no calories is counted in `meals_without_kcal`, never as zero. A guess of 0 or above 3,000 is refused.
- **Questions while cooking** are answered in English, checked, then translated and spoken. Our rules refuse an answer that names a food the person can't have, that isn't at home, or that has expired. After two tries a fixed sentence is given. Doubtful food always gets "throw it away". Fixed sentences are translated by hand.
- **`step_minutes`** has the times each step names, read by our code. The timer uses them. Nothing over 3 hours.
- **Budget warning:** `near` from exactly 80%, `over` above 100%, and never for a past month. The budget is saved with the profile.
- **Taste:** a dish's `taste_check` is ok, nudge or block, with its number for today. Block also makes `POST /meals/cook` answer 409 `taste_blocked`. Outside food is always counted. `skip_taste` asks for dishes without one taste. The words are in the app.
- **`about_price`** comes from what the person paid last time, never from AI. Unknown is `null`.

## Left for later

- **Photo (12)** was dropped on Dec 27. It would add `POST /groceries/photo`, and a "may contain nuts" note on a dish.

## Before real users

- Add daily AI limits per user.
- Check that recordings are at most 25 seconds on the server too, not only by file size.
