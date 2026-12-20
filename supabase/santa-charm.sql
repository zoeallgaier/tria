-- Tria — the Santa hat charm (2.6)
-- Run once in the Supabase dashboard → SQL Editor, AFTER sticker-charms.sql.
-- Additive + idempotent, so a re-run is harmless.
--
-- Zoe, 2026-12-20: "add a santa hat tria charm like our bat". Held by everyone,
-- as the bat is; its key is 'santa'. charms_valid allows only the fixed keys,
-- so until this runs the app hides the charm (Store.santaCharmReady, which asks
-- charms_valid(['santa'], <any id>): false before this file, true after).
--
-- Only the function changes; users_charms_valid calls it, so the constraint
-- needs no rebuild.

create or replace function public.charms_valid(c text[], uid uuid) returns boolean
language sql immutable as $$
  select coalesce(bool_and(k = any(array['word', 'mutual', 'joined', 'founder', 'sunny', 'repeat', 'bat', 'santa'])
                          or k ~ ('^i:' || uid::text || '/sticker-[0-9]+\.png$')), true)
  from unnest(c) k
$$;
