# Samayalkaara Nanban: Nouns, Actions and Data Model

Draft 1, Dec 26, 2026. Built from `prd.md` and the wireframes. The tables themselves are in `supabase/migrations/`.

## 1. Nouns

### Saved as tables

| Noun | Table | What it is |
|---|---|---|
| User's details | `profiles` | Body, diet, allergies, taste limit, language, and from file `0007` what Nanban speaks and whether he shows on every screen |
| Grocery item | `items` | One thing bought: quantity, price, expiry, status |
| Ingredient | `ingredients` | Our shared starter list of 83: names per language, allergens, nutrition, unit conversion, shelf life |
| Dish | `dishes` | A saved recipe with its nutrition |
| Meal | `meals` | Something eaten, cooked at home or outside |
| Stock used | `meal_items` | Which item went into which meal, and how much |
| Finished basic | `finished_basics` | A kitchen basic this person has run out of. No row means it is at home |
| AI usage | `ai_usage` | Not used in the hackathon version. Ready for daily limits later |

### Calculated, never saved
Calories left, sweet and spicy counts, month's spending, money wasted, and the Expired, Use soon and Fresh groups.

### Never saved
Voice recordings, packet photos and transcripts. The check-and-save list stays on the screen until the user saves.

## 2. Actions

| Action | What changes |
|---|---|
| Sign up, edit profile | `profiles` |
| Speak, snap or type groceries | Nothing yet. Returns a list to check |
| Save groceries | New rows in `items` |
| Edit an item or fix its date | `items` |
| Finish an item without cooking | `items`: status `used`, nothing left, with today as `closed_on`. Not waste |
| Throw an item away | `items`: status `thrown`, with today as `closed_on`. Quantity left is kept, to work out the waste |
| Ask for dishes | Reads stock, profile and today's meals. Saves each dish that passes the checks in `dishes` |
| Mark a kitchen basic finished | New row in `finished_basics`, and its item, if any, becomes `used` |
| Buy a basic again | New row in `items`, so the price counts. Its row in `finished_basics` goes |
| Say no to buying something | Asks for dishes again, using only what is in stock |
| Cook with me: next, repeat, stop | Nothing. The screen keeps the step |
| "I cooked this" | `meals`, `meal_items` and `items` together, through `cook_meal`. Things bought for the dish are added too |
| Undo a meal | The food goes back to its items and the meal is deleted, through `undo_meal` |
| Add outside food | New row in `meals`, with no dish |
| See the budget | Reads `monthly_spending`, `monthly_outside_spending` and `monthly_waste` |
| Set the monthly budget | `profiles` |
| Correct a dish's taste | `dishes.taste`, for this person only |
| Change language, theme or taste settings | `profiles`. The theme stays in the browser |
| Try a sample kitchen | `items` and `meals`, marked `is_sample`. `clear_sample_kitchen` removes them |
| Delete account | Everything belonging to the user, through `delete_my_account` |

## 3. Rules to remember

1. **Units:** store only grams, millilitres or pieces. Convert "1 kg" to 1000 g before saving. `grams_per_unit` turns pieces and millilitres into grams for recipes.
2. **Unknown is not zero.** A missing price, calorie value or allergen list stays empty.
3. **Allergens:** an empty list means none. `null` means unknown, so don't suggest the item to a user with allergies.
4. **Expiry:** `expires_on` is the last day an item can be used. Expired is before today, Use soon is today to 3 days ahead, Fresh is later. Items with no date go in Use soon and ask the user for one.
5. **Taste limit of 3** means Nanban acts on the third sweet or spicy dish, not after it. Sweet and spicy are counted apart, and only the `counted_tastes`.
6. **Meals copy the dish's numbers,** so later changes never rewrite history.
7. **Taps are safe to repeat.** The app makes one `request_id` for each "I cooked this", so a double tap saves one meal.
8. **An item used in a meal can't be deleted.** One added by mistake and never used can be.
9. **JSON columns** (`ingredients`, `steps`, `label_per_100g`) are checked with Pydantic before saving.
10. **A grocery's ID never changes.** Saving or renaming an item finds its grocery by full name, in any language, and fills `ingredient_id` and allergens. An item never has fewer allergens than its grocery.
11. **Nutrition in `ingredients`** is all there or all empty. Empty means we have no number we trust.
12. **A dish is one English recipe** with its `translations`, such as `{"ta-IN": {"name": "...", "steps": [...]}}`. `recipe_key` is made from the name, ingredients, grams and servings, not the language, so the same recipe keeps its numbers.
13. **Each dish ingredient** is saved as `ingredient_id`, `name`, `grams`, `from` (stock, staple or to_buy), `category`, `allergens`, `per_100g` and `tag`. The last two let us work out changed amounts without a new estimate. Which item to use is worked out again each time the dish opens.
14. **Kitchen basics are never measured.** Cooking never reduces them, but their calories count. One with a date that has passed is not at home.

## Planned changes, approved Dec 27

Not built yet, though file `0004` already adds the columns. Move each into the sections above when its feature is built.

- **Photo (12):** items keep a "may contain" list, for a warning.

## 4. What the database does by itself

- Shows and changes only the signed-in user's rows.
- `cook_meal(request_id, dish_id, meal, used, bought)` checks stock and expiry, saves the meal and what was bought, and reduces stock. If any part fails, nothing changes. FastAPI works out the calories first.
- `undo_meal(meal_id)` puts the food back and deletes the meal, on the same day only.
- `use_ai_request(limit)` can count Sarvam requests per user. The hackathon version doesn't call it.

Allergy, diet, taste-limit and nutrition checks stay in FastAPI.

## 5. Tested

21 checks on Postgres 19 with a stand-in for Supabase's login: stock changes, double taps, expired and insufficient items, totals, separation between two users, signed-out access and account deletion. Not yet run on a real Supabase project.

File `0006`: 28 more checks on a local Postgres, on Dec 27.

## 6. Decided on Dec 26

- **Kitchen basics:** 9 are assumed to be at home until marked finished (changed Dec 27), marked with `is_staple`: salt, sugar, oil, mustard seeds, cumin, turmeric, chilli powder, coriander powder and pepper. The hanging board on the Cook screen says "kitchen basics" instead of naming them.
- **AI limits:** none for the hackathon. Sarvam's 1,000 credits are enough.
- **Optional fields:** `monthly_budget` is empty until the user sets it. `usual_meal_price` is not used, and stays empty.
- **Outside food:** `meals.kcal_is_estimate` marks calories the AI estimated. For cooked dishes, use the dish's `nutrition_tag`.
