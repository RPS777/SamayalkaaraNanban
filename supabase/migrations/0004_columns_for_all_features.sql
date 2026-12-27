-- Run once, after 0003_delete_account.sql. Adds the columns that the remaining features need.
-- Nothing that is already saved changes, and the app keeps working before and after.

-- Ingredient list (feature 6)
alter table public.ingredients
  add column names      jsonb not null default '{}' check (jsonb_typeof(names) = 'object'),  -- {"ta-IN": "...", "hi-IN": "..."}. English is in name
  add column unit       text not null default 'g' check (unit in ('g','ml','piece')),         -- how it is usually bought
  add column unit_label text,                                                                 -- such as bunch or packet
  -- No trusted number: leave it empty, never zero
  alter column kcal_100g    drop not null,
  alter column protein_100g drop not null,
  alter column carbs_100g   drop not null,
  alter column fat_100g     drop not null,
  alter column fibre_100g   drop not null,
  -- Empty list = none, null = unknown, the same as in items
  alter column allergens    drop not null,
  alter column allergens    drop default,
  add constraint ingredients_nutrition_all_or_none check (num_nulls(kcal_100g, protein_100g, carbs_100g, fat_100g, fibre_100g) in (0, 5)),
  add constraint ingredients_fibre_is_part_of_carbs check (fibre_100g <= carbs_100g);

-- Dishes (feature 7): one English recipe, with each translation saved once
alter table public.dishes add column translations jsonb not null default '{}' check (jsonb_typeof(translations) = 'object');

-- Budget (feature 10): outside food can have a price
alter table public.meals
  add column price numeric(10,2) check (price >= 0),
  add constraint meals_price_only_outside check (price is null or source = 'outside');

-- Taste control (feature 11): which tastes are counted
alter table public.profiles add column counted_tastes text[] not null default '{sweet,spicy}'
  check (cardinality(counted_tastes) > 0 and counted_tastes <@ array['sweet','spicy']);

-- Photo (feature 12): what the packet says it may contain, for a warning
alter table public.items add column may_contain text[];

-- Sample kitchen (feature 14)
alter table public.items add column is_sample boolean not null default false;
alter table public.meals add column is_sample boolean not null default false;
