-- Run once, after 0005_ingredient_rows.sql.
-- Kitchen basics that ran out, "I cooked this" with things bought for the dish, undo, outside spending, and clearing the sample kitchen.
-- Nothing that is already saved changes.

-- 1. Kitchen basics (salt, oil...) are never measured. They count as at home unless they are listed here
create table public.finished_basics (
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ingredient_id bigint not null references public.ingredients(id),
  primary key (user_id, ingredient_id)
);
alter table public.finished_basics enable row level security;
create policy "own rows" on public.finished_basics for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.finished_basics from anon, authenticated;
grant select, insert, delete on public.finished_basics to authenticated;

-- 2. "I cooked this": the meal, the stock and the things bought change together, or not at all.
-- p_meal:   {"name", "taste", "servings", "kcal", "protein_g", "carbs_g", "fat_g", "fibre_g", "kcal_is_estimate"}, numbers for what was eaten
-- p_used:   [{"item_id", "quantity"}], in each item's own unit
-- p_bought: [{"id", "ingredient_id", "name", "category", "unit", "unit_label", "quantity", "price", "expires_on", "expiry_is_approx", "allergens", "used"}]
--           "used" is what went into this dish. For a kitchen basic it is empty, because basics are never measured
drop function public.cook_dish(uuid, uuid, numeric, jsonb);

create function public.cook_meal(p_request_id uuid, p_dish_id uuid, p_meal jsonb, p_used jsonb, p_bought jsonb)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  i public.items; u record; b record; v_meal uuid;
begin
  if not exists (select 1 from public.dishes where id = p_dish_id) then raise exception 'dish_not_found'; end if;

  insert into public.meals (request_id, source, dish_id, name, taste, servings, kcal, protein_g, carbs_g, fat_g, fibre_g, kcal_is_estimate)
  select p_request_id, 'cooked', p_dish_id, m.name, m.taste, m.servings, m.kcal, m.protein_g, m.carbs_g, m.fat_g, m.fibre_g, coalesce(m.kcal_is_estimate, false)
  from jsonb_to_record(p_meal) as m(name text, taste text, servings numeric, kcal numeric, protein_g numeric, carbs_g numeric, fat_g numeric, fibre_g numeric, kcal_is_estimate boolean)
  on conflict (user_id, request_id) do nothing
  returning id into v_meal;
  if v_meal is null then   -- the same tap arrived twice
    select id into v_meal from public.meals where user_id = auth.uid() and request_id = p_request_id;
    return v_meal;
  end if;

  -- Always in the same order, so two phones never wait for each other forever
  for u in select (x->>'item_id')::uuid as item_id, sum((x->>'quantity')::numeric) as quantity
           from jsonb_array_elements(p_used) x group by 1 order by 1
  loop
    select * into i from public.items where id = u.item_id for update;
    if not found or i.status <> 'in_stock' then raise exception 'item_not_in_stock'; end if;
    if i.expires_on < public.india_today() then raise exception 'item_expired'; end if;
    if u.quantity is null or u.quantity <= 0 then raise exception 'bad_quantity'; end if;
    if u.quantity > i.quantity_left then raise exception 'not_enough_stock'; end if;

    update public.items set
      quantity_left = i.quantity_left - u.quantity,
      status        = case when i.quantity_left = u.quantity then 'used' else 'in_stock' end,
      closed_on     = case when i.quantity_left = u.quantity then public.india_today() end
    where id = i.id;
    insert into public.meal_items (meal_id, item_id, quantity_used) values (v_meal, i.id, u.quantity);
  end loop;

  for b in select * from jsonb_to_recordset(p_bought) as x(
    id uuid, ingredient_id bigint, name text, category text, unit text, unit_label text, quantity numeric, price numeric,
    expires_on date, expiry_is_approx boolean, allergens text[], used numeric)
  loop
    if b.used <= 0 then raise exception 'bad_quantity'; end if;
    if b.used > b.quantity then raise exception 'not_enough_stock'; end if;
    if b.expires_on < public.india_today() then raise exception 'item_expired'; end if;
    insert into public.items (id, ingredient_id, name, category, unit, unit_label, quantity_bought, quantity_left, price, expires_on, expiry_is_approx, allergens, added_by, status, closed_on)
    values (b.id, b.ingredient_id, b.name, b.category, b.unit, b.unit_label, b.quantity, b.quantity - coalesce(b.used, 0), b.price, b.expires_on,
            coalesce(b.expiry_is_approx, false), b.allergens, 'typed',
            case when b.used = b.quantity then 'used' else 'in_stock' end, case when b.used = b.quantity then public.india_today() end);
    if b.used is null then
      delete from public.finished_basics where ingredient_id = b.ingredient_id and user_id = auth.uid();
    else
      insert into public.meal_items (meal_id, item_id, quantity_used) values (v_meal, b.id, b.used);
    end if;
  end loop;
  return v_meal;
end $$;

-- 3. Undo a meal eaten today. The food goes back. Things bought for it stay in the kitchen, because they were bought.
-- Returns false if it is already gone, so tapping twice is safe.
create function public.undo_meal(p_meal_id uuid)
returns boolean language plpgsql security invoker set search_path = ''
as $$
declare
  m public.meals; i public.items; u record;
begin
  select * into m from public.meals where id = p_meal_id for update;
  if not found then return false; end if;
  if m.eaten_on <> public.india_today() then raise exception 'meal_too_old'; end if;

  for u in select item_id, quantity_used from public.meal_items where meal_id = p_meal_id order by item_id
  loop
    select * into i from public.items where id = u.item_id for update;
    if i.status = 'thrown' then raise exception 'item_thrown'; end if;   -- or the waste would be wrong
    update public.items set
      quantity_left = least(quantity_bought, quantity_left + u.quantity_used), status = 'in_stock', closed_on = null   -- never more than was bought
    where id = u.item_id;
  end loop;
  delete from public.meals where id = p_meal_id;
  return true;
end $$;

-- 4. Budget (feature 10): what was spent on food outside
create view public.monthly_outside_spending with (security_invoker = true) as
select user_id, date_trunc('month', eaten_on)::date as month, coalesce(sum(price), 0) as spent, count(*) filter (where price is null) as meals_without_price
from public.meals where source = 'outside' group by 1, 2;

-- 5. Sample kitchen (feature 14): removes only the samples, and the meals cooked with them
create function public.clear_sample_kitchen()
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  delete from public.meals m where m.user_id = auth.uid()
    and (m.is_sample or exists (select 1 from public.meal_items mi join public.items s on s.id = mi.item_id where mi.meal_id = m.id and s.is_sample));
  delete from public.items where user_id = auth.uid() and is_sample;
end $$;

revoke all on public.monthly_outside_spending from anon, authenticated;
grant select on public.monthly_outside_spending to authenticated;
revoke execute on function public.cook_meal(uuid, uuid, jsonb, jsonb, jsonb), public.undo_meal(uuid), public.clear_sample_kitchen() from public, anon;
grant execute on function public.cook_meal(uuid, uuid, jsonb, jsonb, jsonb), public.undo_meal(uuid), public.clear_sample_kitchen() to authenticated;
