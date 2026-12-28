-- Checks the database setup. Changes nothing, so run it as often as you like.
-- Every row should say PASS.
with app_tables(name) as (
  values ('ingredients'), ('profiles'), ('items'), ('dishes'), ('meals'), ('meal_items'), ('ai_usage')
), checks(step, what, ok) as (
  select 1, 'All 7 tables exist',
    (select count(*) from app_tables where to_regclass('public.' || name) is not null) = 7
  union all
  select 2, 'Row rules are switched on for all 7 tables',
    (select count(*) from app_tables join pg_class on oid = to_regclass('public.' || name) where relrowsecurity) = 7
  union all
  select 3, 'Each table has its row rule',
    (select count(distinct tablename) from pg_policies join app_tables on tablename = name where schemaname = 'public') = 7
  union all
  select 4, 'Signed-out visitors cannot touch any table',
    (select count(*) from app_tables where to_regclass('public.' || name) is not null
       and has_table_privilege('anon', to_regclass('public.' || name), 'select, insert, update, delete')) = 0
  union all
  select 5, 'Signed-in users can read all 7 tables',
    (select count(*) from app_tables where to_regclass('public.' || name) is not null
       and has_table_privilege('authenticated', to_regclass('public.' || name), 'select')) = 7
  union all
  select 6, 'The 3 totals views follow the row rules',
    (select count(*) from pg_class where relnamespace = 'public'::regnamespace
       and relname in ('monthly_spending', 'monthly_waste', 'daily_food')
       and 'security_invoker=true' = any (reloptions)) = 3
  union all
  select 7, 'File 0002 was run (outside food estimate)',
    exists (select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'meals' and column_name = 'kcal_is_estimate')
  union all
  select 8, 'File 0003 was run, and only signed-in users can use the functions',
    coalesce((select count(*) = 2 and bool_and(has_function_privilege('authenticated', oid, 'execute')
                and not has_function_privilege('anon', oid, 'execute'))
       from pg_proc where pronamespace = 'public'::regnamespace
       and proname in ('use_ai_request', 'delete_my_account')), false)
  union all
  select 9, 'File 0004 was run (columns for all features)',
    (select count(*) = 8 from information_schema.columns where table_schema = 'public' and (table_name, column_name) in (
      ('ingredients', 'names'), ('ingredients', 'unit'), ('dishes', 'translations'), ('meals', 'price'), ('profiles', 'counted_tastes'),
      ('items', 'may_contain'), ('items', 'is_sample'), ('meals', 'is_sample')))
  union all
  select 10, 'File 0005 was run (83 groceries in the ingredient list)', (select count(*) >= 83 from public.ingredients)
  union all
  select 11, 'File 0006 was run (basics, cooking and undo), for signed-in users only',
    coalesce((select count(*) = 3 and bool_and(has_function_privilege('authenticated', oid, 'execute')
                and not has_function_privilege('anon', oid, 'execute'))
       from pg_proc where pronamespace = 'public'::regnamespace
       and proname in ('cook_meal', 'undo_meal', 'clear_sample_kitchen')), false)
    and coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.finished_basics')), false)
  union all
  select 12, 'File 0007 was run (Nanban, the character)',
    (select count(*) = 2 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name in ('nanban_language', 'nanban_on'))
)
select step, what, case when ok then 'PASS' else 'FAIL' end as result from checks order by step;
