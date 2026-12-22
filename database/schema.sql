-- What is set up in Supabase for the optional account. One row per person, and each person reaches only their own.
create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  constraint state_is_object check (jsonb_typeof(state) = 'object'),
  constraint state_size check (pg_column_size(state) < 200000)
);
alter table public.progress enable row level security;
create policy "own row: read" on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "own row: insert" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own row: update" on public.progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own row: delete" on public.progress for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.progress from anon;
revoke truncate, references, trigger on public.progress from authenticated;
grant select, insert, update, delete on public.progress to authenticated;

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger progress_touch before update on public.progress for each row execute function public.touch_updated_at();

-- Lets a signed-in person remove their own account. Their progress row goes with it.
create function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- What visitors write in the small box at the end of the page. No name and no email are kept with it.
create table public.suggestions (
  id bigint generated always as identity primary key,
  suggestion text not null,
  sent_at timestamptz not null default now(),
  constraint suggestion_length check (char_length(suggestion) between 3 and 500)
);
-- closed to everyone: the only way in is the function below, and there is no way out except the owner's dashboard
alter table public.suggestions enable row level security;
revoke all on public.suggestions from anon, authenticated;
revoke all on sequence public.suggestions_id_seq from anon, authenticated;

-- 200 an hour is enough for a full school hall, and 20000 in all keeps the free database from being filled by a prank
create function public.send_suggestion(words text) returns void language plpgsql security definer set search_path = '' as $$
declare t text := btrim(coalesce(words, ''), E' \n\r\t');
begin
  if char_length(t) not between 3 and 500 then raise exception 'length' using errcode = 'PT400'; end if;
  if (select count(*) from public.suggestions where sent_at > now() - interval '1 hour') >= 200
    or (select count(*) from public.suggestions) >= 20000 then raise exception 'too many' using errcode = 'PT429'; end if;
  insert into public.suggestions (suggestion) values (t);
end $$;
revoke all on function public.send_suggestion(text) from public;
grant execute on function public.send_suggestion(text) to anon, authenticated;
