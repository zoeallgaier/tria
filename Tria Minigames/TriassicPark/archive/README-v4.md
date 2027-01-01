# Triassic Park (draft)

A deep-time sanctuary, and CyberDefense's sibling in the suite. It uses the same single page, voxel renderer, 2:1 isometric grid, plate chrome and Michroma/Oxygen type, with no build step. Open `index.html` in a browser to play. Add `?dev` to the URL for a **+1h** button and the H / T keys (skip an hour or ten minutes), so the long timers can be tested.

Its loop comes from Ludia's *Jurassic Park Builder* (iOS, 2012): one sanctuary you come back to, animals that earn on a timer, and the wild brought back a piece at a time. Triassic Park has no premium currency and no paid speed-ups, so waiting sets the pace. The sources and the unbuilt backlog are in `RESEARCH.md`, and the guide to the code is in `CLAUDE.md`.

## The island
The world is one island with the station in the middle. You can pan it any way with a drag, the mouse wheel, a trackpad or the arrow keys, and the **ribbon** at the bottom takes you to any stop. Around the camp, **fifteen biomes wind out in a spiral, in time order**. Each one is packed against the one before it and against the others, so the Burgess reef (508 Ma) lies by the camp and Hell Creek (67 Ma) on the outside. Just past Hell Creek, a stone marks the K–Pg line where the spiral ends. The biomes sit close together with only narrow seams between them, so there's no empty ground to cross.

**Every sanctuary is a new island.** A seed in the save sets where the spiral starts and which way it turns, the coast's headlands, bays and few islets, and where today's land is wet or dry, high or low. The ages keep their order and the station keeps its place. A save from before the island gets a seed when it loads. In the dev build, `?seed=n` picks an island and `TP.regen()` draws a new one.

Each biome is a patch of ground a little bigger than its animals need. Its size comes from how many animals live there and how big they are. It holds its own water, as much as its life is marine, on the side away from the camp. The Burgess reef is nearly all shelf sea and Hell Creek mostly land. Inner ages' water forms a lagoon round the camp, and outer ages open onto the ocean. Where one age's water would touch another age's ground, a beach of its own comes between. River ages have a stream running from their land out to their water. The island is laid out by time, not place, so animals that share a biome can come from different continents. The guide's footnote says so.

**Today's land** runs through the whole island: the seams, the shore, and every age not yet restored. It is modern country, each kind blending into the next across a dithered border a few pixels deep, with the slopes facing the light a step lighter:

- **Woods** of oak and birch, with leaf litter, bracken and sun flecks.
- **Pine forest** of Scots pine and spruce.
- **Meadow** grass and wildflowers.
- **Maquis** bushes, heather, olives and umbrella pines.
- **Dry steppe** with sage.
- **Badlands** with hoodoos.
- **Rocky upland** with grass in the hollows.
- **Behind the beaches**, dunes of marram and salt marsh of reeds, cattails and willows, with rocky headlands and tide pools.
- **At the camp**, an olive grove with its vineyard on one side.

Until an age is restored, its patch is whatever grows there today. Its own rock shows round its dig, and survey stakes mark its edge. Restoring it prints its ancient ground over today's, and the two meet at a ragged seam. The island's landmarks are all modern: the landing and supply boat at the front of the island, a lighthouse on the farthest rocky point, and a windmill on open dry ground.

| # | Age | Ma | Ground | Plants |
| --- | --- | --- | --- | --- |
| 1 | Burgess reef | 508 | bare rock, sponge reef | none on land |
| 2 | Ordovician shelf | 450 | crusted rock, crinoids | liverwort crusts |
| 3 | Silurian coast | 425 | crusted rock, corals | Cooksonia, Prototaxites |
| 4 | Devonian delta | 372 | delta soil, stream | Archaeopteris, Rhynia, horsetails |
| 5 | Coal forest | 308 | peat swamp | Lepidodendron, Calamites, tree and seed ferns |
| 6 | Permian red beds | 285 | red mud, stream | Walchia, Calamites, seed ferns |
| 7 | Glossopteris plains | 255 | grey plain, stream | Glossopteris, horsetails, ferns |
| 8 | Tethys lagoons | 242 | lagoon flats | Voltzia, cycads |
| 9 | Triassic floodplain | 229 | floodplain, stream | Dicroidium, conifers |
| 10 | Jurassic coast | 193 | sand flats | conifers, cycads, ferns |
| 11 | Morrison plains | 152 | floodplain, stream | conifers, tree ferns, cycads, ginkgo |
| 12 | Jehol forest | 125 | forest floor | conifers, ginkgo, the first flowers |
| 13 | Saharan rivers | 97 | river sands, stream | horsetails, tree ferns, reeds |
| 14 | Seaway coast | 76 | wetland | swamp cypress, magnolia, palms |
| 15 | Hell Creek | 67 | forest loam, stream | broadleaf trees, palms |

A sign over each biome names it and its next step, and stays on screen while any of the biome is in view. Signs never overlap: the one nearest the middle of the screen wins. At the screen's edge, a **CAMP** pointer leads back to the station (so do C and Home), and a yellow pointer leads to the age with something for you to do next. Tapping today's ground names what grows there. The ribbon is the spiral unrolled into one line: the camp, the ages in order, then the K–Pg stone. Living ages show in the colour of their ground and the rest are striped. A restore under way fills in yellow, and a green tick marks any age with RP waiting. The bracket is the stop you're on, and dragging along the ribbon runs through the stops. `[` and `]` step to the age before or after.

### What moves
Today's land is never still, and every motion is a whole pixel and a frame swap:

- **Wind:** gusts roll across the island as a slow wave. Grass, reeds and flowers lean up to two pixels at the tip, and trees one at the crown, including a living age's plants once they've printed in.
- **Shore and sea:** surf runs in step by step along every beach, and fish rise off the shore in stepped rings.
- **Small life:** leaves fall from the oaks and birches, butterflies flutter over the meadows, dragonflies dart and hover over the marsh, and dust devils spin up on the dry ground now and then.
- **Air:** gulls wheel along the coast with their shadows below, and flocks of small birds cross the woods.
- **Landmarks and camp:** the lighthouse lamp flashes, the windmill's sails turn, and smoke rises from the campfire, then from the power house.
- **Weather:** cloud shadows drift over everything, one flat shade.

None of today's small life goes onto an age that lives again.

## The loop
One currency, **RP**, in phosphor green. Everything runs on the real clock and keeps running while the page is closed. When you come back, *While you were away* lists the RP waiting and what was restored or revived.

1. **Restore** an age. It costs RP and real time, from 3 minutes for the second age to 16 hours for the last. It needs the age before it alive and the station's reach. There's one crew, so only one restore runs at a time. While it runs, the pit is open in the biome with bone showing. When it finishes, the biome's ground and plants print in by scanline.
2. **Revive** its species one by one in the lab (one slot, or two from the research station). Each one comes back as a group of up to four. They **range free in their biome together**: sea animals in its water (shallow or open), land animals on its ground, shore animals on the beach, the shallows and the stream, and fliers over all of it.
3. **Collect.** Each species earns RP by the hour, held up to **4 hours' worth**. It grows up on its own (Hatchling → Juvenile → Subadult → Adult), earning more and printing in bigger at each stage. Tap the green chip over a group, or *Collect* on an age's card.
4. **Observe.** Each species has one to three behaviours from the fossil record (a herd moving together, stalking, lying in wait, jetting backwards, sparring, nesting, soaring and more), and the animals act them out on the field. While one does something you haven't logged, a **yellow mark** stands over it, at most one per biome at a time. Tap it to log a **field note**, worth an hour of an adult's RP. The note goes into the guide.
5. **Close-ups.** Tap an age's ground and the camera closes in, two zoom steps (never a tween), while the chrome becomes the close-up's panel. Everything outside the subject drops one flat shade darker, with no blur. Tap an animal and the field gives way to its **habitat view**. Back or Esc returns you, from an animal to its age and from an age to the field.
   - **The habitat view** is a slice of the animal's life, shot at its eye level the way a wildlife film would be.
     - Cinema bands of jungle-black hold its name, its age and its formation above, and the close-up's panel below.
     - Between them, its age's own scene: a stepped sky and sun, the far skyline, and ground that runs back in perspective to the horizon. A sea, a lake, a river or swamp pools lie across it, and the age's plants stand in three bands, each a flat step hazier with distance. The near plants frame the shot in dark silhouette.
     - Each age has its own weather. The coal forest has low mist, the Glossopteris plains a low polar sun and falling leaves, Jehol a smoking volcano and drifting ash. The Lias coast has its grey banded cliffs, and the Burgess animals live at the foot of their reef wall.
     - Sea animals are seen underwater: a water column fading to its fog, light shafts, the surface overhead in the shallows, and marine snow. Fliers ride the sky over the land.
     - The animal is voxelized several times finer than its field sprite, and seen from low down. Its round parts are checker-shaded where one step meets the next, and its eye carries a catchlight.
     - It acts out whatever it's doing on the field: walking, cropping with its head down and looking up to chew, stalking low then rushing, resting, displaying broadside, sparring, nesting, jetting, gliding and flapping. Between those, it looks round at you, noses the ground and turns. The camera follows it, and each depth pans at its own rate.
     - The age's small life goes about its business behind it (tap one for its name). The field-note mark stands over the animal when it's doing something you haven't logged.
     - All of it is whole pixels, five-step ramps and stepped haze, with no gradient or blur.
   - **An animal's close-up is for feeding, raising and watching.**
     - Drag food from the tray out into the scene (it rides 64 px above your finger on touch), or tap the chip to drop it in front of the animal.
     - The food is what its fossils say it ate. Baryonyx gets fish and a carcass (its gut held Lepidotes scales and a young iguanodont), ichthyosaurs get squid (belemnite hooks in their stomachs), and Anomalocaris gets soft prey.
     - It walks over and eats its own way: a grazer crops with its head down, a hunter strikes and pulls back, a fish-eater snaps, and a filter feeder sifts.
     - A meal is ready every 45 minutes, three at most. Each one brings the next growth stage a fifth of the way nearer, and a grown animal turns it into RP instead.
     - Tap the animal to poke it, and it reacts in character. A trilobite rolls up, a nautiloid jets off, and a small theropod startles and turns one eye on you. Stegosaurus swings its spikes round, Carnotaurus charges straight and overshoots, Dilophosaurus shows its crests ("no frill, no venom"), and Lystrosaurus digs in.
   - **An age's close-up is its biome.** It shows its living species (tap one for its close-up) and its **small life**: animals of the age too small to revive, such as Marrella at Burgess, belemnites in the Blue Lias, Confuciusornis in the Jehol and gar at Hell Creek. Tap one to have it named.
6. **Unearth.** Every age you restore opens a quarry in its pit, and the quarry stays open until every find is out. Ages that are already alive get one too, with the overburden already off.
   - **The crew** strips the overburden on the restore's real timer, and each find (3 or 4, one per species, evidence first) surfaces in turn. Nothing spoils while you're away, and hand-digging never speeds a restore.
   - **The rock sets the method,** following real fieldwork:
     - **Bone quarry** (mudstone and sandstone): pick, brush, glue, plaster. The pick clears matrix fast but cracks any bone it touches. Brush beside the bone, glue the cracks, then jacket it. The plaster sets on a short real timer (2–10 min by tier), then you flip it and carry it out.
     - **Slab quarry** (Burgess, the Ordovician and Silurian, the coal forest, Monte San Giorgio, the Jehol): chisel, brush, box. Split from an open edge, and brush a fossil square first or the split can break it.
     - **Nodule bed** (the Cleveland Shale concretions, the Blue Lias): brush, hammer, box. Brush a nodule to find its seam, then split it. An unbrushed nodule may shatter.
   - **Grading and finds.** Each find is graded Field, Good or Museum, catalogued (TP-J11-004), and pays RP by grade. One find per age is **evidence**, the fossil a behaviour is known from, and it says so: the Stegosaurus spike hole in an Allosaurus tail bone, the oviraptorid brooding on its blue-green eggs, the healed Triceratops frill. The guide lists every age's finds.
7. **The small motions.** Every motion is a whole pixel and a frame at a time. Animals breathe (the body above the legs lifts a pixel) on a clock set by their size through the quarter-power law, so a sauropod breathes every few seconds and a hatchling fast. Only animals with eyelids blink:
   - Dinosaurs and pterosaurs sweep a pale nictitating membrane across, as birds and crocodiles do.
   - Synapsids and the other reptiles close a lid of their own hide.
   - Fish, cephalopods and arthropods never blink.
8. **Grow the station:** Field camp → Field station → Research station → Research facility → Institute. Each level costs RP, needs some species revived (6 / 17 / 30 / 46) and takes real hours (20 min, 2 h, 6 h, 16 h). Each one reaches three more ages.

A new sanctuary starts with the camp, the Burgess reef already alive, Olenoides back in it, and 150 RP. The save version is 4, and older saves (the island, or the route of fossil sites) start afresh.

## The roster
There are 76 species, from Olenoides and Anomalocaris to Tyrannosaurus and Mosasaurus. They include ammonoids (Manticoceras, Ceratites, Asteroceras, Perisphinctes, Ancyloceras, Baculites), sea scorpions, the first air-breathing animal on land, Devonian fish with limbs, coal-forest giants, sail-backed synapsids, Permian therapsids, marine reptiles, pterosaurs and dinosaurs. Every animal was audited against recent work: lips on theropods, feathers where the family had them, fat on the big ones, keratin on horns and crests, and the 2023–2026 revisions (Anomalocaris's straight arms, the shorter and stockier Dunkleosteus, Arthropleura's head, the Edmontosaurus "mummy" hooves and crest, Spinosaurus's keratin crest). The paleoart approach and the behaviour sources are in `RESEARCH.md`.

## The tree of life
This is the field guide (the tree icon in the header). At the top is a time-scaled tree of all 76 species, from the Cambrian to the K–Pg line. The Palaeozoic is squeezed into the left 45% so the Mesozoic has room, and red dashes mark the five great extinctions. A branch lights yellow once you hold anything on it, and tapping a leaf name jumps to its entry. Below the tree is one plate per age in route order, with its restore state and an entry per species: diet, realm, clade path, formation, a blurb, how it's drawn and why, its behaviours (logged or *not yet observed*), and a Revive button. Ages past the station's reach are redacted, the way CyberDefense redacts an unmet bot.

## Controls
Drag the field, scroll, use the arrow keys or use the ribbon to travel round the island. Tap an animal or an age's ground for its close-up, the station or the K–Pg stone for its card, and today's ground to hear what grows there. Tap a green chip to collect, or a yellow mark to log. In a quarry, pick a tool from the tray and tap or drag across the squares: the pick and the chisel strike each square they reach, and the brush works as you sweep back and forth. Esc goes back, M mutes.

## Look
- CyberDefense's rules carry over: one 2:1 grid, voxel models at 16 units to a tile, light from the upper left, five-step hue-shifted ramps, a 1px K outline, no gradients and no blur on the field, and stepped fades. Pieces print in with the yellow scanline. Swimmers are painted one fixed step toward the sea's colour.
- **Colour: the 1993 park's palette.** **Park yellow is yours**: the lamps, the selection, the buttons, the field-note mark, the lit branches. **Phosphor green is RP.** **Maroon is the park's livery** and never marks danger. Today's land takes modern greens, straws and greys with five steps to each kind, and its flowers are cream, rose and cornflower, never the park's yellow. An age not yet restored shows its own rock round its dig, with survey dashes at its edge that turn yellow when it's the one you can restore next.
- **The station** is the 1993 park's lodge style taken toward the Mediterranean: tents and a radio mast at the camp, then a whitewashed lodge, a loggia, an orangery, a bell tower, and at the institute a palm-thatched rotunda hung with maroon banners.
- **Creatures** come from one skeleton builder per body plan: dinosaurs (and the sprawling synapsids, amphibians and early reptiles), swimmers, coiled and straight cephalopods, trilobites, sea scorpions, millipedes, radiodonts, lobopodians, pterosaurs and the griffinfly. Each is built in four poses for four stages and baked lazily at 8 headings.

## Not done yet
There's no day/night cycle, no iOS wrapper, no app icon and no manifest. Sound is only the suite's `ui-blip`. Costs and timers are first guesses and haven't been tuned past a first session. Animals don't interact across species (no predation), and the reconstructions are sized for readability, not to scale. More is researched but not built (heat gaping, head-tucked sleep, seasons, screen-washing, stage-specific behaviour). The list is in `RESEARCH.md` under Backlog.
