-- Shelf 12.28: shared barcodes. Run once in the Supabase SQL editor; safe to run again.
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
