-- Optional one-time migration for an EXISTING Supabase project.
-- Back up categories, trips and budgets first. Run in Supabase SQL Editor.
-- This transaction refuses to merge two budget limits without your decision.
begin;
lock table public.categories, public.trips, public.budgets in share row exclusive mode;
do $$
begin
  if not exists (select 1 from public.categories where name = 'Kendaraan')
     and not exists (select 1 from public.trips where category = 'Kendaraan')
     and not exists (select 1 from public.budgets where category = 'Kendaraan') then
    return;
  end if;
  if exists (select 1 from public.budgets where category = 'Kendaraan')
     and exists (select 1 from public.budgets where category = 'Transport') then
    raise exception 'Both Kendaraan and Transport have budget rows. Choose which budget limit to keep before merging. No data changed.';
  end if;
  -- Create the new category first, so text-based foreign keys remain valid.
  if not exists (select 1 from public.categories where name = 'Transport') then
    insert into public.categories (name) values ('Transport');
  end if;
  update public.trips set category = 'Transport' where category = 'Kendaraan';
  update public.budgets set category = 'Transport' where category = 'Kendaraan';
  delete from public.categories where name = 'Kendaraan';
end $$;
commit;
