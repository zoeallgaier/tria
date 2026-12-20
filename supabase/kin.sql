-- Kin ───────────────────────────────────────────────────────────────────────
-- Your Mini's companions in Mini City (Zoe, 2026-12-20: "Kin your mini's
-- companion ... make sure people can name their kin and save kin that they can
-- show at different times"). One more column on your home: the Kin you've
-- made and which one is out with you, so they follow you to another phone and
-- your neighbours see the one walking with you. See docs/kin.md.
-- Run in the Supabase dashboard → SQL Editor, after tria-city.sql. Safe to run
-- twice. schema.sql folds it in for fresh installs. Until it runs,
-- Store.kinReady is false: Kin still come out with you, each phone keeping its
-- own (localStorage), and saveHome never names the column.
--
-- `kin` is {v: 1, out, list: [{id, species, form, coat, coat2, pattern, eyes,
-- body, wear, wearC, name}]}, up to twelve, about 170 bytes each, checked and
-- cleaned by the game (cleanKinHome), never read by SQL. `out` is the id of
-- the one with you, or null (everyone stays home). A name is up to sixteen
-- characters and is seen by anyone who can see your home.
--
-- Read and written by the same policies as the home it sits on.

alter table public.city_homes add column if not exists kin jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'city_homes_kin') then
    alter table public.city_homes add constraint city_homes_kin
      check (kin is null or (jsonb_typeof(kin) = 'object' and octet_length(kin::text) <= 6000));
  end if;
end $$;

-- PostgREST learns the new column now, not at its next restart
notify pgrst, 'reload schema';
