-- Shelf 12.45: curated shelves. Run once in the Supabase SQL editor, after
-- privacy.sql; safe to run again.
-- Each shelf is private, open to anyone with its link, or public (also listed
-- on its owner's page). Only the owner can read the table; everyone else goes
-- through the two functions below, which never return a private shelf.
create table if not exists public.curated_shelves (
  -- One owner per id, ever, so nobody can answer for someone else's link.
  id text primary key check (id ~ '^[A-Za-z0-9]{12,24}$'),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title text not null default '' check (char_length(title) <= 60),
  description text not null default '' check (char_length(description) <= 400),
  films jsonb not null default '[]' check (jsonb_typeof(films) = 'array' and jsonb_array_length(films) <= 30 and octet_length(films::text) <= 60000),
  theme text not null default 'den' check (char_length(theme) <= 20),
  design text not null default 'cinematic' check (char_length(design) <= 20),
  bookends jsonb not null default '{}' check (jsonb_typeof(bookends) = 'object' and octet_length(bookends::text) <= 2000),
  visibility text not null default 'private' check (visibility in ('private', 'link', 'public')),
  made_at bigint not null default 0,
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists curated_shelves_owner_idx on public.curated_shelves (user_id);

alter table public.curated_shelves enable row level security;
drop policy if exists "people read their own shelves" on public.curated_shelves;
create policy "people read their own shelves" on public.curated_shelves for select to authenticated using (user_id = auth.uid());
drop policy if exists "people add their own shelves" on public.curated_shelves;
create policy "people add their own shelves" on public.curated_shelves for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "people change their own shelves" on public.curated_shelves;
create policy "people change their own shelves" on public.curated_shelves for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.curated_shelves from anon, public;
revoke all on public.curated_shelves from authenticated;
grant select, insert, update on public.curated_shelves to authenticated;
drop trigger if exists curated_shelves_touch on public.curated_shelves;
create trigger curated_shelves_touch before insert or update on public.curated_shelves for each row execute function public.touch_updated_at();

-- One shelf, for whoever has its link. `profile_open` says whether its
-- owner's page would open for this person too.
create or replace function public.curated_shelf(shelf_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id, 'title', c.title, 'description', c.description, 'films', c.films, 'theme', c.theme, 'design', c.design,
    'bookends', c.bookends, 'visibility', c.visibility, 'made_at', c.made_at,
    'username', p.username, 'display_name', p.display_name,
    'profile_open', p.share_link or (auth.uid() is not null and p.show_profile) or p.id is not distinct from auth.uid())
  from public.curated_shelves c join public.profiles p on p.id = c.user_id
  where c.id = curated_shelf.shelf_id and not c.deleted
    and (c.visibility in ('link', 'public') or c.user_id = auth.uid());
$$;
revoke all on function public.curated_shelf(text) from public;
grant execute on function public.curated_shelf(text) to anon, authenticated;

-- The public shelves on someone's page, for people who can open that page.
create or replace function public.public_shelves(name text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'description', c.description, 'films', c.films, 'theme', c.theme, 'design', c.design,
    'bookends', c.bookends, 'visibility', c.visibility, 'made_at', c.made_at) order by c.made_at desc), '[]'::jsonb)
  from public.curated_shelves c join public.profiles p on p.id = c.user_id
  where lower(p.username) = lower(public_shelves.name) and not c.deleted and c.visibility = 'public'
    and (p.share_link or (auth.uid() is not null and p.show_profile) or p.id = auth.uid());
$$;
revoke all on function public.public_shelves(text) from public;
grant execute on function public.public_shelves(text) to anon, authenticated;
notify pgrst, 'reload schema';
