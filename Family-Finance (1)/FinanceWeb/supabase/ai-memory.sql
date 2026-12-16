-- Run once in Supabase SQL Editor before deploying. No finance tables are changed.
begin;
create table if not exists public.ai_memory (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vocabulary jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint ai_memory_object check (jsonb_typeof(vocabulary) = 'object'),
  constraint ai_memory_size check (octet_length(vocabulary::text) <= 2097152)
);
alter table public.ai_memory enable row level security;
revoke all on public.ai_memory from public, anon, authenticated;
grant select, insert, update on public.ai_memory to authenticated;
drop policy if exists ai_memory_select_own on public.ai_memory;
create policy ai_memory_select_own on public.ai_memory for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists ai_memory_insert_own on public.ai_memory;
create policy ai_memory_insert_own on public.ai_memory for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists ai_memory_update_own on public.ai_memory;
create policy ai_memory_update_own on public.ai_memory for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Atomic merge; disjoint edits from different devices do not overwrite each other.
-- Legacy browser examples only fill missing keys; explicit changes take priority.
create or replace function public.sync_ai_memory(p_user_id uuid, p_changes jsonb default '{}'::jsonb, p_seed jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
  if auth.uid() is null or auth.uid() <> p_user_id or p_user_id is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_changes is null or p_seed is null or jsonb_typeof(p_changes) <> 'object' or jsonb_typeof(p_seed) <> 'object'
    or octet_length(p_changes::text) + octet_length(p_seed::text) > 2097152 then
    raise exception 'Invalid or oversized AI memory patch';
  end if;
  if exists (select 1 from (select * from jsonb_each(p_changes) union all select * from jsonb_each(p_seed)) e where char_length(e.key) not between 1 and 200 or jsonb_typeof(e.value) not in ('string','null') or (jsonb_typeof(e.value) = 'string' and char_length(e.value #>> '{}') not between 1 and 200)) then
    raise exception 'Invalid AI memory entry';
  end if;
  if p_changes = '{}'::jsonb and p_seed = '{}'::jsonb then
    select vocabulary into result from public.ai_memory where user_id = p_user_id;
    return coalesce(result, '{}'::jsonb);
  end if;
  insert into public.ai_memory as m (user_id, vocabulary)
  values (p_user_id, jsonb_strip_nulls(p_seed || p_changes))
  on conflict (user_id) do update set
    vocabulary = jsonb_strip_nulls(p_seed || m.vocabulary || p_changes), updated_at = now()
  returning vocabulary into result;
  return result;
end;
$$;
revoke all on function public.sync_ai_memory(uuid,jsonb,jsonb) from public, anon;
grant execute on function public.sync_ai_memory(uuid,jsonb,jsonb) to authenticated;
commit;
