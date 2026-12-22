-- Outfits ───────────────────────────────────────────────────────────────────
-- Your Mini's saved outfits in Mini City, the hanger's rack (Zoe, 2026-12-22:
-- "use a hanger to allow for saved outfits for minis"). One more column on
-- your home, so the rack follows you to another phone. See docs/kin.md.
-- Run in the Supabase dashboard → SQL Editor, after tria-city.sql. Safe to run
-- twice. schema.sql folds it in for fresh installs. Until it runs,
-- Store.outfitsReady is false: the rack still works, each phone keeping its
-- own (localStorage), and saveHome never names the column.
--
-- `outfits` is an array of up to twelve objects, each the Mini's outfit keys
-- (top, topC, topC2, print, outer, outerC, bottom, botC, wear, socks, shoes,
-- shoeC, hat, hatC, neck, wrist, belt, carry) to option indexes, about 200
-- bytes each, checked and cleaned by the game (cleanOutfits), never read by
-- SQL. The app reads only your own row's.
--
-- Read and written by the same policies as the home it sits on.

alter table public.city_homes add column if not exists outfits jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'city_homes_outfits') then
    alter table public.city_homes add constraint city_homes_outfits
      check (outfits is null or (jsonb_typeof(outfits) = 'array' and octet_length(outfits::text) <= 6000));
  end if;
end $$;

-- PostgREST learns the new column now, not at its next restart
notify pgrst, 'reload schema';
