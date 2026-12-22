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
