# Triassic Park: editing guide

(The game was called MezoHaven until 2026-11-28. Old saves under `mezohaven.save` / `mezohaven.sound` are read as a fallback, and finds catalogued before the rename keep their `MH-` numbers.)

Everything is in `index.html` (~4.9k lines, ~370 KB): CSS (lines 17–303), DOM (303–397), then one IIFE script. **Don't read it whole.** Get the live map, then read only the section you need:

```
grep -n '^/\* ----------\|^/\* ——' index.html
```

The code is the source of truth for data (species, ages, foods, finds). Docs describe behaviour only, so don't copy data tables into them. `README.md` is the design doc (update it when the game's behaviour changes), and `RESEARCH.md` holds sources and the unbuilt backlog.

## Where things live (in file order)
| Section marker | What's there |
| --- | --- |
| `the world` | grid maths (`scr`, `gnd`), `DEV`, `clock()`, `PERIODS`, `EXTINCTIONS` |
| `the art` | `RAMP` (all colours), materials, architecture helpers (`house`, `hipRoof`, `thatchCone`), renderer, `FLORA`, station `LEVELS` + art |
| `the creatures` | skeleton builders per body plan; `PLAN` (dino body plans), `STAGES`, `BUILD` map |
| `the roster` | `SPECIES` (76 entries), sprite bake queue (`need`, `BAKED`) |
| `the ages` / `the island` | `AGES` (15), `SOIL`, `FOOT` sizing, `SLOTS`; today's kinds of ground (`TER`, `TI`, `kindAt`); `packAges` (the time-ordered spiral) and `genWorld(seed)`, which builds every map (`LAND`, `SEAD`, `DC`, `REG`, `NEAR`, `TT`, the `FM`/`FH` fields), each age's water side and realms, its pit, the landmarks, `LIFE` and `CHUNKS`. Every map is a `let` filled at boot, so nothing reads it at load |
| `the ground` | `GROUND` and today's `PAL` palettes; `groundAt` → `ageGround` (an age: its soil once living, or today's land with its rock and stakes) or `todayGround` → `paintKind` (per kind, with relief shading) |
| `the save` / `the economy` | `SAVE_KEY`, `save`/`load`; `RESTORE_T`, `REVIVE_T`, `CAP_H`, `STAGE_YIELD`, costs |
| `the animals` | `spawn`, wandering, `BEH_LABEL`, behaviour motion (`case 'stalk'` …) |
| `timers` … `actions` | `tick`, effects, comms, ui-blip, `restore`, `revive`, `collect` |
| `drawing` | `TODAY_FLORA` + `todayPlant` (today's plants per kind, the camp's grove), `surf`, `groundLife`/`airLife` (today's small life, smoke, cloud shadows), `draw(now)`, shadows, `MARK`, chips and marks, breath/blink. Plants sway through `swayOf`/`swayFrame` (in `the art`, after `FLORA`) |
| `the ribbon` / `the card` | bottom ribbon; the age/animal/station card |
| `the close-up` | `LENS`, zoom; feeding (`FOOD`, `FOOD_OF`, `BITE`); `POKE`; `AMBIENT` small life; the dig (`DIG_KIND`, `DIG`, `TOOLS`, `EVID`, `makeDig`); the lens panel (`openLens`) |
| `the habitat view` | an animal's close-up as its own scene: `LOOK` (each age's weather and skyline), `dioLayout` (frame and scale), `dioBackdrop` (sky, ridges, perspective ground, plant bands), `dioStep` (what it's doing, from the field's `c.mode`/`c.act`/`c.react`), `dioFrame`. It uses `traceCam` + `voxelizeP` + `paint({fine})` from the renderer |
| `input` / `the tree of life` / `the menu` / `the loop` / `boot` | pointer and keys; `TREE` + the guide page; menu; `frame`; boot and `window.TP` |

## Common edits
- **Add a species:** add an entry to `SPECIES` under its age's comment (fields: `id name age at realm zone n diet clade fm build size spd sh c blurb rec beh`; copy a neighbour with the same `build`). Optional: `FOOD_OF[id]` (otherwise it falls back on its diet), `POKE[id]` (otherwise its kind's default), an `EVID` find. `TREE` needs the leaf too.
- **Add an age:** `AGES` (+ `SOIL` if it has new ground), `DIG_KIND`, `EVID`, `AMBIENT`, `RESTORE_T`/`REVIVE_T` lengths, `TREE`.
- **Tune pacing:** `RESTORE_T`, `REVIVE_T`, `CAP_H`, `PORTION_T`, `setT`, `LEVELS`.
- **A save-breaking change:** bump `v` in `newGame` and the check in `load` (both 4 now), and note it in the README. The save layout is in the comment at the top of `the save`.

## Rules
- **Pixels:** one 2:1 grid, 16 voxel units to a tile, light from the upper left, five-step ramps, a 1px K outline. Motion is whole pixels and frame swaps: no tweens, gradients or blur on the field, and fades are stepped. A voxel part must sit on whole cells, because cells sample at x.5, so a 1-unit part centred on an integer disappears.
- **Colour:** park yellow `--user #f4bf2a` is yours (selection, buttons, the field-note mark, lit branches). Phosphor green `--rp #7fd48a` is RP. Maroon `#9e2a22` is livery and never means danger. Don't use purple. All art takes its colours from `RAMP`.
- **Fonts:** Michroma for titles, Oxygen for text. Never swap them.
- **Sound:** `ui-blip` (sfx/) is the only sound.
- **Accuracy:** ages, clades, formations, foods, pokes and finds must match the fossil evidence. Spell names correctly: Maiasaura, Giganotosaurus, Deinocheirus. The island is laid out by time, not place, so never call it a map of anywhere. Today's land is modern, so keep grass, flowers and today's small life off any living age.
- **Amber:** the game has no amber (that currency was cut). `RAMP.amber` is only a colour.

## Testing
Open `index.html?dev` to get a **+1h** button, H (skip an hour) and T (skip ten minutes), and `window.TP` (`spawn`, `restore`, `revive`, `goSlot`, `openLens`, `makeDig`, `logNote`, `S` …). For screenshots, drive it with Playwright from the npx cache using the system Chrome, with the scripts kept in the scratchpad.
