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
