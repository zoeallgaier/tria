# Triassic Park research: sources and backlog

This file has what isn't in the code: where the design came from, the evidence behind it, and researched features that aren't built yet. The data itself (species, ages, foods, finds, small life) lives in `index.html`.

## Where the loop comes from
- **Jurassic Park Builder** (Ludia, iOS and Facebook, July 2012; servers shut March 2020). Dinosaurs earn Gold on a timer and you tap to collect. Feeding levels them up, with evolve gates at 10/20/30 and a cap at 40. Amber is rolled into eggs, everything runs on timers, and premium Bucks speed it all up.
- **Triassic Park keeps** one sanctuary you come back to, real-clock timers that run while the page is closed, capped earnings you tap to collect, visible growth stages, and feeding that only raises an animal (nothing goes hungry).
- **Triassic Park drops** the premium currency, speed-ups, the slot machine, the film characters, the theme park, pens and amber.
- Sources: en.wikipedia.org/wiki/Jurassic_Park_Builder; jurassicpark.fandom.com/wiki/Jurassic_Park:_Builder/Dinosaur_Growth; gamezebo and pocketgamer walkthroughs.

## The 1993 park's look
- The Explorers' livery was lime green, yellow and maroon (Ford's history; art director John Bell). The logo is red, yellow and black. The visitor centre had palm-thatched roofs over a rotunda with banners inside.
- Triassic Park takes the lodge style toward the Mediterranean: whitewash, terracotta, arches, shutters, a bell tower and cypresses.
- Sources: at.ford.com (2024-02 "TBT" Explorer post); jurassicpark.fandom.com/wiki/Visitor_Center; syfy.com interview with John Bell.

## How the biomes were picked
- **2026-11-28 redesign:** the park was cut from 15 ages (Cambrian to Cretaceous) to 9 biomes (Permian to Cretaceous), and from 76 species to 33, one to three from each major clade, so the tree of life reads at a glance. The Permian red beds are the tutorial. The Palaeozoic ages, their builders (trilobites, sea scorpions, radiodonts, lobopodians, millipedes, the griffinfly) and their species are in `archive/index-v4-2026-11-28.html`. The plant succession notes below still hold for the ages that remain.
- The plants keep their real order: *Walchia* (Permian), *Voltzia* and *Dicroidium* (Triassic), the conifer–cycad–ginkgo–fern Mesozoic, the first flowers (Jehol), and broadleaf and palm forest. There's no grass anywhere.
- Each biome stands for an age, not a single formation, so its species can come from several continents. The guide's footnote says so.
- **Births:** ichthyosaurs (embryos in the mother, the Berlin–Ichthyosaur bonebed as a calving ground, Kelley 2022), plesiosaurs (*Polycotylus* with its fetus, O'Keefe & Chiappe 2011) and mosasaurs (newborns in open-sea deposits, Field et al. 2015) were born live at sea, so their families have no nest. The dinosaurs, synapsids and early reptiles nest.

## Paleoart method
- **Brian Engh** works skeleton first and then adds soft tissue from the nearest living relatives, avoiding the "shrink-wrapped" look. **All Yesterdays** (Conway, Kosemen & Naish 2012) adds fat, wattles, crests and odd behaviours.
- In practice: lips over theropod teeth, feathers on coelurosaurs and fuzz on pterosaurs, keratin on horns, crests and spines, real bulk on big animals, and display colour only where there's a reason for it. Colours are guesses unless noted.

## Anatomy the builders follow (2026-11-28 redesign)
- **Lips:** large theropods had extraoral tissue covering the teeth when the mouth was shut, lizard-like rather than muscular (Cullen et al. 2023, *Science*). So every jaw closes on one lip line, turning up at the corner under the eye.
- **Thighs:** the caudofemoralis longus, the main limb retractor, ran from the tail base to the femur's fourth trochanter. That's why the tail is thick at its root and the thigh is a drumstick over a slim shin (Allosaurus sulci, 2017; Stegoceras, 2022).
- **Scelidosaurus:** spaced, non-touching keeled scutes in parasagittal rows, horny head scutes, and a pair of curved, horn-like occipital osteoderms (Norman 2020, *Zool. J. Linn. Soc.*, four papers).
- **Tanystropheus hydroides:** a wide, flat snout with the nostrils on top, an aquatic ambusher (Spiekman et al. 2020, *PeerJ*).
- **Psittacosaurus:** countershaded, with tail bristles (Vinther et al. 2016, *Curr. Biol.*). Jugal horns come from the skull.
- **Diplocaulus:** the boomerang skull reached its adult shape at about 100 mm midline length (Olson, *Fieldiana*; Rinehart & Lucas 2001).
- **Stegosaurus:** 17 plates in two staggered rows, the largest over the hips and the base of the tail, and two pairs of tail spikes angled out and back.

## Revisions the roster follows (2020–2026)
- Anomalocaris: soft prey, with straight arms held out for speed (Bicknell et al. 2023, *Proc. R. Soc. B*).
- Dunkleosteus: about 3.4 m, deeper and stockier (Engelman 2023, *Diversity*).
- Arthropleura: stalked eyes and millipede-like mouthparts (Lhéritier et al. 2024, *Sci. Adv.*).
- Edmontosaurus "mummies": hooves, and a fleshy midline crest that becomes tail spikes (Sereno et al. 2025).
- Spinosaurus: a keratin head crest, from the Niger species (*Science*, Feb 2026).
- Theropod lips (Cullen et al. 2023, *Science*). Carnotaurus: feature scales scattered, not in rows (Hendrickx & Bell 2021).
- Psittacosaurus: countershaded for closed forest (Vinther et al. 2016, *Curr. Biol.*).
- Ichthyosaurs: blubber and countershading (Lindgren et al. 2018, *Nature*). Mosasaurs: a bilobed fluke (Lindgren et al. 2013, *Nat. Commun.*).
- Dilophosaurus: robust, thin crests, no frill and no venom (Marsh & Rowe 2020, *J. Paleontol.*). Dimetrodon's sail was for display.

## Behaviour evidence (citations for `beh` and `POKE`; some are for species and finds now cut)
- Herds and crowds come from trackways, bonebeds and moult heaps. Nesting: Maiasaura colonies (Horner 1979) and the brooding oviraptorids.
- Sparring: ankylosaur flank injuries (*Zuul*, Arbour et al. 2022), pachycephalosaur domes (Peterson 2013), Triceratops horn-locking (Farke 2009).
- Feeding: Baryonyx gut contents, azhdarchids hunting on foot (Witton & Naish 2008), the Allosaurus tail with a Stegosaurus spike hole (Carpenter 2005), Allosaurus scavenging its own kind (Drumheller 2020), Repenomamus with a Psittacosaurus in its gut, Deinocheirus as a megaomnivore (Lee 2014).
- Resting: *Rusophycus* traces, Lystrosaurus torpor (Whitney & Sidor 2020), theropods resting palms-in (Milner 2009), *Mei long* asleep (Xu & Norell 2004).
- Other evidence: Tanystropheus as an ambusher (Spiekman 2020), Shonisaurus birthing grounds (Kelley 2022), the Coelophysis "cannibal" that was a crocodylomorph (Nesbitt 2006), the Psittacosaurus crèche (Zhao 2014), Diplocaulus dug from burrows (Bakker 2013).

## Landscape audit (2026-11-28)
This audit compares the three maps the game has had (the island, the route of fossil sites, and the coast) and sets out what replaced them.

**What the earlier versions got wrong:**
- **The island** (the first version): the layout was right, with the camp in the middle, but the land was one environment. It was a single jungle of two tree kinds at one density, with a beach ring, khaki earth at the camp, and no transitions, relief or motion.
- **The route of fossil sites:** the camp sat in a corner. Each site was a pen-sized patch on bare earth or grey strata with hard tile-edged borders, and there was nothing between the sites.
- **The coast** (the version before this one):
  - Most of the field was "today's badlands": one contour-banded beige and grey ground with one repeated hoodoo.
  - The ages floated in it as hard-edged discs, a long scroll apart.
  - Only the sea and the animals moved. There was no modern life at all, and the scroll made the camp a dead end.

**What it is now:** a compact spiral of ages around the camp, set in today's land. That land comes in 12 kinds, chosen so that every island has some of each. They are levelled from two noise fields, one for moisture and one for height, plus the distance to the sea.

| Kind | Where | Ground | Plants | Life |
| --- | --- | --- | --- | --- |
| Olive grove | the camp | yard earth, then grass, and a tilled vineyard wedge | olives on a lattice, vine rows, grass | campfire or stack smoke |
| Meadow | middling wet | grass clumps, flower drifts | grass, wildflowers, a few oaks and bushes | butterflies, flocks |
| Woods | wet, low | leaf litter, sun flecks, toadstools | oak, birch, bracken | falling leaves, flocks |
| Pine forest | wet, high | needle beds, stones | Scots pine, spruce | |
| Maquis | dryish | dusty olive ground, stones, low scrub | bushes, heather, olive, umbrella pine | flocks |
| Steppe | dry, low | wind-combed straw | dry grass, sage | dust devils |
| Badlands | dry, high | strata bands | hoodoos, dry grass | dust devils |
| Rocky upland | highest | rock, cracks, grass in hollows | boulders, heather, a pine | |
| Dunes | dry, behind the beach | rippled sand, shells | marram, driftwood | |
| Salt marsh | wet, behind the beach | grass and pools, mud lips | reeds, cattails, willow | dragonflies |
| Rocky shore | headlands | slabs, cracks, tide pools, barnacles | boulders | gulls |
| Beach | every shore | sand, wet sand, shells | driftwood | surf, rising fish, gulls |

Kinds meet across a dithered seam a few pixels deep. Every slope is lit or shaded by one palette step. The wind sways all plants, the ancient ones included, in a travelling gust wave. A living age meets today's land at a ragged seam, and no modern life goes onto it. The landmarks are the landing, the K–Pg stone at the end of the spiral, a lighthouse and a windmill.

**Still open:** rivers and lakes in today's land, roads between the ages, seasons (browning steppe, autumn woods), and the research note's ambient life for each age.

## Backlog: researched, not built
**Idles on the real clock** (none of these needs day/night lighting):
- Gaping in the heat. At the hottest real hour, dryland theropods (Dilophosaurus, Utahraptor, Giganotosaurus, Oviraptor, Velociraptor, Carnotaurus) hold a slow open-mouth gape, the way birds and crocodilians cool off. Needs a new baked pose.
- Sleep. At dusk, small feathered theropods tuck the head under the arm (*Mei long*), and the big ones lie with the head on the ground. Needs a pose.
- Morning in the Jehol: Yutyrannus fluffed against the cold (about 10 °C mean annual temperature).
- Seasons through the real month for the monsoonal ages: the river steps up and down, and the ferns brown by one ramp step in the dry.

**Motion polish:**
- Small theropods hold the head still while the body walks: pinned two frames, then a 1-unit hop.
- Wet-dog shakes and preening for the feathered.
- A metachronal leg wave on arthropods (two frames).
- Pterosaur launch: crouch, vault off the forelimbs, first beat.
- Archaeopteryx flies in short flapping bursts, then runs.
- Spinosaurids and Deinocheirus wade still, then lunge sideways.
- Marine reptiles surface to breathe every 30–120 s by size.
- Elasmosaurs never S-curve the neck.
- Sauropods: titanosaurs walk wide-gauge, and the tail stays off the ground.

**Stages:**
- Psittacosaurus walks on four legs as a hatchling and two as an adult.
- Young Pachycephalosaurus are flat-headed.
- Young Diplodocus have narrow snouts.
- Hatchling cycles run about 1.4× faster.

**Digs:**
- Screen-washing for microfossils (teeth, scales, eggshell) at Kem Kem, or as a second dig at any quarry: bucket, 1 mm and 0.6 mm sieves, tweezers.
- Prospecting float up the slope before a quarry opens.
- Joggins stumps with Hylonomus inside.

**Atmosphere:**
- The Siberian Traps haze late in the Glossopteris age, as a stepped warm-grey tint.
- The Solnhofen horseshoe-crab death march, a trackway ending in its maker.
- Enrichment props.
- Predation across species. There's none now.
