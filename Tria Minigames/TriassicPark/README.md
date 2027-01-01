# Triassic Park (draft)

A deep-time park, and CyberDefense's sibling in the suite. It uses the same single page, voxel renderer, 2:1 isometric grid, plate chrome and Michroma/Oxygen type, with no build step. Open `index.html` in a browser to play. Add `?dev` to the URL for a **+1h** button and the H / T keys (skip an hour or ten minutes), so the long timers can be tested.

Its loop comes from Ludia's *Jurassic Park Builder* (iOS, 2012): one park you come back to, animals that earn on a timer, and the wild brought back a piece at a time. Triassic Park has no premium currency and no paid speed-ups, so waiting sets the pace. The sources and the unbuilt backlog are in `RESEARCH.md`, and the guide to the code is in `CLAUDE.md`.

## The loop: unearth, research, care
The park is nine biomes in time order, one level each. The **Permian red beds** are the tutorial, and the **Triassic, Jurassic and Cretaceous** are the game. Only one biome is in play at a time, and each one runs the same three steps:

1. **Unearth.** Until it's unearthed, a biome's plot is one of today's landscapes (meadow, woods, pine forest, maquis, steppe, badlands, rocky upland or salt marsh), staked out with survey dashes. The stakes turn yellow on the plot that's next. Unearthing costs RP and real time, from 24 seconds for the Permian to 8 hours for Hell Creek. While the crew digs, the plot's own rock opens round its site with bone showing. When the dig is done, the plot **terraforms**: its ancient ground spreads out from the site in a stepped ring, kicking up dust in the new soil's colours, and a ring of green marks the edge when it gets there. The biome comes back **barren**, with only a few plants, and its **research station** prints in on the site: a pearl pod lab with a glass observatory and a small wind turbine.
2. **Research.** Tap the biome to open its station. The tray holds every species of the biome, each a dark silhouette until it's researched. Research costs RP and station time, one species at a time (two at a time from the villa). When it's done, the species arrives as a **pair of founders**.
3. **Care.** The founders nest, or for the sea reptiles give birth, since ichthyosaurs, plesiosaurs and mosasaurs were born live. Their **young** hatch a while later and grow from hatchling to juvenile to subadult to grown on the real clock. Drag food out to the young in their close-up: each meal brings the brood a third of a stage nearer. Founders are already grown, so a meal for a founder earns RP instead.

**The kin are the economy.** A family earns RP by the hour, more as its young grow, and holds up to four hours' worth until you collect it (the green chip). Young that grow up pay an hour's RP. Each family whose young are grown also prints more of the biome's plants in. When every species in the biome has grown young, the biome **flourishes**: it fills in with its full plant life, pays a bonus, earns half as much again from then on, and the next biome opens. Logging a behaviour you watch (the yellow mark) pays an hour's RP too.

**The basecamp** sits in the middle of the island and is upgraded with RP and real time. Each level reaches the next stretch of time: Basecamp (Permian) → Lodge (Triassic) → Villa (Jurassic, and two research slots) → Campus (Early Cretaceous) → Institute (Late Cretaceous).

**The next step is always on screen.** A line over the ribbon names it, in yellow when it's yours to take: *Unearth the Permian red beds · free*, *Research Edaphosaurus at its station · 50 RP*, *Feed the young Dimetrodon*, *Upgrade the basecamp to a lodge · 500 RP*. When you're waiting, it says what you're waiting on and how long, with a bar. Tap it to go there. Each biome's sign on the field says the same for that biome.

Everything runs on the real clock and keeps running while the page is closed. When you come back, *While you were away* lists the RP waiting and what was unearthed, arrived, hatched, grew up or flourished.

| # | Biome | Ma | Basecamp | Species |
| --- | --- | --- | --- | --- |
| 1 | Permian red beds (tutorial) | 285 | Basecamp | 3 |
| 2 | Tethys lagoons | 242 | Lodge | 3 |
| 3 | Triassic floodplain | 229 | Lodge | 4 |
| 4 | Jurassic coast | 193 | Villa | 4 |
| 5 | Morrison plains | 152 | Villa | 4 |
| 6 | Jehol forest | 125 | Campus | 3 |
| 7 | Saharan rivers | 97 | Campus | 3 |
| 8 | Seaway coast | 76 | Institute | 4 |
| 9 | Hell Creek | 67 | Institute | 5 |

A new park starts with the basecamp, 200 RP and every biome still under today's land. The save version is 5, under its own key, so the old sanctuary's save is left where it was and a new park starts.

## Every park is different
A seed is drawn for each new park on each device and kept in its save. It sets:

- **the park's name**, from soft Mediterranean syllables, shown in the header and the menu;
- **the island:** where the spiral of biomes starts and which way it turns, the coast's headlands, bays and islets, and where today's land is wet or dry, high or low;
- **each plot's present-day landscape**, never the same as the two before it, so the Permian might be badlands on one phone and a salt marsh on the next;
- where the landing, the lighthouse and the wind turbine stand.

The biomes keep their order and the basecamp keeps its place. In the dev build, `?seed=n` picks an island and `TP.regen()` draws a new one.

## The island
The world is one island with the basecamp in the middle. You can pan it any way with a drag, the mouse wheel, a trackpad or the arrow keys, and the **ribbon** at the bottom takes you to any stop. The nine biomes wind out from the camp in a spiral, in time order, each packed against the one before it, so the Permian lies by the camp and Hell Creek on the outside. Just past Hell Creek, a stone marks the K–Pg line where the spiral ends.

Each biome is a patch of ground a little bigger than its families need. Its size comes from how many animals live there and how big they are. It holds its own water, as much as its life is marine, on the side away from the camp. Where one biome's water would touch another's ground, a beach of its own comes between. River biomes have a stream running from their land out to their water. The island is laid out by time, not place, so animals that share a biome can come from different continents. The guide's footnote says so.

**Today's land** runs through the whole island: the seams, the shore, and every plot not yet unearthed. It is modern country, each kind blending into the next across a dithered border a few pixels deep, with the slopes facing the light a step lighter: woods of oak and birch, pine forest, meadow with wildflowers, maquis, dry steppe, badlands with hoodoos, rocky upland, dunes and salt marsh behind the beaches, rocky headlands with tide pools, and an olive grove with its vineyard round the camp. The landmarks are modern too: the landing and supply boat, a lighthouse on the farthest rocky point, and a wind turbine on open dry ground.

The ribbon is the spiral unrolled into one line: the camp, the nine biomes, then the K–Pg stone. A biome still to come is striped, and the next one has a yellow edge that fills in yellow as the crew digs. An unearthed biome shows its ground, with a yellow strip along its foot for its grown young. A flourishing one is its ground whole. A green tick marks any biome with RP waiting, and the bracket is the stop you're on. `[` and `]` step to the biome before or after. At the screen's edge, a **CAMP** pointer leads back to the basecamp (so do C and Home), and a yellow pointer leads to the biome with something for you to do.

### What moves
Every motion is a whole pixel and a frame swap: wind rolling through grass, reeds and crowns, surf running in along the beaches, fish rising, falling leaves, butterflies, dragonflies, dust devils, gulls, flocks of small birds, the lighthouse lamp, the turbines' blades, the campfire's smoke, the bubbles rising off the camp's water, the camp's own small motions (its rill and fountain, its batteries charging, its terminal's lines, the glint across its solar glass, the halo's running light), cloud shadows, and the research stations' lamps blinking while they research. None of today's small life goes onto a biome that's been unearthed.

## Close-ups
Tap a biome's ground (or its station, or its sign) and the camera moves over to it, with no zoom, while the chrome becomes the station's panel. The rest of the field stays as it is: the biome's edge (its own ground, or its survey dashes) is all the highlight it needs. The panel holds the biome's state, its readouts, its species in the tray, and its next step. Its **small life** (animals of its time too small to research, such as Seymouria in the red beds or Confuciusornis in the Jehol) goes about its business, and tapping one names it.

Tap an animal and the field gives way to its **habitat view**, a slice of its life shot at its eye level the way a wildlife film would be. The age's own sky, skyline, weather and water lie behind it, with its plants in three bands: few while the biome is barren, the full stand once it flourishes. The animal is voxelized several times finer than its field sprite and acts out whatever it's doing on the field. It stands three-quarters on to the camera, which shows its whole silhouette (head, flank and the far legs), and turns side-on to display. The shot is locked off: the camera holds still while the animal moves about the middle of the frame, and reframes only when it nears an edge. Up close, every animal is built skeleton first: a skull of cranium, snout and lower jaw with the lips closed over the teeth, an amber iris with its pupil and catchlight, nostrils, a keratin beak on the plant-eaters, drumstick thighs over slim shins, toes and claws, wings and tails laid vane by vane, and flippers shaped as hydrofoils. Here you feed it, by dragging food from the tray (it rides 64 px above your finger on touch) or tapping the chip, and its food is what its fossils say it ate. Tap it to poke it and it reacts in character: Stegosaurus swings its spikes round, Dilophosaurus shows its crests ("no frill, no venom"), Diplocaulus shoves into the mud. A founder's panel has a button to its young while they still need raising. Back or Esc returns you from an animal to its biome, and from a biome to the field.

The small motions: animals breathe on a clock set by their size through the quarter-power law, and only animals with eyelids blink. Dinosaurs and pterosaurs sweep a pale nictitating membrane across, synapsids and the other reptiles close a lid, and fish and ammonites never blink.

## The roster
There are 33 species, one to three from each of the big groups, so the tree of life reads at a glance: an ammonite, a sawfish-like ray, a lepospondyl, synapsids, early archosauromorphs, ichthyosaurs, sauropterygians, a mosasaur, pterosaurs, the first dinosaurs, sauropodomorphs, early theropods, tetanurans, tyrannosaurs, raptors and birds, armoured, horned and duck-billed dinosaurs. Every animal was audited against recent work: lips on theropods, feathers where the family had them, keratin on horns and crests, and the 2020–2026 revisions. The paleoart approach and the behaviour sources are in `RESEARCH.md`.

## The tree of life
This is the field guide (the tree icon in the header). At the top is a time-scaled tree of all 33 species, from the Permian to the K–Pg line, grouped by clade, with red dashes at the three great extinctions between. A branch lights yellow once you hold anything on it. Below the tree is one plate per biome, with where it stands (still to come, unearthing, unearthed, flourishing) and an entry per species: diet, realm, clade path, formation, a blurb, how it's drawn and why, its behaviours (logged or *not yet observed*), its family size and research cost, and a Research button. Biomes past the one in play are redacted, the way CyberDefense redacts an unmet bot.

## Controls
Drag the field, scroll, use the arrow keys or use the ribbon to travel round the island. Tap the goal line to go to the next step. Tap a biome for its station, an animal for its habitat view, the basecamp for its card, the K–Pg stone for its card, and today's ground to hear what grows there. Tap a green chip to collect, or a yellow mark to log. Esc goes back, M mutes.

## Look
- CyberDefense's rules carry over: one 2:1 grid, voxel models at 16 units to a tile, light from the upper left, five-step hue-shifted ramps, a 1px K outline, no gradients and no blur on the field, and stepped fades. Pieces print in with the yellow scanline, and swimmers are painted one fixed step toward the sea's colour.
- **Colour: the 1993 park's palette.** **Park yellow is yours**: the lamps, the selection, the buttons, the goal line, the field-note mark, the lit branches. **Phosphor green is RP**, and marks a flourishing biome. **Maroon is the park's livery** and never marks danger. Today's land takes modern greens, straws and greys with five steps to each kind, and its flowers are cream, rose and cornflower, never the park's yellow.
- **The basecamp** is solarpunk in the Frutiger Aero hand (2026-11-28; it was the 1993 park's lodge style taken toward the Mediterranean): pearl pods, a solar array and a small wind turbine at first, then a pavilion under a living roof, a glass upper storey behind a planted terrace, a glass biodome, a spire wound with glass and a vine under a sky deck of solar petals, a pond with a fountain between shade trees, and at the institute a glass atrium on a drum hung with maroon banners, a tree growing out of its oculus and a halo round it. **Each research station** is a pearl pod lab with a glass observatory, a wind turbine whose beacon blinks while it researches, solar glass and a lamp bollard. The landing's boat is an electric catamaran under solar glass. What moves on them steps through four phases three times a second (Reduce Motion holds the first).
- **Creatures** come from one skeleton builder per body plan (dinosaurs and the sprawling synapsids and early reptiles, swimmers, ammonites, pterosaurs). Each is built in four poses for four stages and baked lazily at 8 headings, so a family shows its grown founders beside young at their own stage.

## Cut in the 2026-11-28 redesign
The Cambrian to Carboniferous ages and the Glossopteris plains, 43 species, and the quarry minigame (pick, brush, glue and plaster; graded, catalogued finds). The old build is in `archive/`. Much of the dig's research (the evidence finds, the three quarry methods) is still in `RESEARCH.md` if the research step ever wants a hands-on part.

## Not done yet
There's no day/night cycle, no iOS wrapper, no app icon and no manifest. Sound is only the suite's `ui-blip`. The costs and timers are first guesses: the tutorial has been played through with skips, and the later biomes haven't been tuned past the numbers. Animals don't interact across species (no predation), and the reconstructions are sized for readability, not to scale. The rest of what's researched but not built is in `RESEARCH.md` under Backlog.
