-- Tria — charms on Mini City's Christmas tree (2.6)
-- NOTHING USES THIS SINCE 2026-12-25: the tree was taken out of Mini City. The
-- table is still in the database; this file is its record.
-- Run once in the Supabase dashboard → SQL Editor. Additive + idempotent, so
-- a re-run is harmless.
--
-- Zoe, 2026-12-20: "Make a closer up detail view for tapping the christmas
-- tree in mini city, allow people to add their own charms to it". A tap on the
-- tree opens it big in Tria (openTreeSheet); anyone signed in can hang up to
-- three of their Mini City or own charms on it, where they tap, and everyone sees them
-- until the tree comes down on January 6. Until this runs the close-up still
-- opens, but nothing hangs (Store.treeReady, off a select of this table:
-- PGRST205 before this file).
--
-- `season` is the year the tree went up (Nov 25 to Jan 6 on Utah's clock, so
-- January belongs to the year before); a new season starts bare and old rows
-- simply aren't asked for. `slot` 0 to 2 is how the three are held: one row a
-- slot, so a fourth can't be written. `x`, `y` are where on the tree's picture
-- (0 to 1, from its top left). `charm` is only Mini City's charms and your own
-- (Zoe, 2026-12-20: "no default tria charms just mini city and users charms"):
-- one of the thirteen animal keys, or one of the hanger's own sticker files
-- (stickers and their Mini), never Tria's firsts or free ones.
--
-- Readable by anyone signed in, unless one of you blocked the other (a charm
-- on the tree is as public as one on a face). Written and taken down only as
-- yourself. An account's delete takes its charms with it (cascade).

create table if not exists public.tree_charms (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  season     smallint not null,
  slot       smallint not null,
  charm      text not null,
  x          real not null,
  y          real not null,
  created_at timestamptz not null default now(),
  constraint tree_charms_slot unique (user_id, season, slot),
  constraint tree_charms_slot_range check (slot between 0 and 2),
  constraint tree_charms_season_range check (season between 2026 and 2200),
  constraint tree_charms_at check (x >= 0 and x <= 1 and y >= 0 and y <= 1),
  constraint tree_charms_valid check (
    charm = any(array['fox', 'rabbit', 'reindeer', 'mallard', 'magpie', 'heron', 'dolphin',
                      'orca', 'humpback', 'gull', 'hawk', 'goose', 'starling'])
    or charm ~ ('^i:' || user_id::text || '/sticker-[0-9]+\.png$'))
);

create index if not exists tree_charms_season on public.tree_charms (season);

alter table public.tree_charms enable row level security;

drop policy if exists "tree charms read" on public.tree_charms;
create policy "tree charms read" on public.tree_charms
  for select to authenticated using (
    user_id = auth.uid() or not public.is_blocked_pair(auth.uid(), user_id)
  );

drop policy if exists "tree charms hang self" on public.tree_charms;
create policy "tree charms hang self" on public.tree_charms
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "tree charms take down self" on public.tree_charms;
create policy "tree charms take down self" on public.tree_charms
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.tree_charms to authenticated;

-- VERIFY: as anon, GET /rest/v1/tree_charms?select=id&limit=1 answers []
-- (PGRST205 before this file).
