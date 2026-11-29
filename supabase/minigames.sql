-- Minigames ────────────────────────────────────────────────────────────────────
-- Tria's minigames keep their runs on the account (Zoe, 2026-11-28: "implement
-- it cleanly into Tria with users accounts"), so a best follows you to another
-- phone and your friends can see how far you got. One row per finished run.
-- Run in the Supabase dashboard → SQL Editor. Safe to run twice. schema.sql
-- folds it in for fresh installs. Until it runs, Store.gamesReady is false:
-- the games still play, and each phone keeps its own best (localStorage).
--
-- The two-player run itself needs NOTHING here. Its room is a Supabase
-- Realtime channel (broadcast for the moves, presence for who is in it), and
-- nothing of it is stored.
--
-- `game` is the game's slug (cyberdefense). `mode` is solo or duo. `score` is
-- the game's own measure (CyberDefense: waves held). `partner` is who you
-- played a duo run with. `detail` is the run's footnotes ({kills, mined}),
-- small and never read by SQL.
--
-- Readable by you, and by your mutual friends unless one of you blocked the
-- other: the Minigames page shows friends' bests beside yours. Nobody else
-- reads them, and no admin function counts them. Written only as yourself.
-- Scores are self-reported, so this is a board among friends, not a contest.
-- An account's delete takes its runs with it (cascade); a deleted partner
-- leaves the run with no partner.

create table if not exists public.game_runs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  game       text not null,
  mode       text not null,
  score      integer not null,
  partner    uuid references public.users(id) on delete set null,
  detail     jsonb,
  created_at timestamptz not null default now(),
  constraint game_runs_game check (game ~ '^[a-z0-9-]{1,32}$'),
  constraint game_runs_mode check (mode in ('solo', 'duo')),
  constraint game_runs_score check (score between 0 and 100000),
  constraint game_runs_partner check (partner is null or (mode = 'duo' and partner <> user_id)),
  constraint game_runs_detail check (detail is null or octet_length(detail::text) <= 2000)
);

create index if not exists game_runs_board_idx on public.game_runs (game, user_id, score desc);

alter table public.game_runs enable row level security;

drop policy if exists "game runs read self and friends" on public.game_runs;
create policy "game runs read self and friends" on public.game_runs
  for select to authenticated using (
    user_id = auth.uid()
    or (exists (select 1 from public.friends f1 join public.friends f2 on f2.a = f1.b and f2.b = f1.a
                 where f1.a = auth.uid() and f1.b = game_runs.user_id)
        and not public.is_blocked_pair(auth.uid(), user_id))
  );

drop policy if exists "game runs insert self" on public.game_runs;
create policy "game runs insert self" on public.game_runs
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "game runs delete self" on public.game_runs;
create policy "game runs delete self" on public.game_runs
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.game_runs to authenticated;

-- VERIFY: as anon, GET /rest/v1/game_runs?select=id&limit=1 answers [] (it
-- answers PGRST205 before this file). Signed in, you read your own runs and
-- your friends'.
