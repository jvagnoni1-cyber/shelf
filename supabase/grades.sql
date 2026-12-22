-- Shelf 12.37: finer conditions (Sealed, Like new, Good, Fair, Poor,
-- Ex-rental). Run once in the Supabase SQL editor; safe to run again.
-- Until it is run, grades stay on the device they were set on; new or
-- second-hand still syncs. Private like price: not in public_editions.
alter table public.editions add column if not exists grade text;
alter table public.editions drop constraint if exists editions_grade_check;
alter table public.editions add constraint editions_grade_check
  check (grade is null or grade in ('sealed', 'like-new', 'good', 'fair', 'poor', 'ex-rental'));
notify pgrst, 'reload schema';
