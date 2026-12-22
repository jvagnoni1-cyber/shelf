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
