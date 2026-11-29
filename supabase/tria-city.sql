-- Tria City ───────────────────────────────────────────────────────────────────
-- Tria City is the Mini Games' city, where every resident of Tria has a home
-- (Zoe, 2026-11-28: "a solarpunk futuristic mini city housing all the
-- residents of Tria. Users can 'play' by creating a mini version of themselves
-- and an apartment"). One row per person: their Mini and their room, so both
-- follow them to another phone and their neighbours see the Mini they made.
-- Run in the Supabase dashboard → SQL Editor. Safe to run twice. schema.sql
-- folds it in for fresh installs. Until it runs, Store.cityReady is false: the
-- city still plays, each phone keeps its own Mini (localStorage), and everyone
-- else walks the city as a Mini guessed from their id.
--
-- `mini` is small numbers ({v: 2, skin, hair, hairC, eyes, eyeC, mouth,
-- cheeks, beard, glasses, hat, hatC, jewel, top, topC, print, outer, outerC,
-- bottom, botC, shoes, shoeC, carry}, about 300 bytes; a v1 Mini of eleven is
-- carried over by the game), checked by the game, never read by SQL. `room` is the
-- apartment ({v, floor, wall, items: []}); furnishing it comes later.
-- Which home is whose is not stored: the city lays residents into its towers
-- in the order their accounts were made.
--
-- Readable by anyone signed in, unless one of you blocked the other: a city's
-- Minis are as public as a profile's face. Written only as yourself. An
-- account's delete takes its home with it (cascade).

create table if not exists public.city_homes (
  user_id    uuid primary key references public.users(id) on delete cascade,
  mini       jsonb not null,
  room       jsonb,
  updated_at timestamptz not null default now(),
  constraint city_homes_mini check (jsonb_typeof(mini) = 'object' and octet_length(mini::text) <= 2000),
  constraint city_homes_room check (room is null or (jsonb_typeof(room) = 'object' and octet_length(room::text) <= 20000))
);

alter table public.city_homes enable row level security;

drop policy if exists "city homes read" on public.city_homes;
create policy "city homes read" on public.city_homes
  for select to authenticated using (
    user_id = auth.uid() or not public.is_blocked_pair(auth.uid(), user_id)
  );

drop policy if exists "city homes insert self" on public.city_homes;
create policy "city homes insert self" on public.city_homes
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "city homes update self" on public.city_homes;
create policy "city homes update self" on public.city_homes
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "city homes delete self" on public.city_homes;
create policy "city homes delete self" on public.city_homes
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.city_homes to authenticated;

-- VERIFY: as anon, GET /rest/v1/city_homes?select=user_id&limit=1 answers []
-- (it answers PGRST205 before this file). Signed in, you read every home but
-- those of people on either side of a block.
