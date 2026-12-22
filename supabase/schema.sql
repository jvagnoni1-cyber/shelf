-- Shelf accounts: profiles, synced collections and following.
-- Run once in the Supabase SQL editor (Dashboard > SQL Editor > New query).
-- It is safe to run again: everything is created only if missing.
--
-- Privacy model
--   * Everything a person saves lives in tables only they can read or write
--     (row level security: user_id = auth.uid()).
--   * Other signed-in people read through two views that expose only the
--     public columns: public_editions (no price, worth, notes, purchase date,
--     shop or condition) and public_user_state (no poster choices).
--   * Profiles and follows are readable by anyone signed in; each person can
--     only change their own.

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  show_worth boolean not null default false,
  worth numeric(12, 2) check (worth is null or worth >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_key on public.profiles (lower(username));

alter table public.profiles enable row level security;
drop policy if exists "profiles are visible to signed-in people" on public.profiles;
create policy "profiles are visible to signed-in people" on public.profiles for select to authenticated using (true);
drop policy if exists "people edit their own profile" on public.profiles;
create policy "people edit their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- A profile is made with the account, from the username given at sign-up.
-- A taken or invalid username stops the sign-up, so no account is left
-- without a profile.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    lower(coalesce(new.raw_user_meta_data ->> 'username', '')),
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 40)
  );
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Lets the sign-up form check a username before creating the account.
create or replace function public.username_available(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select lower(name) ~ '^[a-z0-9_]{3,20}$'
    and not exists (select 1 from public.profiles where lower(username) = lower(name));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------------------------------------------------------------- editions
create table if not exists public.editions (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  id text not null check (char_length(id) between 1 and 64),
  status text not null check (status in ('owned', 'wanted')),
  title text not null check (char_length(title) between 1 and 300),
  year integer check (year is null or year between 1870 and 2100),
  director text not null default '' check (char_length(director) <= 300),
  genre text not null default '' check (char_length(genre) <= 80),
  format text not null default '' check (char_length(format) <= 80),
  packaging text not null default '' check (char_length(packaging) <= 80),
  edition text not null default '' check (char_length(edition) <= 300),
  region text not null default '' check (char_length(region) <= 40),
  label text not null default '' check (char_length(label) <= 120),
  cover text not null default '' check (char_length(cover) <= 200),
  artwork_url text not null default '' check (char_length(artwork_url) <= 200),
  pressing_year text not null default '' check (char_length(pressing_year) <= 20),
  country text not null default '' check (char_length(country) <= 80),
  disc_count text not null default '' check (char_length(disc_count) <= 20),
  extras text not null default '' check (char_length(extras) <= 2000),
  added_at bigint not null default 0,
  -- Private: only the owner can read these (see public_editions).
  price numeric(10, 2) check (price is null or price >= 0),
  worth numeric(10, 2) check (worth is null or worth >= 0),
  condition text check (condition is null or condition in ('new', 'used')),
  source text not null default '' check (char_length(source) <= 60),
  bought_on text not null default '' check (char_length(bought_on) <= 20),
  notes text not null default '' check (char_length(notes) <= 5000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists editions_feed_idx on public.editions (user_id, added_at desc) where not deleted;

alter table public.editions enable row level security;
drop policy if exists "people read their own editions" on public.editions;
create policy "people read their own editions" on public.editions for select to authenticated using (user_id = auth.uid());
drop policy if exists "people add their own editions" on public.editions;
create policy "people add their own editions" on public.editions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "people change their own editions" on public.editions;
create policy "people change their own editions" on public.editions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "people remove their own editions" on public.editions;
create policy "people remove their own editions" on public.editions for delete to authenticated using (user_id = auth.uid());

-- The server stamps every change, so devices compare server times only.
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists editions_touch on public.editions;
create trigger editions_touch before insert or update on public.editions for each row execute function public.touch_updated_at();
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- What other people may see of a collection. The view runs with its owner's
-- rights (so it can read every row) but only ever returns these columns.
create or replace view public.public_editions with (security_invoker = false) as
  select user_id, id, status, title, year, director, genre, format, packaging, edition, region, label, cover, artwork_url,
         pressing_year, country, disc_count, extras, added_at
  from public.editions where not deleted;
revoke all on public.public_editions from anon, public;
grant select on public.public_editions to authenticated;

-- ---------------------------------------------------------------- shelf, ratings and looks
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  shelf jsonb not null default '[]' check (jsonb_typeof(shelf) = 'array' and jsonb_array_length(shelf) <= 10),
  ratings jsonb not null default '{}' check (jsonb_typeof(ratings) = 'object'),
  shelf_theme text not null default 'den' check (char_length(shelf_theme) <= 20),
  bookends jsonb not null default '{}' check (jsonb_typeof(bookends) = 'object'),
  -- Private
  poster_choices jsonb not null default '{}' check (jsonb_typeof(poster_choices) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
drop policy if exists "people read their own state" on public.user_state;
create policy "people read their own state" on public.user_state for select to authenticated using (user_id = auth.uid());
drop policy if exists "people add their own state" on public.user_state;
create policy "people add their own state" on public.user_state for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "people change their own state" on public.user_state;
create policy "people change their own state" on public.user_state for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop trigger if exists user_state_touch on public.user_state;
create trigger user_state_touch before insert or update on public.user_state for each row execute function public.touch_updated_at();

create or replace view public.public_user_state with (security_invoker = false) as
  select user_id, shelf, ratings, shelf_theme, bookends from public.user_state;
revoke all on public.public_user_state from anon, public;
grant select on public.public_user_state to authenticated;

-- ---------------------------------------------------------------- following
create table if not exists public.follows (
  follower_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  followee_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on public.follows (followee_id);
alter table public.follows enable row level security;
drop policy if exists "follows are visible to signed-in people" on public.follows;
create policy "follows are visible to signed-in people" on public.follows for select to authenticated using (true);
drop policy if exists "people follow as themselves" on public.follows;
create policy "people follow as themselves" on public.follows for insert to authenticated with check (follower_id = auth.uid());
drop policy if exists "people unfollow as themselves" on public.follows;
create policy "people unfollow as themselves" on public.follows for delete to authenticated using (follower_id = auth.uid());

-- Nothing here is for signed-out visitors.
revoke all on public.profiles, public.editions, public.user_state, public.follows from anon;
grant select, insert, update, delete on public.editions to authenticated;
grant select, insert, update on public.user_state to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.follows to authenticated;

-- ---------------------------------------------------------------- barcodes
-- Added in 12.28. Barcode → edition, shared by everyone: when someone saves
-- an edition they scanned, its barcode is stored here so the next person to
-- scan that case gets it at once. Nothing personal: who added a row is kept
-- for abuse handling only and nobody can read it. The first answer for a
-- barcode stays; there is no update.
create table if not exists public.barcodes (
  code text primary key check (code ~ '^[0-9]{8,14}$'),
  title text not null check (char_length(title) between 1 and 300),
  year integer check (year is null or year between 1870 and 2100),
  format text not null default '' check (char_length(format) <= 80),
  packaging text not null default '' check (char_length(packaging) <= 80),
  edition text not null default '' check (char_length(edition) <= 300),
  label text not null default '' check (char_length(label) <= 120),
  added_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.barcodes enable row level security;
drop policy if exists "barcodes are readable by everyone" on public.barcodes;
create policy "barcodes are readable by everyone" on public.barcodes for select to anon, authenticated using (true);
drop policy if exists "signed-in people add barcodes as themselves" on public.barcodes;
create policy "signed-in people add barcodes as themselves" on public.barcodes for insert to authenticated with check (added_by = auth.uid());
revoke all on public.barcodes from anon, authenticated, public;
grant select (code, title, year, format, packaging, edition, label) on public.barcodes to anon, authenticated;
grant insert (code, title, year, format, packaging, edition, label) on public.barcodes to authenticated;

-- ---------------------------------------------------------------- grades
-- Shelf 12.37: finer conditions (Sealed, Like new, Good, Fair, Poor,
-- Ex-rental). Run once in the Supabase SQL editor; safe to run again.
-- Until it is run, grades stay on the device they were set on; new or
-- second-hand still syncs. Private like price: not in public_editions.
alter table public.editions add column if not exists grade text;
alter table public.editions drop constraint if exists editions_grade_check;
alter table public.editions add constraint editions_grade_check
  check (grade is null or grade in ('sealed', 'like-new', 'good', 'fair', 'poor', 'ex-rental'));
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- shelf links
-- Shelf 12.41: a shelf link people can open without signing in. Run once in
-- the Supabase SQL editor; safe to run again.
-- Off until someone turns it on. Signed-out visitors still cannot read any
-- table: they can only ask this function for one username at a time, and it
-- answers only while that person's link is on. It returns what followers can
-- already see, less the collection's worth and who follows whom: never
-- prices, worth, notes, condition, shop, purchase date, email or account id.
alter table public.profiles add column if not exists share_link boolean not null default false;

create or replace function public.shared_shelf(name text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username,
    'display_name', p.display_name,
    'state', (
      select jsonb_build_object(
        'shelf', s.shelf, 'shelf_theme', s.shelf_theme, 'bookends', s.bookends,
        'ratings', coalesce((select jsonb_object_agg(r.key, r.value) from jsonb_each(s.ratings) r where r.key like 'e:%'), '{}'::jsonb))
      from public.user_state s where s.user_id = p.id),
    'editions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'status', e.status, 'title', e.title, 'year', e.year, 'director', e.director, 'genre', e.genre,
        'format', e.format, 'packaging', e.packaging, 'edition', e.edition, 'region', e.region, 'label', e.label,
        'cover', e.cover, 'artwork_url', e.artwork_url, 'disc_count', e.disc_count, 'added_at', e.added_at) order by e.added_at desc)
      from (select * from public.editions x where x.user_id = p.id and not x.deleted order by x.added_at desc limit 5000) e), '[]'::jsonb))
  from public.profiles p
  where lower(p.username) = lower(shared_shelf.name) and p.share_link;
$$;
revoke all on function public.shared_shelf(text) from public;
grant execute on function public.shared_shelf(text) to anon, authenticated;
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- privacy choices
-- Shelf 12.43: each person chooses who sees what. Run once in the Supabase
-- SQL editor, after share-link.sql; safe to run again.
-- Accounts that already exist keep showing what they show today. New accounts
-- start with their collection, wantlist and ratings hidden.
-- The choices are enforced here, not in the app: a hidden list is never sent.
alter table public.profiles add column if not exists show_profile boolean not null default true;
alter table public.profiles add column if not exists show_collection boolean not null default true;
alter table public.profiles add column if not exists show_wantlist boolean not null default true;
alter table public.profiles add column if not exists show_ratings boolean not null default true;
alter table public.profiles alter column show_collection set default false;
alter table public.profiles alter column show_wantlist set default false;
alter table public.profiles alter column show_ratings set default false;

-- Someone who can't be found is visible only to themselves.
drop policy if exists "profiles are visible to signed-in people" on public.profiles;
create policy "profiles are visible to signed-in people" on public.profiles for select to authenticated using (show_profile or id = auth.uid());

create or replace view public.public_editions with (security_invoker = false) as
  select e.user_id, e.id, e.status, e.title, e.year, e.director, e.genre, e.format, e.packaging, e.edition, e.region, e.label, e.cover, e.artwork_url,
         e.pressing_year, e.country, e.disc_count, e.extras, e.added_at
  from public.editions e join public.profiles p on p.id = e.user_id
  where not e.deleted and (e.user_id = auth.uid()
    or (p.show_profile and ((e.status = 'owned' and p.show_collection) or (e.status = 'wanted' and p.show_wantlist))));

create or replace view public.public_user_state with (security_invoker = false) as
  select s.user_id, s.shelf, case when p.show_ratings or s.user_id = auth.uid() then s.ratings else '{}'::jsonb end as ratings, s.shelf_theme, s.bookends
  from public.user_state s join public.profiles p on p.id = s.user_id
  where p.show_profile or s.user_id = auth.uid();

-- The shelf link follows the same choices. It works for someone who can't be
-- found in Shelf, so a link can be the only way in.
create or replace function public.shared_shelf(name text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username,
    'display_name', p.display_name,
    'show_collection', p.show_collection,
    'show_wantlist', p.show_wantlist,
    'state', (
      select jsonb_build_object(
        'shelf', s.shelf, 'shelf_theme', s.shelf_theme, 'bookends', s.bookends,
        'ratings', case when p.show_ratings then coalesce((select jsonb_object_agg(r.key, r.value) from jsonb_each(s.ratings) r where r.key like 'e:%'), '{}'::jsonb) else '{}'::jsonb end)
      from public.user_state s where s.user_id = p.id),
    'editions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'status', e.status, 'title', e.title, 'year', e.year, 'director', e.director, 'genre', e.genre,
        'format', e.format, 'packaging', e.packaging, 'edition', e.edition, 'region', e.region, 'label', e.label,
        'cover', e.cover, 'artwork_url', e.artwork_url, 'disc_count', e.disc_count, 'added_at', e.added_at) order by e.added_at desc)
      from (select * from public.editions x where x.user_id = p.id and not x.deleted
        and ((x.status = 'owned' and p.show_collection) or (x.status = 'wanted' and p.show_wantlist))
        order by x.added_at desc limit 5000) e), '[]'::jsonb))
  from public.profiles p
  where lower(p.username) = lower(shared_shelf.name) and p.share_link;
$$;
revoke all on function public.shared_shelf(text) from public;
grant execute on function public.shared_shelf(text) to anon, authenticated;
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- curated shelves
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

-- Shelf 12.46: the Explore page and saved shelves. Run once in the Supabase
-- SQL editor, after curated-shelves.sql; safe to run again.
-- Explore lists public shelves with a title and a film on them, by people who
-- let others find them. Link-only and private shelves are never listed.
create index if not exists curated_shelves_public_idx on public.curated_shelves (updated_at desc) where visibility = 'public' and not deleted;

create or replace function public.explore_shelves(term text default '', following boolean default false, skip integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  with listed as (
    select c.*, p.username, p.display_name, row_number() over (partition by c.user_id order by c.updated_at desc, c.id) as place
    from public.curated_shelves c join public.profiles p on p.id = c.user_id
    where c.visibility = 'public' and not c.deleted and p.show_profile
      and btrim(c.title) <> '' and jsonb_array_length(c.films) > 0
      and (not explore_shelves.following or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = c.user_id))
      and (btrim(explore_shelves.term) = ''
        or position(lower(btrim(explore_shelves.term)) in lower(c.title || ' ' || c.description || ' ' || p.username || ' ' || coalesce(p.display_name, ''))) > 0
        or exists (select 1 from jsonb_array_elements(c.films) f where position(lower(btrim(explore_shelves.term)) in lower(f->>'title')) > 0))
  ), page as (
    -- Without a search, nobody fills the page alone: four shelves each.
    select * from listed where btrim(explore_shelves.term) <> '' or explore_shelves.following or place <= 4
    order by updated_at desc, id offset greatest(explore_shelves.skip, 0) limit 24
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'title', title, 'description', description, 'films', films, 'theme', theme, 'design', design, 'bookends', bookends,
    'visibility', visibility, 'made_at', made_at, 'username', username, 'display_name', display_name) order by updated_at desc, id), '[]'::jsonb)
  from page;
$$;
revoke all on function public.explore_shelves(text, boolean, integer) from public;
grant execute on function public.explore_shelves(text, boolean, integer) to anon, authenticated;

-- Shelves someone keeps to come back to. Nobody can read or change the table
-- directly, and owners aren't told who saved theirs.
create table if not exists public.saved_shelves (
  user_id uuid not null references auth.users (id) on delete cascade,
  shelf_id text not null references public.curated_shelves (id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, shelf_id)
);
create index if not exists saved_shelves_shelf_idx on public.saved_shelves (shelf_id);
alter table public.saved_shelves enable row level security;
revoke all on public.saved_shelves from anon, authenticated, public;

-- Save (true), forget (false) or just ask (null). Answers whether it is saved.
-- Only someone else's shelf that is open right now can be saved; up to 300.
create or replace function public.save_shelf(shelf_id text, keep boolean default null) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return false; end if;
  if save_shelf.keep then
    insert into public.saved_shelves (user_id, shelf_id)
      select me, c.id from public.curated_shelves c
      where c.id = save_shelf.shelf_id and not c.deleted and c.visibility in ('link', 'public') and c.user_id <> me
        and (select count(*) from public.saved_shelves s where s.user_id = me) < 300
      on conflict do nothing;
  elsif not save_shelf.keep then
    delete from public.saved_shelves s where s.user_id = me and s.shelf_id = save_shelf.shelf_id;
  end if;
  return exists (select 1 from public.saved_shelves s where s.user_id = me and s.shelf_id = save_shelf.shelf_id);
end;
$$;
revoke all on function public.save_shelf(text, boolean) from public, anon;
grant execute on function public.save_shelf(text, boolean) to authenticated;

-- The shelves this person saved, latest first. One its owner has since made
-- private or removed is only counted, never shown.
create or replace function public.my_saved_shelves() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'shelves', coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'title', c.title, 'description', c.description, 'films', c.films, 'theme', c.theme, 'design', c.design, 'bookends', c.bookends,
      'visibility', c.visibility, 'made_at', c.made_at, 'username', p.username, 'display_name', p.display_name) order by s.saved_at desc, c.id)
      filter (where not c.deleted and c.visibility in ('link', 'public')), '[]'::jsonb),
    'closed', count(*) filter (where c.deleted or c.visibility = 'private'))
  from public.saved_shelves s join public.curated_shelves c on c.id = s.shelf_id join public.profiles p on p.id = c.user_id
  where s.user_id = auth.uid();
$$;
revoke all on function public.my_saved_shelves() from public, anon;
grant execute on function public.my_saved_shelves() to authenticated;
notify pgrst, 'reload schema';

-- Shelf 12.47: a copy's story, where it is kept and who has borrowed it.
-- Run once in the Supabase SQL editor; safe to run again. Until it is run,
-- these stay on the device they were written on.
-- Private like price and notes: not in public_editions or any shared link.
-- Photos never leave the device.
alter table public.editions add column if not exists copy_details jsonb;
alter table public.editions drop constraint if exists editions_copy_details_check;
alter table public.editions add constraint editions_copy_details_check
  check (copy_details is null or (jsonb_typeof(copy_details) = 'object' and octet_length(copy_details::text) <= 12000));
notify pgrst, 'reload schema';

-- Shelf 12.48: which films have been watched, and what is inside a box set.
-- Run once in the Supabase SQL editor; safe to run again. Until it is run,
-- these stay on the device they were set on.
-- A column of its own, so a device still on an older Shelf can't drop them.
-- Private like price and notes: not in public_editions or any shared link.
alter table public.editions add column if not exists viewing jsonb;
alter table public.editions drop constraint if exists editions_viewing_check;
alter table public.editions add constraint editions_viewing_check
  check (viewing is null or (jsonb_typeof(viewing) = 'object' and octet_length(viewing::text) <= 12000));
notify pgrst, 'reload schema';
