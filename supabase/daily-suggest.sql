-- Tria: a daily suggested any day (2.6.1)
-- Run once in the Supabase dashboard → SQL Editor, AFTER daily-questions.sql.
-- Additive and safe to re-run.
--
-- Zoe, 2026-12-24: "we need an input available at all times for people to type
-- new dailies to add."
--
-- The field under the daily's stack calls suggest_daily with the words. They
-- join the same queue the Friday ask fills, held to the same PG check, and are
-- scheduled, pulled and counted by everything already there. It is not a post:
-- nobody but the admin's Dailies page sees one until it runs.
--
-- It answers a word, never an error, for anything a person can fix:
--   ok, length (not 8 to 120 characters), not_pg, asked (it is waiting already,
--   or has been asked), full (three of yours are waiting; one Zoe pulled this
--   week counts, so a refused idea can't be poured back in).
-- The app calls it once with nothing in it to learn that this file has run.

create or replace function public.suggest_daily(question text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  q text := btrim(regexp_replace(coalesce(question, ''), '\s+', ' ', 'g'));
begin
  if me is null or not exists (select 1 from public.users where id = me) then
    raise exception 'Sign in to suggest a daily.' using errcode = '42501';
  end if;
  if char_length(q) not between 8 and 120 then return 'length'; end if;
  if not public.daily_words_ok(q) then return 'not_pg'; end if;
  perform pg_advisory_xact_lock(hashtext('suggest_daily'), hashtext(me::text));   -- two taps at once count as two
  if (select count(*) from public.daily_questions
       where user_id = me and on_day is null
         and (pulled_at is null or pulled_at > now() - interval '7 days')) >= 3 then return 'full'; end if;
  if exists (select 1 from public.daily_questions where lower(prompt) = lower(q)) then return 'asked'; end if;
  insert into public.daily_questions (slug, user_id, prompt)
  values ('q-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10), me, q);
  return 'ok';
end $$;
revoke all on function public.suggest_daily(text) from public, anon;
grant execute on function public.suggest_daily(text) to authenticated;

-- The Friday ask files one a person a week. A suggestion has no post, and must
-- not use that one up. (Kept equal by hand with daily-questions.sql.)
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
              where user_id = new.author and post_id is not null
                and created_at > now() - interval '5 days') then return null; end if;
  insert into public.daily_questions (slug, user_id, post_id, prompt)
  values ('q-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10), new.author, new.id, q);
  return null;
end $$;
revoke all on function public.daily_next_file() from public, anon, authenticated;

-- VERIFY: as anon, POST /rest/v1/rpc/suggest_daily {"question":""} answers 42501
-- (PGRST202 before this file).
