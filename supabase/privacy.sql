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
