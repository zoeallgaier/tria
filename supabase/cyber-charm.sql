-- Tria — the CyberDefense charm (2.6)
-- Run once in the Supabase dashboard → SQL Editor, AFTER sticker-charms.sql.
-- Additive + idempotent, so a re-run is harmless.
--
-- Zoe, 2026-12-30: "add a cyberdefense high score charm that automatically
-- shows the users high score". Its key carries the score, 'cd:34' for 34 waves
-- held, so everyone who sees the face sees the number (game_runs is read only
-- by you and your friends). The app rewrites it when the best goes up.
--
-- THIS HOLDS EVERY KEY animal-charms.sql DOES, so running it turns the animal
-- charms on too, and that file is not needed after it. DON'T run
-- animal-charms.sql after this one: it would refuse the CyberDefense charm.
--
-- Until this runs the app hides the charm (Store.cyberCharmReady, which asks
-- charms_valid(['cd:1'], <any id>): false before this file, true after).
-- Only the function changes; users_charms_valid calls it, so the constraint
-- needs no rebuild.

create or replace function public.charms_valid(c text[], uid uuid) returns boolean
language sql immutable as $$
  select coalesce(bool_and(k = any(array['word', 'mutual', 'joined', 'founder', 'sunny', 'repeat', 'bat', 'santa',
                                          'fox', 'rabbit', 'reindeer', 'mallard', 'magpie', 'heron', 'dolphin',
                                          'orca', 'humpback', 'gull', 'hawk', 'goose', 'starling'])
                          or k ~ '^cd:[1-9][0-9]{0,5}$'
                          or k ~ ('^i:' || uid::text || '/sticker-[0-9]+\.png$')), true)
  from unnest(c) k
$$;
