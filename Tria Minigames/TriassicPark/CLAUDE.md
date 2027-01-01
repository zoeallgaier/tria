# Triassic Park: editing guide

(The game was called MezoHaven until 2026-11-28. On 2026-11-28 it was also redesigned from a 15-age, 76-species sanctuary into a 9-biome, 33-species park with three steps: unearth, research, care. The old build is kept in `archive/` for reference. Its saves, `triassicpark.save` and `mezohaven.save`, are left untouched in localStorage. The new park saves under `triassicpark.park`.)

Everything is in `index.html` (~5.5k lines, ~400 KB): CSS (lines 17–330), DOM (330–440), then one IIFE script. **Don't read it whole.** Get the live map, then read only the section you need:

```
grep -n '^/\* ----------\|^/\* ——' index.html
```

The code is the source of truth for data (species, biomes, foods, costs). Docs describe behaviour only, so don't copy data tables into them. `README.md` is the design doc (update it when the game's behaviour changes), and `RESEARCH.md` holds the sources and the unbuilt backlog.

## Where things live (in file order)
| Section marker | What's there |
| --- | --- |
| `the world` | grid maths (`scr`, `gnd`), `DEV`, `clock()`, `PERIODS` (Permian to Cretaceous), `EXTINCTIONS` |
| `the art` | `RAMP` (all colours), materials, architecture helpers (`shell`, `liveRoof`, `pod`, `bubble`, `solar`, `rotor`/`turbine`, `puffTree`, `bollard`; solarpunk since 2026-11-28, each building two lamp frames by `PH_N` phases), renderer, `FLORA`, the basecamp's `LEVELS` and `stationModel`, each biome's research station (`labModel`, `labSpr`) |
| `the creatures` | skeleton builders per body plan (`dinoBuild`, `swimBuild`, `cephBuild`, `ptero`); `PLAN` (body and skull proportions per plan: `jaw eyeT eyeZ eyeR brow m0 beak seam mt fingers`), `STAGES`, `BUILD`; part helpers `joint` (two-bone IK), `vanes` (feather wings and fans), `headCrest`, `roundPlate`, `flipper`, `eyeParts`, `headM` (lips, beak, mask in the skull's frame) |
| `the roster` | `SPECIES` (33 entries, 1–3 per major clade), `FOUNDERS`, the sprite bake queue (`need`, `BAKED`) |
| `the biomes` / `the island` | `AGES` (9 biomes, each with its `tier`, the basecamp level it needs), `SOIL`, `FOOT` sizing, `SLOTS`; today's kinds of ground (`TER`, `TI`, `kindAt`); `packAges` (the time-ordered spiral) and `genWorld(seed)`, which builds every map, each biome's water side and realms, its present-day landscape `A.tk` (picked from the seed), its site `A.pit` (the dig, then the station), its chunk list `A.ch`, the landmarks, `LIFE` and `CHUNKS` |
| `the ground` | `GROUND` and today's `PAL` palettes; `isAlive`/`jobOf`/`flourishing`; the terraform ring (`tfIn`, `TF_STEP`, `TF_RING`); `groundAt` → `ageGround` (unearthed: its soil; not yet: its plot of `A.tk`, the opened site while digging, the stakes) or `todayGround` → `paintKind` |
| `the save` / `the economy` | `SAVE_KEY`, `parkName`, `newGame`/`save`/`load` (layout in the comment); `START_RP`, `UNEARTH`, `RESEARCH_M`, `GROW_M`, `researchCost`, `hatchTime`, `growT`, `baseYield`, `kinBonus`, `flourishBonus`, `plantShare`, `nextAge` (the biome in play), `known`, `unearthWhy`, `researchWhy`, `nextIn`, `needsCare` |
| `the animals` | families: `spawn` → `addCreature` (founders, `c.adult`) and `hatchYoung`; `cst(c)` is a creature's stage (founders are grown); wandering, `BEH_LABEL`, behaviour motion |
| `timers` … `actions` | `tick` (unearthed → `terraform`, research → founders, hatch, grow, kin bonus, flourish), `stepTerraform`, `flourishFx`, effects, comms, ui-blip, `unearth`, `research`, `collect`, `logNote`, `upgradeStation` |
| `drawing` | `TODAY_FLORA` + `todayPlant`, `surf`, `groundLife`/`airLife`, `draw(now)` (biome plants by `A.pShow`, printed in as kin grow; the stations; the nests), `MARK`, chips and marks; `ageLine` (each biome's sign) and `goal()` (the park's one next step, shown over the ribbon) |
| `the HUD` / `the ribbon` / `the card` | header readouts and the goal line; the level strip; the basecamp's card |
| `the close-up` | `LENS`, zoom; feeding (`FOOD`, `FOOD_OF`, `fed`: young grow, founders pay RP); `POKE`; `AMBIENT` small life; the panel (`ageActs`, `renderLens`: a biome's close-up is its research station, with every species in the tray) |
| `the habitat view` | an animal's close-up as its own scene: `LOOK`, `dioLayout` (pitch per realm, or a species' `camP`), `dioBackdrop` (its plant bands follow `plantShare`), `dioStep` (three-quarter turn by default; side-on for displays), `dioFrame` (a locked-off camera that reframes only near the edges) |
| `input` / `the tree of life` / `the menu` / `the loop` / `boot` | pointer and keys; `TREE` (grouped by major clade) + the guide page; menu; `frame`; boot and `window.TP` |

## Common edits
- **Add a species:** add an entry to `SPECIES` under its biome's comment (fields: `id name age at realm zone n live diet clade fm build size spd sh c blurb rec beh`; `n` is how many young its pair raises, `live: true` for sea reptiles that gave birth at sea; copy a neighbour with the same `build`). Put its leaf in `TREE` under its clade, keeping one to three per clade. Optional: `FOOD_OF[id]` (otherwise it falls back on its diet), `POKE[id]` (otherwise its kind's default).
- **Add a biome:** `AGES` (with its `tier`, + `SOIL` if it has new ground), `UNEARTH`, `RESEARCH_M`, `GROW_M`, `AMBIENT`, `LOOK`.
- **Tune pacing:** `START_RP`, `UNEARTH`, `RESEARCH_M`, `GROW_M`, `hatchTime`, `baseYield`, `flourishBonus`, `PORTION_T`, `LEVELS`. The Permian runs in minutes as the tutorial; the later biomes run in hours.
- **Reshape an animal:** builders take `fine` (the habitat view's cell size; 0 on the field). Detail that only shows up close (toes, claws, nostrils, irises, single feather vanes, bristles) goes behind `if (fine)`, so field bakes stay cheap. `buildOf` lowers `RMIN` (the thinnest part) for fine bakes, and a thin sheet must be at least ~0.75 of a cell thick (`fine * 0.75`) or it aliases away. Fx parts placed on the head use `J.hpt(x, y, z)` (the skull's frame). Check every change with a contact sheet of habitat-view bakes (side and three-quarter) before the field.
- **A save-breaking change:** bump `v` in `newGame` and the check in `load` (both 5 now), and note it in the README. The save layout is in the comment at the top of `the save`.

## Rules
- **Pixels:** one 2:1 grid, 16 voxel units to a tile, light from the upper left, five-step ramps, a 1px K outline. Motion is whole pixels and frame swaps: no tweens, gradients or blur on the field, and fades are stepped. The terraform is a stepped ring, rebaking only the chunks its front crosses. A voxel part must sit on whole cells, because cells sample at x.5, so a 1-unit part centred on an integer disappears.
- **Colour:** park yellow `--user #f4bf2a` is yours (selection, buttons, the goal line, the field-note mark, lit branches). Phosphor green `--rp #7fd48a` is RP, and also marks a flourishing biome. Maroon `#9e2a22` is livery and never means danger. Don't use purple. All art takes its colours from `RAMP`.
- **Fonts:** Michroma for titles, Oxygen for text. Never swap them.
- **Sound:** `ui-blip` (sfx/) is the only sound.
- **Accuracy:** ages, clades, formations, foods, pokes and births must match the fossil evidence (ichthyosaurs, plesiosaurs and mosasaurs were born live). Spell names correctly: Maiasaura, Velociraptor, Tanystropheus. The island is laid out by time, not place, so never call it a map of anywhere. Today's land is modern, so keep grass, flowers and today's small life off any unearthed biome.
- **Copy:** the three steps are *Unearth*, *Research* and *Care*. A biome is *unearthed*, then *flourishes*; a species' pair are its *founders*, and their young are its *kin*. Don't bring back "restore", "revive" or "lab".
- **Amber:** the game has no amber (that currency was cut). `RAMP.amber` is only a colour.

## Testing
Open `index.html?dev` to get a **+1h** button, H (skip an hour) and T (skip ten minutes), and `window.TP` (`unearth`, `research`, `devSkip`, `goal`, `openLens`, `upgradeStation`, `regen`, `overview`, `S` …). `?seed=n` draws a given island. For screenshots, drive it with Playwright from the npx cache using the system Chrome, with the scripts kept in the scratchpad. The whole tutorial can be played in about a minute of skips: unearth the Permian, research its three species, skip to hatching, feed a young one, skip 15 minutes.
