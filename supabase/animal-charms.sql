-- Tria — Mini City's animal charms (2.6)
-- Run once in the Supabase dashboard → SQL Editor, AFTER santa-charm.sql.
-- Additive + idempotent, so a re-run is harmless.
--
-- Zoe, 2026-12-20: "make cute charms for all of the animals on mini city and
-- tapping them earns you the charms". Thirteen keys, one an animal. charms_valid
-- allows only the fixed keys, so until this runs the app hides them
-- (Store.animalCharmsReady, which asks charms_valid(['fox'], <any id>): false
-- before this file, true after).
--
-- Only the function changes; users_charms_valid calls it, so the constraint
-- needs no rebuild.

create or replace function public.charms_valid(c text[], uid uuid) returns boolean
language sql immutable as $$
  select coalesce(bool_and(k = any(array['word', 'mutual', 'joined', 'founder', 'sunny', 'repeat', 'bat', 'santa',
                                          'fox', 'rabbit', 'reindeer', 'mallard', 'magpie', 'heron', 'dolphin',
                                          'orca', 'humpback', 'gull', 'hawk', 'goose', 'starling'])
                          or k ~ ('^i:' || uid::text || '/sticker-[0-9]+\.png$')), true)
  from unnest(c) k
$$;
