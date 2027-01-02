-- ── Coins ───────────────────────────────────────────────────────────────────
-- Mini City's coins (Zoe, 2027-01-01: "we need a point or coin system built
-- into mini city to earn kin and mini extras, outfits, etc and especially
-- apartment customization. The coins should be earned by interacting with the app
-- and others. exploring the city and espeically just using and posting on tria
-- and espeically espeacially sharing tria with a friend. a little healthy
-- friction to encourage users").
-- Run in the Supabase SQL editor. Additive and safe to run twice. It hangs off
-- invite_redemptions (add-invites.sql), messages, game_runs and user_days only
-- where those tables exist; all four are live. Until it runs, Store.coinsReady is false and
-- everything in Mini City is free, as it always was.
--
-- ONE TABLE, A LEDGER. Every coin that ever moved is a row, and a balance is
-- their sum, so there is no number anywhere to drift from what happened. What
-- you own is the same table: a thing bought is a row with its price taken off,
-- a thing that was already yours is a row at nought.
--
-- NOBODY WRITES IT FROM A CLIENT. Coins for using Tria are given by triggers on
-- the rows Tria already writes (a post, a comment, a friendship), so there is
-- nothing for the app to claim and nothing to forge. Only the three the
-- database can't see (walking into a part of the city, finding an animal,
-- picking a coin up off the street) are asked for, each under a cap.
--
-- A COIN NEVER STANDS IN THE WAY OF THE THING IT IS FOR. Every trigger swallows
-- its own errors: a fault in here costs somebody ten coins, never their post,
-- their comment or their account.
--
-- WHAT EARNS NOTHING, on purpose: likes (a like is a heart and nothing else),
-- being liked, commented on or added to anything (that would be a popularity
-- score), a bare repost, and coming back many days in a row. There are no
-- streaks, nothing runs out, and a day off costs nothing.
--
-- THE PRICES ARE THE GAME'S (games/triacity, `priceOf`), and the server takes
-- its word for them within bounds. A forged price buys somebody a cheaper
-- pretend sofa, and city_homes has always been its owner's to write as they
-- like, so a second copy of 700 prices in here would guard nothing and drift.

create table if not exists public.coin_ledger (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  amount     integer not null,
  -- post, daily, comment, join, message, open, run, friend, invite,
  -- invite_post, joined, place, animal, street, start (all in); buy (out);
  -- gift, kept (nought)
  kind       text not null,
  -- What it was for: a post's id, a friend's, a day, a thing's key. With `kind`
  -- it is what makes every one of these happen once.
  ref        text not null,
  created_at timestamptz not null default now(),
  constraint coin_ledger_once unique (user_id, kind, ref),
  constraint coin_ledger_amount check (amount between -1000 and 1000),
  constraint coin_ledger_words check (kind ~ '^[a-z_]{1,20}$' and char_length(ref) between 1 and 80)
);
create index if not exists coin_ledger_day_idx on public.coin_ledger (user_id, kind, created_at desc);
-- who brought somebody in, asked on every post they make
create index if not exists coin_ledger_invite_idx on public.coin_ledger (ref) where kind = 'invite';

-- No policy and no grant: my_coins() is the only way to read it, and it only
-- ever answers about you. What someone has is nobody else's business.
alter table public.coin_ledger enable row level security;
revoke all on public.coin_ledger from anon, authenticated;

-- ── What things pay ─────────────────────────────────────────────────────────
-- kind → [coins, how many a day (null: no cap, once each)]. THE ONE PLACE, read
-- by the triggers and handed to the app, so its list of ways to earn is never
-- out of step. Sharing Tria is worth the most by a long way: a friend who joins
-- and posts is most of a whole new look for a home.
create or replace function public.coin_pay()
returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object(
    'invite',      jsonb_build_array(150, null),   -- a friend joined with your link
    'invite_post', jsonb_build_array(100, null),   -- and shared their first post
    'joined',      jsonb_build_array(100, null),   -- you joined with a friend's
    'friend',      jsonb_build_array(20, null),    -- a new friend, each of you, once a pair
    'post',        jsonb_build_array(10, 3),
    'daily',       jsonb_build_array(10, 1),       -- on top of the post it is
    'comment',     jsonb_build_array(3, 5),        -- one a post, on someone else's
    'join',        jsonb_build_array(2, 5),        -- a poll voted in, a plan answered
    'message',     jsonb_build_array(2, 3),        -- one a chat a day
    'open',        jsonb_build_array(5, 1),
    'run',         jsonb_build_array(5, 1),        -- a CyberDefense run
    'place',       jsonb_build_array(10, null),    -- each part of the city, the first time
    'animal',      jsonb_build_array(15, null),    -- each animal, the first time
    'street',      jsonb_build_array(2, 6)         -- the day's coins lying about
  );
$$;

-- A day is a day in New York, as the admin numbers' is (metrics.tz).
create or replace function public.coin_day(p_at timestamptz default now())
returns date language sql stable set search_path = public as $$
  select (p_at at time zone 'America/New_York')::date;
$$;

-- Give some. Answers what was given, nought when it was already, or the day's
-- is done. Two at the same moment can step one over a day's cap, which is ten
-- coins and not worth a lock on posting.
create or replace function public.give_coins(p_user uuid, p_kind text, p_ref text)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_pay  jsonb := public.coin_pay()->p_kind;
  v_cap  int := (v_pay->>1)::int;
  v_gave int;
begin
  if p_user is null or p_ref is null or v_pay is null then return 0; end if;
  if v_cap is not null and (
    select count(*) from public.coin_ledger l
    where l.user_id = p_user and l.kind = p_kind
      and l.created_at > now() - interval '26 hours'
      and public.coin_day(l.created_at) = public.coin_day()
  ) >= v_cap then return 0; end if;
  insert into public.coin_ledger (user_id, amount, kind, ref)
  values (p_user, (v_pay->>0)::int, p_kind, p_ref)
  on conflict (user_id, kind, ref) do nothing
  returning amount into v_gave;
  return coalesce(v_gave, 0);
end;
$$;

-- ── Using Tria ──────────────────────────────────────────────────────────────
-- A post, a quote or a Moment (a bare repost says nothing of yours), the
-- daily's on top, and whoever invited you hears about your first.
create or replace function public.coins_on_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_from uuid; v_tag text;
begin
  begin
    if new.type = 'repost' and btrim(coalesce(new.note, '')) = '' and btrim(coalesce(new.title, '')) = '' then return new; end if;
    perform public.give_coins(new.author, 'post', new.id::text);
    select t into v_tag from unnest(new.tags) t where t like 'daily-%' limit 1;
    if v_tag is not null then perform public.give_coins(new.author, 'daily', left(v_tag, 80)); end if;
    -- only where the joining itself paid: an old account typing in a code is a
    -- new friend, not a new person
    select l.user_id into v_from from public.coin_ledger l
     where l.kind = 'invite' and l.ref = new.author::text limit 1;
    if v_from is not null then perform public.give_coins(v_from, 'invite_post', new.author::text); end if;
  exception when others then
    raise warning 'coins for a post: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_post on public.posts;
create trigger coins_on_post after insert on public.posts
  for each row execute function public.coins_on_post();

-- Something said on somebody else's post: once a post, so a real thread is
-- worth what a real thread is worth, and nobody is paid by the line.
create or replace function public.coins_on_comment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.posts p where p.id = new.post_id and p.author <> new.author) then
      perform public.give_coins(new.author, 'comment', new.post_id::text);
    end if;
  exception when others then
    raise warning 'coins for a comment: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_comment on public.comments;
create trigger coins_on_comment after insert on public.comments
  for each row execute function public.coins_on_comment();

-- A vote in someone's poll, an answer to someone's plan.
create or replace function public.coins_on_join()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.posts p where p.id = new.post_id and p.author <> new.user_id) then
      perform public.give_coins(new.user_id, 'join', new.post_id::text);
    end if;
  exception when others then
    raise warning 'coins for joining in: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_vote on public.poll_votes;
create trigger coins_on_vote after insert on public.poll_votes
  for each row execute function public.coins_on_join();
drop trigger if exists coins_on_rsvp on public.headcount;
create trigger coins_on_rsvp after insert on public.headcount
  for each row execute function public.coins_on_join();

-- A new friend, both of you, the moment it is mutual. The pair's two rows each
-- fire this and each pays both, which the ledger's unique makes once.
create or replace function public.coins_on_friend()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.friends f where f.a = new.b and f.b = new.a) then
      perform public.give_coins(least(new.a, new.b), 'friend', greatest(new.a, new.b)::text);
      perform public.give_coins(greatest(new.a, new.b), 'friend', least(new.a, new.b)::text);
    end if;
  exception when others then
    raise warning 'coins for a friend: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_friend on public.friends;
create trigger coins_on_friend after insert on public.friends
  for each row execute function public.coins_on_friend();

-- SHARING TRIA, the one that matters. Only for somebody new: an account two
-- weeks old at most. Someone who has been here a year and types a friend's code
-- in still makes a friend by it, and that pays what a friend pays.
create or replace function public.coins_on_invite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.users u where u.id = new.joined and u.created_at > now() - interval '14 days') then
      perform public.give_coins(new.inviter, 'invite', new.joined::text);
      perform public.give_coins(new.joined, 'joined', new.inviter::text);
      -- they may have posted before they typed the code in
      if exists (select 1 from public.posts p where p.author = new.joined) then
        perform public.give_coins(new.inviter, 'invite_post', new.joined::text);
      end if;
    end if;
  exception when others then
    raise warning 'coins for an invite: %', sqlerrm;
  end;
  return new;
end;
$$;

-- One a chat a day, never a coin a message.
create or replace function public.coins_on_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.give_coins(new.author, 'message', new.chat_id::text || ':' || public.coin_day()::text);
  exception when others then
    raise warning 'coins for a message: %', sqlerrm;
  end;
  return new;
end;
$$;

create or replace function public.coins_on_open()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.give_coins(new.user_id, 'open', public.coin_day()::text);
  exception when others then
    raise warning 'coins for a day: %', sqlerrm;
  end;
  return new;
end;
$$;

create or replace function public.coins_on_run()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.give_coins(new.user_id, 'run', public.coin_day()::text);
  exception when others then
    raise warning 'coins for a run: %', sqlerrm;
  end;
  return new;
end;
$$;

do $$
begin
  if to_regclass('public.invite_redemptions') is not null then
    drop trigger if exists coins_on_invite on public.invite_redemptions;
    create trigger coins_on_invite after insert on public.invite_redemptions
      for each row execute function public.coins_on_invite();
  end if;
  if to_regclass('public.messages') is not null then
    drop trigger if exists coins_on_message on public.messages;
    create trigger coins_on_message after insert on public.messages
      for each row execute function public.coins_on_message();
  end if;
  if to_regclass('public.user_days') is not null then
    drop trigger if exists coins_on_open on public.user_days;
    create trigger coins_on_open after insert on public.user_days
      for each row execute function public.coins_on_open();
  end if;
  if to_regclass('public.game_runs') is not null then
    drop trigger if exists coins_on_run on public.game_runs;
    create trigger coins_on_run after insert on public.game_runs
      for each row execute function public.coins_on_run();
  end if;
end $$;

-- ── What you have ───────────────────────────────────────────────────────────
-- { balance, have: [keys], kept, day, pay, done: {kind: how many today},
--   been: [parts of the city], found: [animals], street: [today's picked up],
--   lately: [{id, kind, amount, ref, at}] }. The app asks this once to learn
-- whether coins exist at all. An account with no start yet gets one here, so
-- there is no trigger on joining.
create or replace function public.my_coins()
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  v_day date := public.coin_day();
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  if not exists (select 1 from public.users u where u.id = uid) then
    raise exception 'That account has no profile yet.' using errcode = 'P0002';
  end if;
  insert into public.coin_ledger (user_id, amount, kind, ref) values (uid, 100, 'start', 'start')
  on conflict (user_id, kind, ref) do nothing;
  return (
    select jsonb_build_object(
      'balance', coalesce(sum(l.amount), 0),
      'have',    coalesce(jsonb_agg(l.ref order by l.id) filter (where l.kind in ('buy', 'gift')), '[]'::jsonb),
      'kept',    coalesce(bool_or(l.kind = 'kept'), false),
      'day',     v_day,
      'pay',     public.coin_pay(),
      'done',    coalesce((select jsonb_object_agg(t.kind, t.n) from (
                   select d.kind, count(*) as n from public.coin_ledger d
                   where d.user_id = uid and d.amount > 0 and public.coin_day(d.created_at) = v_day
                   group by d.kind) t), '{}'::jsonb),
      'been',    coalesce(jsonb_agg(l.ref) filter (where l.kind = 'place'), '[]'::jsonb),
      'found',   coalesce(jsonb_agg(l.ref) filter (where l.kind = 'animal'), '[]'::jsonb),
      'street',  coalesce(jsonb_agg(split_part(l.ref, ':', 2)::int) filter (where l.kind = 'street' and l.ref like v_day::text || ':%'), '[]'::jsonb),
      'lately',  coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'amount', r.amount, 'ref', r.ref, 'at', r.created_at) order by r.id desc)
                   from (select * from public.coin_ledger x where x.user_id = uid and x.amount > 0 and x.kind <> 'street' order by x.id desc limit 12) r), '[]'::jsonb)
    )
    from public.coin_ledger l where l.user_id = uid
  );
end;
$$;

-- ── Out in the city ─────────────────────────────────────────────────────────
-- The three only the game can see. A part of the city and an animal pay once
-- each, by name, up to 24 and 40 in a lifetime. Not off a list of their names:
-- the city grows a section or an animal without this file knowing (The Void did,
-- the day this was written, and its nine hidden caches are places too), and the cap is what a made up name is worth. The
-- street's are numbered by the day.
create or replace function public.city_coins(p_kind text, p_ref text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  v_ref text := btrim(coalesce(p_ref, ''));
  v_got int := 0;
  v_cap int := case when p_kind = 'place' then 24 else 40 end;
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  if p_kind in ('place', 'animal') and v_ref ~ '^[a-z]{2,16}$'
     and (select count(*) from public.coin_ledger where user_id = uid and kind = p_kind) < v_cap then
    v_got := public.give_coins(uid, p_kind, v_ref);
  elsif p_kind = 'street' and v_ref ~ '^[0-5]$' then
    v_got := public.give_coins(uid, 'street', public.coin_day()::text || ':' || v_ref);
  end if;
  return jsonb_build_object('got', v_got,
    'balance', (select coalesce(sum(amount), 0) from public.coin_ledger where user_id = uid));
end;
$$;

-- ── Spending them ───────────────────────────────────────────────────────────
-- [{k: key, c: coins}], all of it or none of it. What you already have is
-- passed over, so asking twice costs once. Short answers {ok: false, short: n}
-- and takes nothing. A thing bought is yours for good: nothing here can take it
-- back, and nothing sells.
create or replace function public.buy_with_coins(p_things jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  v_has int;
  v_new jsonb;
  v_sum int;
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  if p_things is null or jsonb_typeof(p_things) <> 'array' or jsonb_array_length(p_things) not between 1 and 80 then
    raise exception 'Nothing to buy.' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_things) t
             where case when coalesce(t->>'k', '') !~ '^[a-z]+:[^:]{1,60}$' or coalesce(t->>'c', '') !~ '^[0-9]{1,4}$' then true
                        else (t->>'c')::int not between 1 and 1000 end) then
    raise exception 'That isn’t for sale.' using errcode = '22023';
  end if;
  -- One purchase at a time each, or two phones could spend the same coins.
  perform pg_advisory_xact_lock(hashtextextended('coins:' || uid::text, 0));
  select coalesce(sum(amount), 0) into v_has from public.coin_ledger where user_id = uid;
  select coalesce(jsonb_object_agg(n.k, n.c), '{}'::jsonb), coalesce(sum(n.c), 0) into v_new, v_sum from (
    select t->>'k' as k, max((t->>'c')::int) as c from jsonb_array_elements(p_things) t
    where not exists (select 1 from public.coin_ledger l where l.user_id = uid and l.kind in ('buy', 'gift') and l.ref = t->>'k')
    group by 1) n;
  if v_sum > v_has then
    return jsonb_build_object('ok', false, 'short', v_sum - v_has, 'balance', v_has);
  end if;
  insert into public.coin_ledger (user_id, amount, kind, ref)
    select uid, -(e.value::int), 'buy', e.key from jsonb_each_text(v_new) e
    on conflict (user_id, kind, ref) do nothing;
  return jsonb_build_object('ok', true, 'balance', v_has - v_sum,
    'have', (select coalesce(jsonb_agg(ref order by id), '[]'::jsonb) from public.coin_ledger where user_id = uid and kind in ('buy', 'gift')));
end;
$$;

-- WHAT YOU ALREADY HAD IS YOURS. Once, the first time the city sees coins: every
-- thing in your home, on your Mini and your Kin goes down at nought, so nobody
-- is ever asked to pay for what they had made before this.
create or replace function public.keep_with_coins(p_keys text[])
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_first int;
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  insert into public.coin_ledger (user_id, amount, kind, ref) values (uid, 0, 'kept', 'home')
  on conflict (user_id, kind, ref) do nothing returning 1 into v_first;
  if v_first is not null then
    insert into public.coin_ledger (user_id, amount, kind, ref)
      select distinct uid, 0, 'gift', k from unnest(coalesce(p_keys, '{}')) k
      where k ~ '^[a-z]+:[^:]{1,60}$' limit 300
    on conflict (user_id, kind, ref) do nothing;
  end if;
  return public.my_coins();
end;
$$;

-- ── Who may call what ───────────────────────────────────────────────────────
-- All three names each time: see the long note beside redeem_invite's revoke in
-- add-invites.sql. give_coins takes the user as an argument, so it is the one
-- that must never be callable.
revoke all on function public.give_coins(uuid, text, text) from public, anon, authenticated;
revoke all on function public.coins_on_post()    from public, anon, authenticated;
revoke all on function public.coins_on_comment() from public, anon, authenticated;
revoke all on function public.coins_on_join()    from public, anon, authenticated;
revoke all on function public.coins_on_friend()  from public, anon, authenticated;
revoke all on function public.coins_on_invite()  from public, anon, authenticated;
revoke all on function public.coins_on_message() from public, anon, authenticated;
revoke all on function public.coins_on_open()    from public, anon, authenticated;
revoke all on function public.coins_on_run()     from public, anon, authenticated;
revoke all on function public.my_coins()               from public, anon, authenticated;
revoke all on function public.city_coins(text, text)   from public, anon, authenticated;
revoke all on function public.buy_with_coins(jsonb)    from public, anon, authenticated;
revoke all on function public.keep_with_coins(text[])  from public, anon, authenticated;
grant execute on function public.my_coins()               to authenticated;
grant execute on function public.city_coins(text, text)   to authenticated;
grant execute on function public.buy_with_coins(jsonb)    to authenticated;
grant execute on function public.keep_with_coins(text[])  to authenticated;

-- ── Everyone already here ───────────────────────────────────────────────────
-- A start that thanks people for what they have already done: 200, and five a
-- post up to 300 more. Somebody new starts on 100 (my_coins).
insert into public.coin_ledger (user_id, amount, kind, ref)
select u.id, 200 + least(300, 5 * (
         select count(*) from public.posts p where p.author = u.id
           and not (p.type = 'repost' and btrim(coalesce(p.note, '')) = '' and btrim(coalesce(p.title, '')) = ''))::int),
       'start', 'start'
from public.users u
on conflict (user_id, kind, ref) do nothing;

-- And for the friends they had already brought.
do $$
begin
  if to_regclass('public.invite_redemptions') is not null then
    insert into public.coin_ledger (user_id, amount, kind, ref)
    select r.inviter, (public.coin_pay()->'invite'->>0)::int, 'invite', r.joined::text
    from public.invite_redemptions r join public.users u on u.id = r.joined
    where u.created_at > r.created_at - interval '14 days'
    on conflict (user_id, kind, ref) do nothing;
  end if;
end $$;

-- VERIFY: anon POST /rest/v1/rpc/my_coins answers 42501 (PGRST202 before this
-- file), and so does /rest/v1/rpc/give_coins with its three real arguments. In
-- the editor:
--   select u.username, sum(l.amount) from coin_ledger l join users u on u.id = l.user_id group by 1 order by 2 desc;
-- TAKE IT OUT AGAIN: drop the nine triggers named coins_on_*, and the app goes
-- back to everything being free. The ledger can stay.
