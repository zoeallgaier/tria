-- Tria: dailies people write (2.6.1)
-- Run once in the Supabase dashboard → SQL Editor, AFTER admin-dashboard.sql,
-- daily-analytics.sql and admin-dailies.sql. Additive and safe to re-run.
-- (Re-running daily-analytics.sql puts back its own metrics.daily_occurrences,
-- which knows nothing of these: run this file again after it.)
--
-- Zoe, 2026-12-23: "Dailies should be user-submitted. make it so I can use our
-- automated dailies with a failsafe in case a raunchy question gets submitted.
-- ban swear words slurs, etc other than PG."
--
-- HOW IT GOES
--   1. From 2027-01-01 (the day after app.js's SEASON ends), and every seventh
--      day after, the daily is "What should the next daily be?" (ASK_DAILY in
--      app.js). An answer is an ordinary note tagged `daily-next`.
--   2. A trigger reads that note. Not PG, too short or too long, and the post is
--      refused. Otherwise its words join the queue here, one a person a week.
--      Deleting the post takes a question that hasn't run out of the queue, and
--      editing it changes the question.
--   3. Every hour schedule_dailies() fills the day after tomorrow, if it is
--      empty, with the longest waiting question of whoever has been asked least.
--      That leaves about a day to read it on the admin's Dailies page and pull it.
--   4. THE FAILSAFE: a day with no question here, or one that was pulled, is
--      simply the app's own automated daily (DAILIES). So is every day if this
--      file never runs, or the clock stops.
--
-- KEPT EQUAL BY HAND with app.js: 157 is ASK_FIRST_DAY, 7 is ASK_EVERY, and
-- 2026-07-28 is DAILY_EPOCH (day 0). A day is a whole number from there.

-- ── 1. Is it PG? ────────────────────────────────────────────────────────────
-- Whole words with their usual endings, so "class", "cocktail" and "Scunthorpe"
-- pass; a few that are never innocent are caught inside other words too. It sees
-- through stretching (fuuuck), number spelling (sh1t), stars (f**k), spacing
-- (f u c k), accents, invisible characters and a few Cyrillic lookalikes. PG
-- words (damn, hell, heck, crap, butt, fart, sucks) are fine. A link, an email
-- or an @handle is refused as well: a question is only words.
-- TO ADD A WORD: put it in one of the arrays and run the file again.
create or replace function public.daily_words_ok(raw text) returns boolean
language plpgsql immutable set search_path = public as $$
declare
  -- caught with any usual ending: fuck, fucks, fucked, fucking, fuckers
  stems constant text[] := array[
    'shit', 'shite', 'ass', 'arse', 'bitch', 'piss', 'dick', 'whore', 'slut', 'wank', 'bastard',
    'bollock', 'skank', 'thot', 'jizz', 'masturbat', 'masturbate', 'porn', 'porno', 'orgasm', 'dildo', 'boner',
    'penis', 'penise', 'vagina', 'vulva', 'clit', 'genital', 'testicle', 'nipple', 'erection', 'erotic',
    'fetish', 'kink', 'sext', 'sex', 'sexual', 'sexually', 'nude', 'naked', 'horny', 'horni', 'milf', 'threesome',
    'foreplay', 'stripper', 'condom', 'virgin', 'virginity', 'ejaculat', 'ejaculate', 'fap',
    'rape', 'rapist', 'molest', 'pedo', 'pedophile', 'paedophile', 'incest',
    'fag', 'dyke', 'trannie', 'tranny', 'kike', 'chink', 'gook', 'wetback', 'beaner', 'coon',
    'raghead', 'towelhead', 'negro', 'redskin', 'retard', 'spaz', 'lesbo', 'shemale', 'paki',
    'gypped', 'midget', 'nazi', 'cocaine', 'heroin', 'meth'];
  -- caught only as written, because an ending makes an ordinary word (cocky, prickly, titan)
  exact constant text[] := array[
    'cock', 'cocks', 'prick', 'pricks', 'pussy', 'pussies', 'tits', 'titty', 'titties', 'boob', 'boobs', 'boobies',
    'cum', 'cums', 'cumming', 'cumshot', 'cunt', 'cunts', 'twat', 'twats', 'anal', 'anus', 'oral sex', 'homo', 'homos',
    'jap', 'japs', 'squaw', 'injun', 'nig', 'nigs', 'spic', 'spics', 'tard', 'tards', 'raped', 'raping', 'kys', 'nsfw', 'bdsm', 'hentai', 'onlyfans', 'stfu', 'milfs',
    'wtf', 'lmfao', 'suicide', 'suicidal', 'panties', 'lingerie', 'strip club', 'body count', 'one night stand',
    'kill yourself', 'kill myself', 'kill themselves', 'turns you on', 'turn you on', 'turned you on',
    'get laid', 'got laid', 'getting laid', 'hand job', 'blow job', 'rim job', 'child porn', 'cp', 'jailbait', 'lolicon'];
  -- caught anywhere, inside another word too
  anywhere constant text[] := array[
    'fuck', 'phuck', 'nigger', 'nigga', 'faggot', 'bullshit', 'dipshit', 'horseshit', 'shithead', 'shithole',
    'asshole', 'arsehole', 'dumbass', 'jackass', 'dickhead', 'motherf', 'blowjob', 'handjob', 'rimjob', 'cocksuck', 'pornhub'];
  endings constant text := '(s|es|ed|er|ers|ing|in|y|ty|ies|ier|iest|ish|ting|ted|ter|ters)?';
  base text;
  plain text;
  leet text;
  w text;
  loose text;
  apart text;
begin
  base := lower(coalesce(raw, ''));
  base := regexp_replace(base, '[' || chr(173) || chr(8203) || chr(8204) || chr(8205) || chr(8206) || chr(8207)
                                   || chr(8288) || chr(65279) || ']', '', 'g');
  base := translate(base, 'àáâãäåāèéêëēìíîïīòóôõöōùúûüūçñýÿ', 'aaaaaaaeeeeeiiiiioooooouuuuucnyy');
  base := translate(base, 'аеорсухі', 'aeopcyxi');            -- Cyrillic letters that look Latin
  if base ~ '(https?:|www\.|@[a-z0-9_]|[a-z0-9]\.(com|net|org|io|co|app|xyz|me|tv|gg)\M)' then return false; end if;
  if base ~ '[a-z][*#%]+[a-z]' or base ~ '\m[a-z][*]{2,}' then return false; end if;   -- f**k, s#it, f***
  base := replace(replace(base, '’', ''''), '''', '');        -- "what's" is one word

  -- innocent as a pair
  base := regexp_replace(base, '\m(maine coons?|extra virgin|virgin islands?|virgin river)\M', ' ', 'g');

  plain := regexp_replace(base, '[^a-z]+', ' ', 'g');
  leet  := regexp_replace(translate(base, '013457@$!|', 'oieastasii'), '[^a-z]+', ' ', 'g');

  foreach w in array stems loop
    loose := regexp_replace(w, '([a-z])', '\1+', 'g');        -- each letter once or more
    if plain ~ ('\m' || loose || endings || '\M') or leet ~ ('\m' || loose || endings || '\M') then return false; end if;
  end loop;
  foreach w in array exact loop
    loose := regexp_replace(w, '([a-z])', '\1+', 'g');
    if plain ~ ('\m' || loose || '\M') or leet ~ ('\m' || loose || '\M') then return false; end if;
  end loop;
  foreach w in array anywhere loop
    loose := regexp_replace(w, '([a-z])', '\1+', 'g');
    if plain ~ loose or leet ~ loose then return false; end if;
  end loop;
  -- spelled out with spaces or dots: every letter on its own
  foreach w in array (stems || exact || anywhere) loop
    if length(w) < 3 then continue; end if;
    apart := '\m' || regexp_replace(regexp_replace(w, '[^a-z]', '', 'g'), '([a-z])(?=.)', '\1 ', 'g') || '\M';
    if plain ~ apart or leet ~ apart then return false; end if;
  end loop;
  return true;
end $$;
revoke all on function public.daily_words_ok(text) from public, anon, authenticated;

-- A note is stored as its HTML: the words alone, on one line.
create or replace function public.daily_plain(html text) returns text
language sql immutable set search_path = public as $$
  select btrim(regexp_replace(
    replace(replace(replace(replace(replace(replace(
      regexp_replace(coalesce(html, ''), '<[^>]*>', ' ', 'g'),
      '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'),
    '\s+', ' ', 'g'))
$$;
revoke all on function public.daily_plain(text) from public, anon, authenticated;

-- ── 2. The queue ────────────────────────────────────────────────────────────
create table if not exists public.daily_questions (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,            -- its tag is `daily-<slug>`
  user_id    uuid references public.users(id) on delete set null,
  post_id    uuid references public.posts(id) on delete set null,
  prompt     text not null check (char_length(prompt) between 8 and 120),
  on_day     int,                             -- the day it runs; null while it waits
  pulled_at  timestamptz,                     -- Zoe took it out
  created_at timestamptz not null default now()
);
create unique index if not exists daily_questions_one_a_day on public.daily_questions (on_day) where on_day is not null;
create index if not exists daily_questions_post on public.daily_questions (post_id);
create index if not exists daily_questions_user on public.daily_questions (user_id);

create or replace function public.daily_today() returns int
language sql stable set search_path = public as $$
  select (now() at time zone 'utc')::date - date '2026-07-28'
$$;
revoke all on function public.daily_today() from public;
grant execute on function public.daily_today() to anon, authenticated;

alter table public.daily_questions enable row level security;
-- What has run, and tomorrow's so a phone already holds it (the day starts in
-- the Pacific well before it does here). Never the queue, never a pulled one,
-- and no client writes at all: the triggers below do.
drop policy if exists "daily questions read" on public.daily_questions;
create policy "daily questions read" on public.daily_questions
  for select to anon, authenticated using (
    on_day is not null and pulled_at is null and on_day <= public.daily_today() + 1
  );
revoke all on public.daily_questions from anon, authenticated;
grant select (slug, prompt, on_day) on public.daily_questions to anon;
grant select (slug, prompt, on_day, user_id) on public.daily_questions to authenticated;

-- ── 3. An answer to the ask is a question ───────────────────────────────────
create or replace function public.daily_next_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare q text;
begin
  if tg_op = 'UPDATE' then
    if new.note is not distinct from old.note and new.title is not distinct from old.title
       and new.tags is not distinct from old.tags then return new; end if;
  end if;
  if not public.daily_words_ok(coalesce(new.title, '') || ' . ' || public.daily_plain(new.note)) then
    raise exception 'daily_not_pg' using errcode = 'P0001';
  end if;
  q := coalesce(nullif(public.daily_plain(new.note), ''), public.daily_plain(new.title));
  if char_length(q) not between 8 and 120 then
    raise exception 'daily_length' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function public.daily_next_file() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  q text := coalesce(nullif(public.daily_plain(new.note), ''), public.daily_plain(new.title));
  d int := (new.created_at at time zone 'utc')::date - date '2026-07-28';
begin
  if tg_op = 'UPDATE' then
    update public.daily_questions set prompt = q
     where post_id = new.id and on_day is null and prompt is distinct from q;
    return null;
  end if;
  -- only around an ask day (a day either side, for the world's clocks)
  if d < 156 or (d - 156) % 7 > 2 then return null; end if;
  if exists (select 1 from public.daily_questions
              where user_id = new.author and post_id is not null     -- a suggestion (daily-suggest.sql) has none
                and created_at > now() - interval '5 days') then return null; end if;
  insert into public.daily_questions (slug, user_id, post_id, prompt)
  values ('q-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10), new.author, new.id, q);
  return null;
end $$;

create or replace function public.daily_next_gone() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.daily_questions where post_id = old.id and on_day is null and pulled_at is null;
  return old;
end $$;
revoke all on function public.daily_next_check() from public, anon, authenticated;
revoke all on function public.daily_next_file() from public, anon, authenticated;
revoke all on function public.daily_next_gone() from public, anon, authenticated;

-- Each fires only for a post wearing the ask's tag, so no other post meets this.
drop trigger if exists daily_next_check on public.posts;
create trigger daily_next_check before insert or update on public.posts
  for each row when ('daily-next' = any(new.tags) and new.type not in ('repost', 'activity'))
  execute function public.daily_next_check();
drop trigger if exists daily_next_file on public.posts;
create trigger daily_next_file after insert or update on public.posts
  for each row when ('daily-next' = any(new.tags) and new.type not in ('repost', 'activity'))
  execute function public.daily_next_file();
drop trigger if exists daily_next_gone on public.posts;
create trigger daily_next_gone before delete on public.posts
  for each row when ('daily-next' = any(old.tags))
  execute function public.daily_next_gone();

-- ── 4. The clock ────────────────────────────────────────────────────────────
create or replace function public.schedule_dailies() returns void
language plpgsql security definer set search_path = public as $$
declare
  d int := public.daily_today() + 2;
  r record;
begin
  if d < 157 or (d - 157) % 7 = 0 then return; end if;                     -- the season's, or an ask day
  if exists (select 1 from public.daily_questions where on_day = d) then return; end if;   -- filled, or pulled
  for r in
    select q.id, q.prompt from public.daily_questions q
     where q.on_day is null and q.pulled_at is null
       and not exists (select 1 from public.daily_questions x
                        where x.on_day is not null and lower(x.prompt) = lower(q.prompt))
     order by (select count(*) from public.daily_questions x
                where x.user_id = q.user_id and x.on_day is not null), q.created_at
  loop
    if public.daily_words_ok(r.prompt) then                                -- the list may have grown since
      update public.daily_questions set on_day = d where id = r.id;
      return;
    end if;
  end loop;
end $$;
revoke all on function public.schedule_dailies() from public, anon, authenticated;

create extension if not exists pg_cron;
do $$
begin
  perform cron.unschedule('tria-daily-questions') from cron.job where jobname = 'tria-daily-questions';
end $$;
select cron.schedule('tria-daily-questions', '23 * * * *', 'select public.schedule_dailies()');

-- ── 5. The admin's Dailies page ─────────────────────────────────────────────
create or replace function public.admin_daily_questions() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only Tria''s team can see that.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'today', public.daily_today(),
    'questions', coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id, 'prompt', q.prompt, 'by', u.username, 'onDay', q.on_day,
      'day', date '2026-07-28' + q.on_day, 'pulled', q.pulled_at is not null, 'at', q.created_at)
      order by q.on_day nulls last, q.created_at), '[]'))
    into res
    from public.daily_questions q left join public.users u on u.id = q.user_id
   where q.on_day is null or q.on_day >= public.daily_today() - 1;
  return res;
end $$;
-- Pull a question (its day, today included, falls back to the automated daily),
-- or put a pulled one back in the queue.
create or replace function public.admin_pull_daily(question uuid, pull boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Only Tria''s team can do that.' using errcode = '42501';
  end if;
  if pull then
    update public.daily_questions set pulled_at = now() where id = question and pulled_at is null;
  else
    update public.daily_questions set pulled_at = null, on_day = null where id = question and pulled_at is not null;
  end if;
end $$;
revoke all on function public.admin_daily_questions() from public, anon;
revoke all on function public.admin_pull_daily(uuid, boolean) from public, anon;
grant execute on function public.admin_daily_questions() to authenticated;
grant execute on function public.admin_pull_daily(uuid, boolean) to authenticated;

-- ── 6. The numbers know who asked what ──────────────────────────────────────
-- daily-analytics.sql's view, with these days in front of the rotation: the
-- season first, then the ask, then a person's question, then the rotation.
create or replace view metrics.daily_occurrences as
select
  o.day_number,
  (row_number() over (partition by o.slug order by o.on_date))::int as run_no,
  o.on_date, o.weekday, o.idx, o.slug, o.type, o.kind, o.prompt, o.opens, o.closes
from (
  select
    g.day_number,
    g.on_date,
    to_char(g.on_date, 'Dy')                              as weekday,
    case when s.slug is not null then 1000 + s.i when a.ask then 2000
         when q.slug is not null then 3000 + g.day_number else p.idx end as idx,
    case when s.slug is not null then s.slug when a.ask then 'next'
         else coalesce(q.slug, p.slug) end                as slug,
    case when s.slug is not null then s.type when a.ask or q.slug is not null then 'note' else p.type end as type,
    case when s.slug is not null then s.kind when a.ask or q.slug is not null then 'report' else p.kind end as kind,
    case when s.slug is not null then s.prompt when a.ask then 'What should the next daily be?'
         else coalesce(q.prompt, p.prompt) end            as prompt,
    (g.on_date::timestamp) at time zone c.tz              as opens,
    ((g.on_date + 1)::timestamp) at time zone c.tz        as closes
  from metrics.daily_config c
  cross join metrics.daily_season_config sc
  cross join lateral (
    select
      gs.ts::date                                         as on_date,
      (gs.ts::date - c.epoch)                             as day_number
    from generate_series(
           c.epoch::timestamp,
           (now() at time zone c.tz)::date::timestamp,
           interval '1 day') as gs(ts)
  ) g
  cross join lateral (select g.day_number >= 157 and (g.day_number - 157) % 7 = 0 as ask) a
  join metrics.daily_prompts p on p.idx = g.day_number % c.cycle_days
  left join metrics.daily_season s on s.i = g.day_number - sc.first_day
  left join public.daily_questions q on q.on_day = g.day_number and q.pulled_at is null
) o;

-- VERIFY: as anon, GET /rest/v1/daily_questions?select=slug&limit=1 answers []
-- (PGRST205 before this file), and:
select public.daily_words_ok('What should everyone stop doing immediately?') as fine,
       public.daily_words_ok('what the f**k') as refused,
       (select count(*) from cron.job where jobname = 'tria-daily-questions') as clock;
