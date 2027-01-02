-- Who is on Tria right now ────────────────────────────────────────────────────
-- Mini City is live (Zoe, 2027-01-02: "make it live so its always everyone
-- actually on the app", "the lights on and off should be within the hour
-- too"): a friend's Mini is out on the street while they have Tria open and
-- are using it, and their window in Mini Heights is lit if they were on within
-- the hour.
--
-- One small row a person, `user_here`: when their Tria last said it was open,
-- and whether it has been closed since. It is written over each time, so there
-- is no history of anyone's comings and goings, and nothing says what they
-- were doing. `im_here` is the only way to it:
--   im_here(true)    Tria is open and in use (about once a minute)
--   im_here(false)   it was just put away
--   im_here(null)    only asking, stamps nothing (open, but nobody has touched it)
-- and every call answers { now: [ids], hour: [ids] }, YOUR MUTUAL FRIENDS ONLY,
-- never anyone blocked either way, and never a time.
--
-- `now` is a beat in the last 150 seconds that hasn't been put away: a phone
-- that lost its signal or was killed falls out by itself. `hour` holds `now`.
-- A version of the app from before this never beats, so its person is never
-- `now`; a sign of them in the last hour (Tria opened, a post, a comment)
-- still lights their window.
--
-- Run in the Supabase dashboard → SQL Editor, after admin-dashboard.sql (its
-- `devices`) and blocks.sql. Safe to run twice. Until it runs
-- `Store.hereMissing()` is true and the city is as it was: everyone walking
-- about, lights by city-lights.sql. To undo:
--   drop function public.im_here(boolean); drop table public.user_here;

create table if not exists public.user_here (
  user_id uuid primary key references public.users(id) on delete cascade,
  at      timestamptz not null default now(),
  here    boolean not null default true
);
alter table public.user_here enable row level security;
revoke all on public.user_here from anon, authenticated;

create or replace function public.im_here(p_here boolean default null)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
  answer jsonb;
begin
  if me is null or not exists (select 1 from public.users where id = me) then return null; end if;

  if p_here then
    insert into public.user_here (user_id) values (me)
    on conflict (user_id) do update set at = now(), here = true;
  elsif p_here is false then
    update public.user_here set here = false where user_id = me and here;
  end if;

  with pals as (
    select f.b as id
      from public.friends f
      join public.friends r on r.a = f.b and r.b = f.a
     where f.a = me
       and not exists (
         select 1 from public.blocks b
          where (b.blocker = me and b.blocked = f.b) or (b.blocker = f.b and b.blocked = me))
  ), lit as (
    select p.id, coalesce(h.here and h.at > now() - interval '150 seconds', false) as now_on
      from pals p
      left join public.user_here h on h.user_id = p.id
     where h.at > now() - interval '1 hour'
        or exists (select 1 from public.devices d where d.user_id = p.id and d.last_seen > now() - interval '1 hour')
        or exists (select 1 from public.posts o where o.author = p.id and o.created_at > now() - interval '1 hour')
        or exists (select 1 from public.comments c where c.author = p.id and c.created_at > now() - interval '1 hour')
  )
  select jsonb_build_object(
           'now',  coalesce(jsonb_agg(id) filter (where now_on), '[]'::jsonb),
           'hour', coalesce(jsonb_agg(id), '[]'::jsonb))
    into answer from lit;
  return answer;
end $$;
revoke all on function public.im_here(boolean) from public, anon;
grant execute on function public.im_here(boolean) to authenticated;
