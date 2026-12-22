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
