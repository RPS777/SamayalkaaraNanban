-- Run once, after 0002_outside_food_estimate.sql.
-- Lets a signed-in user delete their own account. Everything they saved goes with it.
-- It takes no input, so nobody can name someone else's account.
-- With this, the server never needs Supabase's secret key.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
