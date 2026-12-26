-- Run once, after 0001_initial_schema.sql.
-- Outside food can have calories estimated by the AI, and the screen must say so.
-- For cooked dishes, the API uses the dish's nutrition_tag instead.
alter table public.meals add column if not exists kcal_is_estimate boolean not null default false;
