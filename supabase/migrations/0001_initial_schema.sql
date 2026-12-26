-- Samayalkaara Nanban: first database schema
-- Run in Supabase (Postgres 15 or newer). Needs Supabase's auth.users and auth.uid().
-- Quantities are stored in g, ml or piece. The app converts kg and litres first.
-- "Today" always means the date in India.

create function public.india_today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- 1. Starter list, shared by everyone. Only the team edits it, in the table editor.
create table public.ingredients (
  id              bigint generated always as identity primary key,
  name            text not null unique,
  aliases         text[] not null default '{}',          -- tamil, hindi and other names
  category        text not null check (category in ('vegetables','fruits','dairy_eggs','grains_dal','meat_fish','snacks','spices_oils','other')),
  diet            text not null check (diet in ('veg','egg','non_veg')),
  allergens       text[] not null default '{}',
  is_staple       boolean not null default false,        -- kitchen basics (salt, sugar, oil...): assumed to be at home
  kcal_100g       numeric(6,1) not null check (kcal_100g between 0 and 900),
  protein_100g    numeric(5,1) not null check (protein_100g >= 0),
  carbs_100g      numeric(5,1) not null check (carbs_100g >= 0),
  fat_100g        numeric(5,1) not null check (fat_100g >= 0),
  fibre_100g      numeric(5,1) not null check (fibre_100g >= 0),
  grams_per_piece numeric(7,2) check (grams_per_piece > 0),
  grams_per_ml    numeric(6,3) check (grams_per_ml > 0),
  shelf_life_days integer check (shelf_life_days > 0),
  source          text not null,
  check (protein_100g + carbs_100g + fat_100g <= 100)
);

-- 2. One row per user
create table public.profiles (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  name              text not null check (length(name) between 1 and 60),
  birth_year        smallint not null check (birth_year between 1920 and 2008),   -- adults only; the app checks the exact age
  sex               text not null check (sex in ('male','female')),   -- used only by the calorie formula
  height_cm         numeric(4,1) not null check (height_cm between 100 and 250),
  weight_kg         numeric(4,1) not null check (weight_kg between 30 and 300),
  activity          text not null check (activity in ('low','light','moderate','high')),
  maintenance_kcal  integer not null check (maintenance_kcal between 1000 and 6000),
  diet              text not null default 'veg' check (diet in ('veg','egg','non_veg')),
  allergies         text[] not null default '{}',
  avoid_foods       text[] not null default '{}',
  favourite_tastes  text[] not null default '{}',
  language          text not null default 'en-IN',
  taste_mode        text not null default 'nudge' check (taste_mode in ('nudge','block')),
  taste_limit       smallint not null default 3 check (taste_limit between 1 and 10),  -- acts on this many
  usual_meal_price  numeric(8,2) check (usual_meal_price >= 0),       -- proposed: money saved
  monthly_budget    numeric(10,2) check (monthly_budget > 0),         -- proposed: gentle warning
  analytics_opt_out boolean not null default false,
  created_at        timestamptz not null default now()
);

-- 3. Everything bought. Used-up and thrown items stay, so past spending stays right.
create table public.items (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ingredient_id    bigint references public.ingredients(id),          -- empty if not in the starter list
  name             text not null check (length(name) between 1 and 80),
  category         text not null default 'other' check (category in ('vegetables','fruits','dairy_eggs','grains_dal','meat_fish','snacks','spices_oils','other')),
  unit             text not null check (unit in ('g','ml','piece')),
  unit_label       text,                                              -- what to show, such as bunch or loaf
  quantity_bought  numeric(10,2) not null check (quantity_bought > 0),
  quantity_left    numeric(10,2) not null,
  grams_per_unit   numeric(8,3) check (grams_per_unit > 0),           -- 1 for g; empty if unknown
  price            numeric(10,2) check (price >= 0),                  -- rupees; empty if unknown
  purchased_on     date not null default public.india_today(),
  expires_on       date,                                              -- last day it can be used
  expiry_is_approx boolean not null default false,
  allergens        text[],                                            -- empty list = none, null = unknown
  label_per_100g   jsonb,                                             -- only after the user confirms it
  added_by         text not null check (added_by in ('voice','photo','typed')),
  status           text not null default 'in_stock' check (status in ('in_stock','used','thrown')),
  closed_on        date,                                              -- day it was used up or thrown
  created_at       timestamptz not null default now(),
  unique (id, user_id),
  check (quantity_left between 0 and quantity_bought),
  check ((status = 'in_stock') = (closed_on is null)),
  check ((status = 'used') = (quantity_left = 0))
);
create index items_stock_idx on public.items (user_id, status, expires_on);
create index items_month_idx on public.items (user_id, purchased_on);

-- 4. Saved recipes. The same recipe always shows the same numbers.
create table public.dishes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe_key    text not null,             -- made by the app from ingredients, grams, servings, language
  name          text not null check (length(name) between 1 and 120),
  language      text not null default 'en-IN',
  servings      smallint not null default 1 check (servings between 1 and 10),
  minutes       smallint not null check (minutes between 1 and 600),
  ingredients   jsonb not null check (jsonb_typeof(ingredients) = 'array'),  -- [{ingredient_id, name, grams, from}]
  steps         jsonb not null check (jsonb_typeof(steps) = 'array'),        -- ["Cook the rice.", ...]
  taste         text not null default 'neither' check (taste in ('sweet','spicy','neither')),
  -- per serving
  kcal          numeric(7,1) check (kcal >= 0),
  protein_g     numeric(6,1) check (protein_g >= 0),
  carbs_g       numeric(6,1) check (carbs_g >= 0),
  fat_g         numeric(6,1) check (fat_g >= 0),
  fibre_g       numeric(6,1) check (fibre_g >= 0),
  nutrition_tag text not null check (nutrition_tag in ('from_label','calculated','ai_estimate','not_available')),
  created_at    timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, recipe_key),
  check (case when nutrition_tag = 'not_available'
              then num_nonnulls(kcal, protein_g, carbs_g, fat_g, fibre_g) = 0
              else num_nulls(kcal, protein_g, carbs_g, fat_g, fibre_g) = 0 end)
);

-- 5. Everything eaten: cooked at home or outside. Copies the numbers, so history never changes.
create table public.meals (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  request_id uuid not null,                -- made by the app, so a double tap saves one meal
  source     text not null check (source in ('cooked','outside')),
  dish_id    uuid,                         -- empty for outside food
  name       text not null check (length(name) between 1 and 120),
  taste      text not null default 'neither' check (taste in ('sweet','spicy','neither')),
  servings   numeric(4,2) not null default 1 check (servings > 0 and servings <= 10),
  kcal       numeric(7,1) check (kcal >= 0),   -- for the whole meal; empty if unknown
  protein_g  numeric(6,1) check (protein_g >= 0),
  carbs_g    numeric(6,1) check (carbs_g >= 0),
  fat_g      numeric(6,1) check (fat_g >= 0),
  fibre_g    numeric(6,1) check (fibre_g >= 0),
  eaten_at   timestamptz not null default now(),
  eaten_on   date generated always as ((eaten_at at time zone 'Asia/Kolkata')::date) stored,
  unique (id, user_id),
  unique (user_id, request_id),
  foreign key (dish_id, user_id) references public.dishes (id, user_id) on delete set null (dish_id),
  check (source = 'cooked' or dish_id is null)
);
create index meals_day_idx on public.meals (user_id, eaten_on);

-- 6. Which stock went into which meal
create table public.meal_items (
  meal_id       uuid not null,
  item_id       uuid not null,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  quantity_used numeric(10,2) not null check (quantity_used > 0),     -- in the item's own unit
  primary key (meal_id, item_id),
  foreign key (meal_id, user_id) references public.meals (id, user_id) on delete cascade,
  foreign key (item_id, user_id) references public.items (id, user_id)
);
create index meal_items_item_idx on public.meal_items (item_id);

-- 7. Sarvam requests per user per day
create table public.ai_usage (
  user_id  uuid not null references auth.users(id) on delete cascade,
  day      date not null,
  requests integer not null default 0,
  primary key (user_id, day)
);

-- Row rules: each person reaches only their own rows
alter table public.ingredients enable row level security;
alter table public.profiles    enable row level security;
alter table public.items       enable row level security;
alter table public.dishes      enable row level security;
alter table public.meals       enable row level security;
alter table public.meal_items  enable row level security;
alter table public.ai_usage    enable row level security;

create policy "signed-in users read" on public.ingredients for select to authenticated using (true);
create policy "own rows" on public.profiles   for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.items      for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.dishes     for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.meals      for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.meal_items for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "read own" on public.ai_usage   for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.ingredients, public.profiles, public.items, public.dishes, public.meals, public.meal_items, public.ai_usage from anon, authenticated;
grant select on public.ingredients, public.ai_usage to authenticated;
grant select, insert, update, delete on public.profiles, public.items, public.dishes, public.meals, public.meal_items to authenticated;

-- "I cooked this": saves the meal and reduces the stock together, or does nothing.
-- p_used: [{"item_id": "...", "quantity": 200}], in each item's own unit
create function public.cook_dish(p_request_id uuid, p_dish_id uuid, p_servings numeric, p_used jsonb)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  d public.dishes; i public.items; u record; v_meal uuid;
begin
  select id into v_meal from public.meals where user_id = auth.uid() and request_id = p_request_id;
  if found then return v_meal; end if;

  select * into d from public.dishes where id = p_dish_id;
  if not found then raise exception 'dish_not_found'; end if;

  insert into public.meals (request_id, source, dish_id, name, taste, servings, kcal, protein_g, carbs_g, fat_g, fibre_g)
  values (p_request_id, 'cooked', d.id, d.name, d.taste, p_servings,
          d.kcal * p_servings, d.protein_g * p_servings, d.carbs_g * p_servings, d.fat_g * p_servings, d.fibre_g * p_servings)
  on conflict (user_id, request_id) do nothing
  returning id into v_meal;
  if v_meal is null then   -- the same tap arrived twice at once
    select id into v_meal from public.meals where user_id = auth.uid() and request_id = p_request_id;
    return v_meal;
  end if;

  for u in select (x->>'item_id')::uuid as item_id, sum((x->>'quantity')::numeric) as quantity
           from jsonb_array_elements(p_used) x group by 1 order by 1
  loop
    select * into i from public.items where id = u.item_id for update;
    if not found or i.status <> 'in_stock' then raise exception 'item_not_in_stock: %', u.item_id; end if;
    if i.expires_on < public.india_today() then raise exception 'item_expired: %', i.name; end if;
    if u.quantity is null or u.quantity <= 0 then raise exception 'bad_quantity: %', i.name; end if;
    if u.quantity > i.quantity_left then raise exception 'not_enough: %', i.name; end if;

    update public.items set
      quantity_left = i.quantity_left - u.quantity,
      status        = case when i.quantity_left = u.quantity then 'used' else 'in_stock' end,
      closed_on     = case when i.quantity_left = u.quantity then public.india_today() end
    where id = i.id;
    insert into public.meal_items (meal_id, item_id, quantity_used) values (v_meal, i.id, u.quantity);
  end loop;
  return v_meal;
end $$;

-- Counts one Sarvam request. Returns false when the day's limit is reached.
-- The only security definer function: users must not be able to reset their own count.
create function public.use_ai_request(p_limit integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  if auth.uid() is null or p_limit < 1 then return false; end if;
  insert into public.ai_usage as a (user_id, day, requests) values (auth.uid(), public.india_today(), 1)
  on conflict (user_id, day) do update set requests = a.requests + 1 where a.requests < p_limit
  returning a.requests into v_count;
  return v_count is not null;
end $$;

revoke execute on function public.cook_dish(uuid, uuid, numeric, jsonb), public.use_ai_request(integer) from public, anon;
grant execute on function public.cook_dish(uuid, uuid, numeric, jsonb), public.use_ai_request(integer), public.india_today() to authenticated;

-- Totals are calculated here, never stored. security_invoker keeps the row rules working.
create view public.monthly_spending with (security_invoker = true) as
select user_id, date_trunc('month', purchased_on)::date as month, category,
       coalesce(sum(price), 0) as spent, count(*) filter (where price is null) as items_without_price
from public.items group by 1, 2, 3;

create view public.monthly_waste with (security_invoker = true) as
select user_id, date_trunc('month', closed_on)::date as month,
       coalesce(round(sum(price * quantity_left / quantity_bought), 2), 0) as wasted
from public.items where status = 'thrown' group by 1, 2;

create view public.daily_food with (security_invoker = true) as
select user_id, eaten_on, coalesce(sum(kcal), 0) as kcal, coalesce(sum(protein_g), 0) as protein_g, coalesce(sum(fibre_g), 0) as fibre_g,
       count(*) filter (where taste = 'sweet') as sweet_count, count(*) filter (where taste = 'spicy') as spicy_count,
       count(*) filter (where kcal is null) as meals_without_kcal
from public.meals group by 1, 2;

revoke all on public.monthly_spending, public.monthly_waste, public.daily_food from anon, authenticated;
grant select on public.monthly_spending, public.monthly_waste, public.daily_food to authenticated;
