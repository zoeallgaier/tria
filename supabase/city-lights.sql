-- Mini City's lights ──────────────────────────────────────────────────────────
-- A home's window is lit while its resident is really using Tria, and dark
-- when they aren't (Zoe, 2026-11-29: "use people's apartment lights on or off
-- as indicators of actually being active or not on the app").
--
-- It reads the open ping's `user_days` (admin-dashboard.sql, confirmed run):
-- one row per person per day Tria was opened. Nothing new is tracked. What it
-- hands out is coarse on purpose: only WHO opened Tria today or yesterday (in
-- metrics.tz()'s days), never when, how often, on what, or anything older.
-- Signed in only, and never someone who blocked you or whom you blocked.
-- Admins and test accounts are NOT left out here: this is the city, not a
-- metric, and their windows should light like anyone's.
--
-- Run in the Supabase dashboard → SQL Editor, after admin-dashboard.sql. Safe
-- to run twice. Not folded into schema.sql, since user_days lives in
-- admin-dashboard.sql. Until it runs, `Store.cityLights` answers null and the
-- city lights a window off what the reader can already see (a post, comment
-- or like in the last 36 hours).

create or replace function public.city_lights()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select distinct d.user_id
    from public.user_days d
   where auth.uid() is not null
     and d.day >= (now() at time zone metrics.tz())::date - 1
     and not exists (
       select 1 from public.blocks b
        where (b.blocker = auth.uid() and b.blocked = d.user_id)
           or (b.blocker = d.user_id and b.blocked = auth.uid())
     );
$$;
revoke all on function public.city_lights() from public, anon;
grant execute on function public.city_lights() to authenticated;
