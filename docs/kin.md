# Kin, your Mini's companion

## The Yutyrannus (2027-01-02)

Zoe: "add a yutyrannus kin but about the size of velociraptor. furry lil trex!! make her cute!", then "still needs to look
like a trex tho". A breed of the Theropod on the T. rex's rig (`dinoThero`, `fx` `thero`), a Velociraptor's size
(50 by 39 pixels facing you; the Velociraptor is 51 by 42, the T. rex 73 by 57).

- **The build is the T. rex's** (`DINO_SHAPE`), its head bigger for its size: heavy thighs, a tail that tapers, and its
  `tiny` two-fingered arms (a real one had three fingers; two is what reads as a T. rex). The first go had a crest,
  mittens and a brush of a tail, and was a raptor.
- **The head** (`DINO_SKULL.yuty`) is the T. rex's with a rounder brow and a doe's eye. Bare on top: a tuft there in the
  second colour was an ear.
- **The fluff** (`dinoFluff`, `fluff` on a build): locks that melt into the body at the root and end in a point a shade
  deeper, in rings round the barrel, hips and tail, a mane down the nape, a lock or two at each cheek, trousers on the thighs (in
  `dinoThero`). They are solids, so they show whichever way it faces, and curl with it asleep.
- On the fluff the theropods' back bars are left off (`bare`), since they broke up into grey noise; Stripes still draws them.
- The second colour is the ruff and the end of the tail, called that in the maker (`KM_SECOND_OF`), so it can be picked
  on a Solid coat. Cream and Sand to start.

Checked headless in WebKit: 4,046 drawings (every pattern, wear, claw and most eyes in 17 stances), none threw, none cut off, and
1,750 of every other Kin the same pixel for pixel. About 12 ms a drawing on a Mac, not timed on a phone.

## The Cuttlefish, the Squid and the Trilobite (2027-01-01)

Zoe: "add trilobites and cuddlefish and squid kin". Two species in Aquatic beside the Octopus, and a breed of the Marine,
where the other animals older than the dinosaurs are. 73 species.

- **The Cuttlefish** (`kinCuttle`, `rad` 16 and 15): side on, a broad mantle over a frill in the second colour with a wave
  running down it, a big dark eye, a beard of short arms, the top pair held up. Glad, bands of the second colour run along its
  back whatever its pattern. Common and Flamboyant (`flam`: stubbier, soft horns, bright arm tips). Its line is "Call it
  a cuddlefish. It doesn't mind." and Find an animal knows it by that word (`aka` on a species).
- **The Squid** (`kinSquid`): upright and facing you, its fins at the top, four of its arms with air between them (six ran together
  into a beard), two long ones ending in a paddle. It jets: the mantle squeezes as the arms draw in. Reef (`rad` 15), Bobtail (13,
  `bob`: round, ear fins, no long arms) and Giant (19, `giant`).
- Both are lit by `kinLit` and swim in eight (`KIN_BEATS`), and draw their own markings (`KIN_CEPH`), set on the body,
  never noise. Their eyes are kinds of their own (`cuttle`, `orb`). An iris along the foot of a squid's eye read as tears: keep it inside the dark.
- **The Trilobite** (`dinoTrilo`, `fx` `trilo`): a solid, seen from well over it (`dinoRoll` 0.98) or its bands don't show. A half
  moon of a head with a spine off each cheek, seven jointed bands, a tail shield, legs that ripple, two feelers, the
  Anomalocaris's glossy eyes. The middle lobe is the second colour, called that in the maker.
- **Asleep it rolls up in a ball**, as a real one did. Its body is a chain of bands on a line that bends (`link`), so the ball is the
  same drawing with every band turned half a radian.
- Its patterns are its own (`pats`): Bands, Border, Spots, Solid. Stripes broke up between the bands and Belly never showed.
- **`room` on a form** is how much further off it settles than its size asks. `kinCover` lets up to a third of a Kin stand
  behind its Mini, and on a long one looking at its Mini that third was its face.
- In coins (`KIN_PRICE`) the first two are 80, as the Octopus is; the Trilobite is the Marine's. **A new species wants a price there**, or it is free.

Checked headless in WebKit: 12,825 drawings of the six breeds (every pattern, wear, eye and stroke), none threw, none cut off,
and 5,192 of every other Kin the same pixel for pixel. In the city and the maker too. About 2 ms a drawing on a Mac, a
trilobite's first stroke about 50, not timed on a phone.

## On the floor at home (2027-01-01)

Zoe: "kin can walk/sleep etc higher up in apartments than they should, causes for weirdness visually when theyre playing
or sleeping upo higher". A Kin in a home was still moving on the street's ground, which goes back as well as across; in a
home, back is the wall. Measured over all 244 breeds, Play took one anywhere from 30 rows up the wall to 30 under the floor
(a T. rex the furthest), and it then walked, sat and slept wherever it had stopped.

- **Indoors there is one line of floor** (`F.indoors`, set in `roomOf`): a Kin is on its Mini's line or up to `KIN_DEEP` (5)
  rows before it. `kinMove` holds it there, so anything new that sends a Kin somewhere is held too. Never move one in a home
  by setting `F.u` and `F.v` to a spot off that line.
- **Play is laps at home** (`kinLaps`): twice there and back past its Mini, as far each way as the walls leave, ending where
  it began. On the street it is still a ring. A big one runs past its person then, and only then.
- **What floats comes down to sleep** (`F.low`, `KIN_NAP`): just off the floor, where it slept 14 to 25 rows up, across the
  armchair. Awake it floats where it did. A bat still hangs from its own perch.

After: every breed 0 to 5 rows, playing, walking, fed, greeting and asleep, in the tower and on a pinned home.

## Face to face, and the walk backwards (2027-01-01)

Zoe: "as the mini walks in and the kin greets them they kind of fight to walk toward each other. can we do a backwards
walk animation for kin?" The Kin's spot was beside its Mini, and its Mini was walking over it, so a Kin pushed through,
turned, and flickered between standing and walking.

- **The greeting** (`kinGreet`, started by `greetKin`): it trots up (`come`), hops with a heart a step short, then walks
  **backwards** before its Mini, facing it, at its pace (`back`), turns and goes ahead (`lead`), and settles beside it
  when it stops. `F.greet` is the whole state.
- **You say hi and pet it** (2027-01-01, Zoe: "the kin greets me and I should say hi and pet it too"): out of the lift you
  wave with a Hi as it runs up (`stepOut`), stop when it reaches you, it comes in under your hand (`pet`, `M.reach`), you
  pet it (`petIt`, `PET_S`), and then you walk in with it backing up before you. If the greeting was cut short you pet it
  where you stop (`A.petted`). Only at your own door, none under Reduce Motion. A treat or Play asked for ends the greeting.
  A big Kin is measured on its feet first: a horse was narrow sitting, and swapped sides halfway across. Run with every species.
- **Backwards is the same walk, run in reverse**: `F.step` counts down, so every rig has it with nothing to draw. Every
  kind was run through it (89), and none passes through its Mini or faces the wrong way.
- **A Kin follows a slow Mini at its pace** (`F.lsp`), which is what stopped the flicker everywhere else too.
- In a home a Mini that wanders asks its Kin to make room first (`A.ask`), never walks through it.

## What they wear, redrawn (2026-12-31)

Zoe: "redesign all the kin accessories". The same seven (Collar, Bell, Bandana, Bow, Scarf, Flower, Service vest) under the
same names and colours, so a kept Kin comes back wearing its own. They were flat blocks: a bar across a lion's chin, a
scarf like a bib, a bow you couldn't read.

- **One way for every rig** (`kinWearAt`), the quads' too, which had their own. Drawn on the real pixels, after a grown Kin
  is grown (`p.later`, the two apes), so nothing worn is ever doubled.
- **Each has its own light, shade and dark edge** (`kinWearInk`, `inkEdge`), the edge only where it lies on the Kin. The
  gold is edged in brown, never the cloth's colour.
- **Round the neck is measured** (`kinNeck`): the pixels where the body meets the head, so it goes round under the chin on
  any animal and never over a mouth. A sculpted one has a real neck, so its band goes straight across (`band`).
- **The pictures** are `KIN_PINS`, two sizes each, the small one and the one for a grown or sculpted Kin: a bow with a knot,
  a flower with its leaf, a round tag, a jingle bell, the vest's heart. The bandana is a dotted kerchief; the big scarf is striped,
  with a fringe; the vest has a pale hem.
- **A bow or a flower finds its own spot** (`spot`): the nearest to `A.ear` clear of the eyes and still on the Kin, found
  once at rest with its eyes open (`kinPinAt`), so it never jumps at a blink.
- A new species gets all of it for free from its `neck` and `ear`. On its back a Kin still wears nothing round its neck.

Checked headless in WebKit: 13,925 drawings (all 244 breeds, every wear, standing, walking, sitting, lying, asleep), none threw,
none cut off, and with None on every breed the same pixel for pixel. A bat asleep hides its bow, as it did.

## The horse, redrawn (2026-12-31)

Zoe: "redesign the horse ew". It was the pet head with a cone for a snout: a cat facing you, a pig side on, no neck.
The quad rig still runs it (coat, wear, moods, eyes); its shape is its own now, off one `HORSE` form.

- **A long face** (`kinHorseHead`) ending in a broad soft muzzle, its nostrils wide apart (`kinHorseFace`: dark on a dark
  coat, pink on a pale one, paler on a black one so it shows). Eyes set wide. Small `leaf` ears, a kind of their own.
- **An arched neck** (`kinHorseNeck`), the mane in locks down it (`kinHorseMane`, `kinHorseNape`, `kinLock`) in two shades
  (`kinHair2`), a forelock clear of the eyes, a full tail (`kinHorseTail`).
- **Facing you it stands** (`kinHorseLegs`), it never sits like a dog. Begging it tucks its forelegs, on its back its legs wave.
- Socks stop at the knee (the bay's black points); a blaze runs the whole face, with white feet (`kinHorseBlaze`).
- **The pony** is the same drawing at pet size, shorter in the leg and shaggier (`shag`).

## The shadows, measured (2026-12-30)

Zoe: "audit and fix the shadows on all kin". Every Kin stood on one ellipse, its width off `F.g` alone. Measured over
all 244 breeds in seven poses it was off the feet's middle in 781 of 1,323 ground poses and narrower than what touched
the ground in 802; the sculpted ones stood above theirs, 33 of the 55 that float had one far smaller than they are, and a hop
never changed it.

- **`kinFoot` measures it off the Kin's own picture**, so a new breed has the right one with nothing written down:
  standing, its feet (a little toward the body over them); lying or asleep, its length; afloat, its body, fainter.
- Anything moving is measured standing (or on its first stroke), so a shadow never jitters with the legs.
- **Curled in a C it throws its own outline** (`kinCast`), or the ground inside the C would go dark.
- It narrows as the Kin rises (`F.up`), as the city's birds' do. One that hovers (the Halo) leaves it on the ground.
- Your own Kin's teal line is as wide as its shadow. The maker's stage and the live charm have no shadow, as before.

Checked headless in WebKit: 12,440 shadows (every breed, both ways round, on the ground and up), none threw, and five
Kin in the city itself. No Kin's drawing changed.

## Asleep in a C (2026-12-28)

Zoe: "for sauropods, xeno, and aother longer faced or tailed animals can we do a cute c shaped sleeping position?", then of
a first go that closed into a ring, "too much", "semi cirlce not full circle". **An open half circle, never a ring.** They
lie down straight (`s-lie`), then curl when they fall asleep (`s-sleep`).

- **Who**: the sauropods, the theropods, the hadrosaurs, the Pachycephalosaurus and Ankylosaurus, the Western, the Wyvern
  and the Xeno (`dinoCurls`), and drawn small, the geckos, bearded dragons, salamanders and newts (in `kinLowSide`).
  Not the Triceratops or Stegosaurus (a frill and tall plates don't bend), the pterosaurs, the swimmers, the Umbra or
  the Goblin.
- **How** (`dinoCurl`): the rig lies down as ever and the finished solid is bent round along its spine, so spines, sail,
  wings and tail blade come along and a new build curls for free. The ribs hardly bend, the neck and tail do. It is seen from
  higher up (`DINO_CURL_TILT`), or a C on the ground is a flat line. `DINO_CURL_TURN` is how far round it goes and
  `DINO_CURL_YAW` which way it opens: those are the dials. Markings are measured on the straight animal (`un`).
- `stiff` on a part keeps its shape (the Queen's crest). `P.curl` tucks a two-legged one's feet in.

Checked headless in WebKit: 744 drawings asleep (every pattern, wear, body and eyes), none threw, none cut off, and
every other pose of every breed the same pixel for pixel.

## The Goblin (2026-12-28)

Zoe: "add a silly little goblin mythical kin". One breed, so no Breed step: great leaf ears (a bite out of one), a droopy
nose, two eyes that don't match, a snaggletoothed grin, a pot belly in scruffy shorts and feet too big for it. Its second
colour is the Shorts.

- **A rig of its own** (`goblinRig`, `fx: 'goblin'`), as nothing else stands up straight: one frame at the hips that leans,
  with everything above set in it. It is still a solid like the dinosaurs (a row in `DINO_SHAPE` and `DINO_SKULL`).
- **The face** (`goblinFace`) is one round egg (`GOBLIN_EGG`); `goblinOn` says where a spot down and across lands on it, and the
  eyes, the grin and the teeth are all laid on by it. Facing you it shows both eyes (`both`), where a dinosaur shows one.
- **The eyes** are the kind `goggle`: `d` the near one, `far` the smaller one. Only its Natural eyes don't match.
- **It has no tail, so its ears wag** (`perk`): up when it's happy, down when it lies down. Glad, it throws its hands up.
- **Patterns**: Warts (each on a set spot of it, `warts`, never noise), Belly, Solid. Painted claws are its toenails.

Checked headless in WebKit: 1,231 drawings, none threw, none cut off, and all 243 other breeds the same pixel for pixel.

## No Santa hat (2026-12-28)

Zoe: "remove santa hat from kin and minis". Gone from every plan's Wear (`KIN_WEAR`) and from the drawing; a Kin
kept in one comes back wearing None (`cleanKin`). Where a hat would sit is still worked out on each body (`A.top`,
a dinosaur's `hat`), unused, for the next one. The Santa hat charm left on 2026-12-30.

## The Umbra (2026-12-28)

Tria's own, beside the Xeno, which is as it was (Zoe wanted a Xeno facelift; this had replaced it for an afternoon, and
she picked having both). A dark, soft night creature that carries its own light, in the second colour (called Glow).

**Redrawn twice the same day.** Zoe: "make the umbras less dino like" (the first were on the dinosaurs' rigs: a level body, a
neck, a snout with a jaw, bird's legs, claws, back fins. **Keep all of those off it**), then "redesign to be smaller and cuter
and more polished visually": about two thirds of the height, nearly all head, big eyes low on the face, tiny round limbs.
Their rig is their own (`umbraRig`), sharing only the tracing.

- **What they share** (`umbraHead`, `umbraFace`): a bun of a head that looks straight at you, two tall eyes with a rim of its
  own light (`umbraEye`, the art `lamp`; a pale coat's have no rim, `bead`, as a pink one looked sore), a three pixel smile
  tucked between them, a blush, and ears whose tips are light. The two eyes are set on one row, the same way off the middle.
- **Clean at this size**: every part is `smooth` and `clean` (no grain, no alternating pixels where two shades meet). A light
  is `raw` (`umbraLamp`, the chest's), so no shade ever falls on it.
- **Lantern**: upright on two round feet, nubs for arms, a tuft of a tail, its lamp on a short stalk over its crown.
- **Halo**: no legs, it floats (`hover`), a little bell of a body with a wispy hem, soft lop ears, and its ring lying flat over
  its head like an angel's (`ring` its size, `over` how high).
- **Prowler**: a kitten on four short paws (`umbraProwl`), no neck, its tail up with the lamp on the end. Facing you the tail
  comes out to the side, clear of the ear.
- **Patterns**: Glow (one light on the chest or haunch, `umbraMarks`), Bands, Solid. Names, colours and patterns are as they
  were, so a kept one comes back as itself.

Checked headless in WebKit: 924 drawings of the three, none threw, none cut off, and every other breed the same pixel for pixel.

## No Farmbot, no Microduck, and no label line in the maker (2026-12-28)

Zoe: "remove microduck and farmbots kin". Both species are gone, and what only they drew (`kinFarmbot`, the `bot` plan,
`kinBotSide`, `kinBotFront`, `kinDuck*`, `S.glow`). In git before this date. Mythical is the Dragon, the Xeno and the Umbra, 70
species in all. The city's own farmbots were scenery, not Kin, and stayed until the Farms went (2027-01-02).

**A kept one comes back as its nearest** (`KIN_RENAMED`), name kept, a coat and a wear kept where the new one has them:
a Farmbot as a Firefly, which hovers and glows as it did; a Microduck (and the Sproutbot and Tidybot it was) as a Duck.

Zoe, on "Aquatic Goldfish" over the grid: "and this eyebrow across the editor". The line over every group in the Kin maker
(what it is, what's picked) is gone; the chip and the ringed cell already say both. `kmGroup`'s `label` is what
VoiceOver calls the group. The fact with its i stays, and so do the names on the dock's colour rows, which tell two rows
apart. A Kin with one pattern (the bee) had its colours in the pane under such lines; they are in the dock as everyone's
are (`kmSwatchesHtml` is gone). The Mini maker keeps its lines, where one part stacks several groups.

Checked headless in WebKit: all 240 breeds left the same pixel for pixel in eight poses, none threw.

## The Western, the Wyvern and the Xeno, sculpted (2026-12-28)

Zoe: "redesign wesrern and wyvern dragons like we did with dinosaurs", "and xeno". The Western,
the Wyvern and the Xeno's Drone and Queen are solids now, on the dinosaurs' own machinery
(see **The dinosaurs, sculpted**): a row each in `DINO_SHAPE` and `DINO_SKULL`, a rig by `fx` in `DINO_RIG`. Names,
colours and patterns are as they were, so a kept one comes back as itself. `myth: true` on a shape gives it scales and a
plated belly (ribs on a Xeno) in place of a dinosaur's bars.

- **The Western and the Wyvern** (Zoe: "western and wyvern are awesome", so **leave their look alone**). The Western
  (`drake`) goes on four legs with wings above them (`dinoFour`); the Wyvern on two, its wings its arms (`dinoThero`), a
  spade on its tail. `drakeWing` is the wing (arm, fingers, skin scalloped between), `drakeCrest` the spikes,
  `drakeHorns` the horns. They walk in eight drawings and fly in six.
- **Both a fifth smaller** (Zoe, the same day: "scale down the western and wyvern a bit to even out the total dragon
  sizs"): `u` 1.7, was 2.1, so nearer the little Eastern and Sea. `u` is the only dial, the drawing is the same.
- **The Eastern and the Sea are as they were** (`kinLung`): both were redrawn that day and taken back out (Zoe: "they were
  cute before", "movement was soooo much better on the previous versions", then "undo the sea and eastern chages"). They
  have the water Kin's light and ripple in eight drawings (`kinMyth`, `beat0` to `beat7`), the same drawings underneath.
  **Don't sculpt them**: their charm is the small size, and a ripple that grows toward the tail while the head glides.
- **The Xeno** (`xeno`, `dinoThero`): a long glossy dome (`xenoDome`, its shine `xenoShine`), **no eyes** and a small mouth
  (Zoe, the same day: "remnove mouth and eyes from xeno", then "make mouth smaller with the mouth tongue"): `eyeless` and
  `small` on its skull (how far along the head the mouth starts; its jaw is only the front of the chin). A short silver
  grin, and the inner jaw is its tongue, out past the lips when it opens (`xenoInner`). With no eyes or cheeks to pick,
  the maker's Face step is dimmed for it (`kinEyeless`). A fifth smaller too (Zoe: "resize the xenos to be smaller"):
  `u` 1.7 for the Drone and 1.9 for the Queen, were 2.1 and 2.3. It has pipes off its back (`xenoPipes`), a jointed tail with a blade (`xenoTail`). The Queen has a
  fan of a crest and is bigger.
- In the maker a species with sculpted and little ones together (Mythical) keeps the little ones at their own scale.

Checked headless in WebKit: 3,976 drawings of the four, none threw, none cut off, and every other breed the same
pixel for pixel, the Eastern and the Sea too.

## The birds, the reptiles and the amphibians (2026-12-28)

Zoe: "give amphibians reptiles and birds the same facelift weve given the other kin". Lit as the water Kin are (`kinLit`,
its near-black coats lit up from their own colour), and moving in eight drawings where they had two (`kinEight`). Every
breed, pattern, colour and option is as it was. The Axolotl and the Sea turtle had it already, with the water Kin.

- **The birds** (`KIN_FLEDGED`: Chicken, Duck, Parrot, Songbird, Owl, Toucan, Penguin, Condor, Shoebill, Hummingbird) are
  the drawings they were, with feathers. A folded wing has its long ones laid under the small ones (`kinPlumes`), a spread
  one goes from right up to right down through level (`kinWing`, `lift`), and held up or out facing you it is a whole
  wing, not a horn. They fly on `beat0` to `beat7` at their own speed (`kinWingRate`), and nod as they walk. The Scarlet
  macaw's wing has its bright row (`band`, the second colour).
- **The low ones are redrawn** (`kinLowSide`, `kinLowFront`). Facing you they were a head on a puddle.
  - **Lizards, salamanders, newts, the chameleon**: the head up on a neck, legs that bend and end in toes, a tail that swings
    against the step and curls round beside them facing you. A salamander has the grooves down its side.
  - **Tortoises**: a tall dome of scutes (`kinScutes`: a rim, big ones over it, a pale heart in each), stout legs.
  - **Frogs and toads** sit up on their hands with their legs folded, and **go in leaps**: gather, push off, stretch out,
    reach for the ground (`leap0` to `leap3`, `kinLeapPose`, `kinLeapAt`). They swapped between two poses before.
- **Their marks are placed** (`kinSkin`): never on an eye, and a wart is a bump with a light on it, no longer noise.
- A new low animal picks a body by `kind`; a new bird goes in `KIN_FLEDGED`. The Bat isn't a bird, and is as it was.

Checked headless in WebKit: 22,540 drawings (every form in every pattern, wear, eye, claw and body), none threw, none newly
cut off, and the 197 other breeds the same pixel for pixel. About a millisecond a new drawing on a Mac.

## The dinosaurs' legs, apart (2026-12-28)

Zoe: "dino legs are too close together on the fron45deg view", "they all need a thigh gap essentially lol". Facing
you, the near foot stepped towards the far one, which used up the width of the hips, and on four legs the far
hind leg landed right beside the near fore one, a clump. Now they are set apart as the camera sees them (`apart`):

- **On two legs** (`dinoThero`, the flyers too): `hipD` and `footD` are how far a hip and a foot are to their side on
  screen, the near leg back and the far one ahead, the thighs a fifth slimmer. Daylight from the ankles up.
- **On four** (`dinoFour`): each pair is far enough apart that the far hind leg falls in line behind the near fore
  one, so three clear columns show.
- **The Quetzalcoatlus** stands on its hands too: they are set wider, its feet between them.
- Facing you only. Side on, sitting and lying are as they were.

## An animal's fact, off the Species step (2026-12-28)

Zoe: "remove the fun facts from the species page and style them like the 'i' on mini heights. make the I icon a
smaller eyebrow style tho", "and text". A form's or a species' status line (`kinStatus`) is Mini Heights' fact
row (`factHtml`, an i in `--heart`) at an eyebrow's size (`.card-fact.sm`, 14px and .74rem, muted). It heads
the breeds (under a long list like the dogs' nobody would see it), and heads Body for an animal with only one breed, which has no Breed step. Never on Species.

**Every breed has one** (Zoe: "add I fun facts for every kin", "or at least the niche kin"): `KIN_FACTS`, by species
and breed, one short line. A breed not in it uses its own row's (`f[4]`) or its species' `status`; those are mostly
the endangered and vulnerable notes, kept as they were. A new breed gets a line in one place or the other. They were
written from memory, only ones widely agreed on. The Mythical ones are ours.

The Mosasaurus is Marine's first breed, so it is the group's picture on the Species step and what picking Marine starts
you on (Zoe: "use mososaursu as the species representative"). Being wide, its tile shrinks alone there (`KM_WIDE`).

## The bugs' finish, and the humpback's flippers (2026-12-28)

Zoe: "humpback whale fins look too large; extend the design updates to bugs". The water Kin's finish (below), on the
Butterfly, Moth, Bee, Dragonfly, Firefly and Spider: the same drawings, sizes, patterns and options.

- **The light** is `kinLit`'s. A butterfly's or moth's wings are flat sheets, so theirs is only a breath (`sheets`);
  shaded round like a body they went muddy. Their fore wings are a region of their own (`KR.tail`), over the hind ones.
- **Wings beat in eight drawings** (`KIN_BEATS`, `kinBug`), `swim0` and `swim1` still the two ends.
- **A spider walks in eight** (`KIN_WALKS`, `step0` to `step7`), every other foot up and reaching while the rest push
  back; the jumpers still leap. `walk0` and `walk1` are still there.
- The Hummingbird and the Bat share the flying rig but aren't bugs; the Hummingbird has the birds' finish (above).
- **The humpback's long flipper** is about a third shorter and a pixel slimmer. Its flukes are as they were.

Checked headless in WebKit: 9,750 drawings of the bugs, none threw, none cut off; every other breed the same pixel for
pixel but the Humpback.

## The dinosaurs' open mouths, redrawn again (2026-12-28)

Zoe: "open mouths of therapods look like ass pls redesign". The mouth was one flat red slab with a square front,
painted over the lower jaw (a sliver was left) and the tongue, with teeth scattered along it. The six
theropods first, then every other sculpted dinosaur the same day (Zoe: "yes do the plant eaters and mosasaurus too", and
the Plesiosaurus with them). Only the pterosaurs differ, with a bill of their own (below):

- **The jaws open on air.** The lining is only the back of the mouth, its edge curving in, darker down the
  throat; the roof and the floor are lined inside the lips (`lined`), and so is what shows of the neck (`dinoThroat`).
- **The lower jaw is whole and a little deeper**, and the head tips back as it drops, so both halves move
  (a Triceratops's less, its frill goes with it). A beak keeps its horn round the lining.
- **A tongue** lies along the jaw with its tip lifted, shaded like the rest, not flat pink.
- **The teeth** (`dinoTeeth`), a meat eater's only (`teeth`, or no `nose`), are set on the pixels of the lip's own edge: points along the top at one spacing,
  a few single ones below between them (none below on one under 2 pixels a unit, the Velociraptor and Archaeopteryx).

Checked headless in WebKit: 3,466 drawings for the theropods and 5,596 for the rest, none threw, none cut off, and
every shut mouth and every other Kin compared the same pixel for pixel.

## The water Kin's finish (2026-12-28)

Zoe: "we just did an overhaul of all the dinosaurs, give the aquatic animals the same updated treatment", then
"dont overdo it though", they were "in a much better spot" than the dinosaurs had been. So a finish, not a redesign:
every design, size, marking and option is as it was. The swimmers (`kinFloat`, `kinBigSwim`) and the crabs. Not
the Ammonite, redrawn the same day, nor the sculpted sea Kin.

- **Lit as the dinosaurs are** (`kinLit`): each part is rounded up from its own edges, and the light goes round it in
  `dinoRamp`'s five shades. A pale belly only dims a little, or it goes muddy at this size. No checker
  between shades: this small it was speckle.
- **Eight drawings a beat** where there were two (`KIN_BEATS`, `beat0` to `beat7`, `kinSmooth`); on the big swimmers
  it runs from the head to the tail. `swim0` and `swim1` are still its two ends, for the reactions.
- A sea turtle's front flippers are regions of their own, so they stand off the shell.
- The crabs have the light only; their walk is as it was.

Checked headless in WebKit: 7,728 drawings (every form in every pattern, wear and eye), none threw, none cut
off, and the 204 other breeds the same pixel for pixel. A third of a millisecond a drawing on a Mac.

## The coats, placed, and eighteen new patterns (2026-12-28)

Zoe: "polish and update and maybe add more coat patterns for kin". The big cats, bears and cows had
hand-made marks; everything pet sized wore a random speckle for Spots, Patches, Calico, Tabby and Brindle.

- **`kinMarks`** is now every four-legged Kin's coat but a big cat's (`kinCatCoat`), a cow's patches, a deer's
  fawn spots and a few one-animal ones (panda, crescent, bandit). Each mark is placed in fractions of the head
  (`hd`) and body (`bd`), so it is one a real animal wears and holds still from pose to pose. **Never noise.**
- **Side on you see the animal's right, which facing you is the picture's left**: a patch over one eye, and its
  ear (`ear(1, c)`, `G.earInk`), is on that side in both views. Facing you, each eye is lit for the coat it lies on.
- **Redrawn**: Two tone (cheeks and chin too), Patches, Calico, Spots, Tabby, Tuxedo, Points, Mask, Socks (paws
  only; a red panda's and a horse's are as they were), Blaze, Tricolor, Brindle. The panda's eye patches show
  round its eyes. A cat's tail facing you no longer goes white with its paws.
- **New**: Husky, Saddle, Eye patch, Ticked, Merle (dogs); Marbled, Tortie, Van (cats); Dutch, Butterfly,
  Harlequin (bunnies); Stockings, Cross (foxes); Spectacles (bears); Belted (pigs, goats, cows, hamsters, guinea
  pigs); Dapples (horses); Back stripe (hamsters); Barred (hens, owls). Older ones went to more animals too
  (Rosettes on a cat, Patches on a deer or horse, a duck's Hood, Stripes on a frog, gecko or salamander).
- The Husky, Dutch bunny, Red fox and Mallard START in their own new one. A kept Kin keeps the pattern it was
  saved with, drawn the new way. On an older build a new pattern shows as the breed's own.
- A stocking, a cross fox's dark and a hamster's back stripe are fixed darks; the second colour is the pale part.
- Birds, frogs, lizards and hens: Spots are `kinFleck`, one to a cell, counted from the body.

A new pattern is a branch in `kinMarks`, a name in `KIN_PATTERN_NAME` and a place in a species' `patterns`.

Checked headless in WebKit: 97,326 drawings (every form, pattern, 18 poses, seven sets of ears, bodies and wear),
none threw, no outline changed, and the big cats and dinosaurs the same pixel for pixel.

## The Parasaurolophus and the Pachycephalosaurus (2026-12-28)

Zoe: "add parasaurolophus kin and another unique ornithiscian you feel confident designing
well". Breeds of the Ornithischian, both a biped's plan for what they wear, as the Maiasaura is:

- **The Parasaurolophus** (back after 2026-12-27, a new drawing): the Maiasaura's rig (`fx` `hadro`),
  a slimmer face and the long crest, a skull's `tube` (ahead, down, girth). The brow runs up into it in
  the coat, then it is banded in the second colour. All one thickness and colour it was a snorkel.
  Orange and Blue to start. One kept from before comes back as itself (`KIN_MERGED`); one saved again
  since the 27th was saved as a Maiasaura and stays one.
- **The Pachycephalosaurus**: up on two legs, the theropods' rig (`fx` `thero`), stout, with small
  arms and a beak. Its `dome` is the second colour, tipped forward into the brow and shaded into the coat
  at its foot, with separate bone knobs round the back and on the nose. A level rim was a hard hat, and
  knobs that touched were a headband. Yellow and Red, spotted, to start.
- The second colour is called Crest and Dome in the maker and can be picked on a Solid coat.
- A skull's own `crown` and `bow` are where its hat and bow go.

Checked headless in WebKit: 1,766 drawings (every pose, pattern, wear, eye and body), none threw, none
cut off, and the 237 other breeds the same pixel for pixel.

## The Mosasaurus, the Plesiosaurus and the Anomalocaris (2026-12-28)

Zoe: "add mososaurus, plesiosaurus, anomalocaris". The first two were taken out the day before (below) and
come back redrawn, the third is new. Breeds of the Marine, solids as the dinosaurs are, always
afloat (`float`'s life: no legs, no collar, a Bow or Flower):

- **The reptiles** share `dinoSwim` (`fx` `swim`): one wave runs from nose to tail, and four paddles row, the
  hind pair half a stroke behind. The far pair reach ahead so they show. The Mosasaurus has a
  monitor lizard's long toothed jaws (`DINO_SKULL.mosa`), a low `ridge` and a `fluke`; the Plesiosaurus a long
  raised neck, a small round head (`plesio`) and longer paddles.
- **The Anomalocaris** (`dinoAnomalo`) is seen a little from over it (`dinoRoll`), or it is only an edge: a
  banded body, a row of flaps down each side with a wave along them (the second colour, called
  Flaps), a tail fan, eyes on stalks, two jointed arms with spines that open for a treat.
- **Its eyes** (`kinStalkEye`, Zoe: "fix the anomalo eyes"): the whole ball on each stalk is the eye, dark and glossy, its
  iris a low crescent, the coat a thin lid round it, and both show. It was a dinosaur's small eye on a coat-coloured ball, a
  pompom. Every eye style has its own drawing at that size (`KIN_EYE_STALK`).
- **Eight frames a stroke** (`DINO_SWIM`), `yaw` how far each is turned to you, `at` how high it hangs. A form's
  `rad` is only the room it takes; it settles further off than a walker, being side on.
- `pats` is a form's own patterns where its group's differ (Belly, Stripes, Spots, Solid; the
  Ammonite keeps its two).
- They are the widest Kin (up to 98 pixels), so a tile over `KM_WIDE` is drawn at two device pixels to one.
- A Kin still kept as a Mosasaurus or a Plesiosaurus from before the 27th comes back as itself
  (`KIN_MERGED`); one saved since as an Ammonite stays an Ammonite.

Checked headless in WebKit: 2,322 drawings of the three, none threw, none cut off, and 11,202 of every
other Kin the same pixel for pixel. 10 to 22 ms for a new pose on a Mac, not timed on a phone.

## The Therizinosaurus (2026-12-28)

Zoe: "add therizinosaurus kin". It was a species until 2026-12-21; it comes back redrawn, a breed of the
Theropod on the T. rex's rig (`dinoThero`, `fx` `thero`):

- **Held upright** (`tilt`), a big round belly over wide hips, a short tail with a raptor's fan.
- **A long neck** (`swan`), one curve from chest to head. Bowing, sniffing and lying down it reaches well ahead,
  clear of the claws, so its drawing has more room at the sides, as a winged one's does.
- **The arms** (`arm: 'scythe'`, in `dinoArm`): a fringe of feathers and three curved claws as long as the arm,
  raised when it's happy. They never go under the ground (`soil`). Painted claws paint them.
- **Down** (`dinoDown`): tufts along the nape and back, the coat a shade deeper. Not drawn on its back.
- **The head** (`DINO_SKULL.theri`): small, a round brow, a leaf eater's beak, no teeth and no crest, a doe's eye.
- The feathers are the second colour, called Feathers in the maker (`KM_SECOND_OF`), so they can be picked on a
  Solid coat. Red and Cream to start.
- **One kept from before comes back as itself** (`KIN_MERGED`); one saved since as a Maiasaura stays a Maiasaura.

Checked headless in WebKit: 722 drawings (every pose in every pattern, wear, claw and eye), none threw, none cut
off, and 242 other breeds the same pixel for pixel.

## The Spinosaurus (2026-12-28)

Zoe: "add spinosaurus kin". A breed of the Theropod, on the T. rex's rig (`dinoThero`, `fx` `thero`),
long and low on shorter legs, with an Allosaurus's strong clawed arms:

- **The sail** (`dinoSail`, `mast` its height): a tall round fan from shoulders to hips, ribbed by its
  spines, a dark edge on top. The second colour, called Sail in the maker (`KM_SECOND_OF`), so it can be
  picked on a Solid coat. Not drawn on its back.
- **The tail** is finned for swimming, the same skin as the sail.
- **The head** (`DINO_SKULL.spino`): a crocodile's long low snout, pinched behind a rounded end, the
  nostrils set back, a low ridge over the eye in the coat. A crest in the second colour was a rooster's comb.
- Teeth only with the mouth open, as the rest. Forest and Orange to start.

Checked headless in WebKit: 883 drawings (every pose, pattern, wear, eye and body), none threw, none
cut off, and 235 other breeds the same pixel for pixel.

## Three more pterosaurs (2026-12-28)

Zoe: "add tupandactylus and hazegzopteryx and tropeognathus", then "swap hzegs for
quetzacoatlas and design it correctly" (no Hatzegopteryx ever shipped). Breeds of the Pterosaur, on the
Pteranodon's rig (`fx` `ptero`: skin wings, on its hands, flies to catch up), each a build and a skull:

- **Tupandactylus**: a short head and a down-turned bill under a sail taller than its body,
  a spike out behind. The sail is banded in shades of the second colour. Blue and Red to start.
- **Quetzalcoatlus**: the giant, tall as a giraffe: a small body on long limbs, a long stiff
  neck, a slender toothless bill, a small crest swept back over the eye. `stilts` keeps it on all
  fours facing you too (the others stand up and half open their wings), and puts its neck out
  ahead of it in the air; `span` is its bigger wings. Cream and Blue (a red crest was a rooster's comb).
  Polished the same day (Zoe: "polish the quetzal"): a patch of bare skin round the eye in a dusty mix of
  the two colours (`mask`), so its glint shows on a pale coat; a longer crest, pale at its foot and dark at its
  tip (`rays`); wing skin nearer the second colour (`web`); wider wings in the air (`sweep`). Standing, its hands go down
  well ahead of its feet and the long finger folds up behind the elbow, clear of the legs. The folded skin is
  triangles (`M.stand`): a `sheet` is flat, and corners out of plane slid it off the bones.
- **Tropeognathus**: long jaws with small teeth always showing (`peek`), a round keel on the
  end of each; the lower one swings with the jaw. Forest and Yellow. Taller keels read as a clown's nose.

A skull's `fins` are its crests, thin plates off the skull or the jaw (`low`), one with an `eye`
banded round it out to `rim`. The second colour is called Crest in the maker (Crests for the
Tropeognathus), and can be picked on a Solid coat, the Pteranodon's too now (`KM_SECOND_OF`).

Checked headless in WebKit: each in 35 poses in every pattern, with each wear and eye (567
drawings, none threw, none cut off), and every other Kin the same pixel for pixel.

**A pterosaur's open mouth** (2026-12-28, Zoe: "fix pteranodon open mouths"): the red lining stops at the back of
the bill, its edge curving in, with a short tongue on the lower half, and the two halves open on air. Stretched to
the tips it was a red slab with a square front. All four share it (`dinoHead`, `wings: 'skin'`), and a lower
bill hangs a little deeper when open.

## The dinosaurs, sculpted (2026-12-28)

Zoe: "redesign the dinosaurs to look more detailed like this posts animations", a dinosaur
survival game's walk cycles in fine pixel art. All fourteen, drawn anew. The groups, the breeds,
the patterns and every kept Kin's choices are as they were. The Ammonite is not part of it.

**Each is a solid now**, not flat shapes laid far to near. A rig adds parts to `dinoSolid`: `egg`
(an ellipsoid), `tube` (a tapering limb, neck or tail), `loft` (a skull off its `DINO_SKULL`
profile), `sheet` (a plate, a frill, a wing's skin). Parts of one group melt together.
`dinoTrace` looks along every pixel for the surface: its depth, its slope, whose part it is.
`dinoPaint` lights it:

- **Five shades** a colour (`dinoRamp`), the light ones leaning warm (`dinoSun`, a small turn; more goes olive).
- **A dark line inside the body** where a limb crosses it (a jump in depth), never on a curve.
- **Markings go round the body**, laid by distance along the spine. Under is paler, by slope.
- **The far legs are in shade.** A thin strip of checker only where two shades meet.

- **Sizes** are `u` in `DINO_SHAPE`, pixels a unit, 1.8 to 2.5; `kinGrow` reads it. A T. rex is about
  90 by 50 pixels, the Mini's own pixel size, so more pixels is a bigger animal beside you. They follow
  further off (`stepKinF`) and the maker's stage steps down to fit (`kmBigK`).
- **The walk is eight frames** (`DINO_WALK`), a stride with a planted foot; on four legs the back
  foot leads the front one on the same side. The wings beat in six (`DINO_FLY`). Standing, it breathes (`+br`).
- **Rigs**: `dinoThero` (and both flyers, `dinoWing`), `dinoFour`, with `dinoFrill`, `dinoPlates`,
  `dinoSpines`, `dinoArmour`. The face goes on last (`dinoFace`): the lip line, teeth
  only with the mouth open, nostrils, a shaded socket, then `kinEye`. Never on what stands in front of it.
- What it wears is the bigger of its two pictures (`kinWearAt`'s `s`).
- **The solid is the slow part and knows no colour**, so the last 90 poses are kept (`DINO_KEPT`): a row of
  coats traces once. A new pose was 8 to 18 ms on a Mac; it has not been timed on a phone.
- **A new dinosaur** is a row in `DINO_SHAPE`, a profile in `DINO_SKULL` and its breed.

This replaces HOW they are drawn in every dinosaur section below (`dinoRexSkull`, `dinoRexCoat`,
`dinoMouth`, `dinoGiant`, `dinoUnder`, `KIN_GROW_OWN`, `prism` and `flat` are gone). What each
animal has, and why, still stands there.

Checked headless in WebKit: every dinosaur in 21 poses in every pattern, with each wear, body and
eye (2,018 drawings, none threw, none cut off), and every other Kin the same pixel for pixel.

## The Triceratops's frill (2026-12-28)

Zoe: "fix the" frill "of triceritops". Sculpted, it was a narrow fin side on, its bone knobs
heaped at the back and the neck coming through it, and half a frill facing you.

- **A round shield swept back off the brow**, two halves either side of a ridge. `DINO_FRILL` is its
  outline laid flat (along the ridge, out from it) and `lay` in `dinoFrill` folds it into place, so a
  half is truly flat. Change the shape there, never point by point in the round.
- **`up` and `fold`** are how steep the ridge is and how far the halves fall from it: side on `up` is 0.75, standing
  up off the neck and still swept back (it was 0.44, lying along the neck, Zoe: "triceratops side view frill is angled
  too low"); up and open facing you. Belly up keeps the 0.44. Turn `up` and the hat (`crown`) and the bow and flower
  (`bow`, in `dinoHead`) have to follow, they sit on its edge. `out` holds it off the neck (more lying down), and the neck under it is slimmer.
- **Seven bone points a side**, evenly spaced by the rim's own length. The panel (the second colour) keeps
  the rim's shape (`dinoFrillAt`).
- Side on the far half isn't drawn: it only doubled the edge. The eye stays clear of the frill.

## The eyes, each animal's own (2026-12-28)

Zoe: "redesign all the kin eyes for better results given the kin types". Nearly every Kin
wore the same two-pixel dash: lost on a bear's big head, a gold slash on a raccoon's mask,
and no different on an owl, a goat or a cat. Still one function, `kinEye`, now drawing off tables:

- **`KIN_EYE_ART`**, a kind's pixels as rows of letters (P dark, I iris, W glint, L low
  glint, R ring), small (`s`) and big (`b`, a grown animal's head, `kinEyeBig`):

| Kind | Who |
|---|---|
| button (a round dark bead) | dogs, bears, bunnies, rodents, raccoon, otter, most birds, dolphin, sharks; anything not listed |
| small (one wide) | pig, pangolin, capybara, tortoise, axolotl, jellyfish, sperm whale, butterflies, moths, and the Xeno |
| doe (its outer corner filled, a lash) | deer, cow, horse, alpaca, elephant |
| round (a dark pupil over its iris) | big cats, hen, goose, African grey, macaws |
| slit | cats, foxes, geckos, dragons |
| bar | sheep, goats |
| bulge | frogs, toads, octopus |
| disc | owls, shoebill, ring-tailed lemur |
| fish (a pale ring), turret (a ring in the coat's shade) | goldfish, puffer, seahorse, crab; chameleon |
| bug (tall, solid) | bee, dragonfly, firefly, spider |

- **`KIN_EYE_OF`** gives each animal its kind and iris, a breed its own over that (a Husky's
  and a Siamese's blue, a Void's gold). **A new species or breed gets its line there.**
- **The big heads' eye is four by four, round**, its glint inside the dark.
- **Never a white glint in the corner of a small eye on a light coat**: the white joins the coat, the
  corner is gone, and the two eyes read as an angry brow. On a dark coat (under 0.36) it reads, and is there.
- **An eye two or four wide grows outward** (`dir`), so a face is even; it used to lean right on both.
- **Dot is shown as Natural** in the maker and is still kept as `Dot`, so a kept Kin on it
  wears its animal's own eye. The plain dash is gone. The Natural swatch is the animal's iris.
- Sparkle has two glints, Big is larger, both in the animal's iris; Happy, Sleepy and shut eyes
  are four wide on a big head (five ran into the nose); Lashes are two flicks off the outer side (a longer one read as a brow).
- Dinosaurs start with Big as before (`d`, their own size); `KIN_EYE_DINO` is their Natural.
- A swimmer or octopus in black gets the honey eye too; it was a cream of its own.
- An eye never draws off the Kin's edge.
- **A dinosaur facing you shows one eye**, the near one, as side on (the same day, Zoe: "get rid of
  the second eye on the front view of dinosaurs"). A Wink facing you is that eye. Never bring the far one back.

Supersedes the shapes in the two 2026-12-21 eye sections below; near-black coats still
light from inside as written there. Checked headless in WebKit: every form in each
style, two irises, One eye, 14 poses, none threw, and sheets of every breed.

## The dinosaurs' open mouths, redrawn (2026-12-28)

*How it is drawn was replaced 2026-12-28 (The dinosaurs, sculpted).*

Zoe: "the open mouths of all dinosaurs look bad. rdesign". All fourteen on the `dinoRexSkull`
model (not the Ammonite). They were a flat-fronted dark wedge with teeth strewn over the lip and
chin, slivers of coat along the jaw, and no tongue.

- **The jaw** opens drawn in a little, so the snout stands out over it (`jp`), one colour with
  its chin. Facing you the whole mouth shows; a theropod's was hidden behind its own jaw.
- **`dinoMouth`** finishes it on the pixels left dark between the jaws, so nothing can land on a
  lip: a pink tongue along the floor (`KIN_TONGUE`), and for the ones with teeth, single even
  ones under the upper lip, none below. Never place teeth by model points again.
- **A chomp opens less than an open mouth**, a yawn most, so eating reads as chewing.
- On its back a dinosaur's mouth stays shut; open, it was a jumble.
- Every shut-mouth drawing is the same pixel for pixel (checked in WebKit, all patterns).

## Three more sauropods (2026-12-28)

Zoe: "Now add diplodocus and amargasaurus and patagotitan". Breeds of the Sauropod, on the
Brachiosaurus's rig (`dinoFour`, `fx` `sauro`), each with its own build in `DINO_SHAPE`:

- **Diplodocus**: long and low, its hips over its shoulders, a tail that thins to a lash
  (`whip`), a long flat head (`DINO_SKULL.diplo`) and little spines from neck to tail (`keel`).
- **Amargasaurus**: the small one, two rows of tall spines swept back up its neck with skin
  between their lower halves (`spines`), low ones down its back. Side on only the near row is
  drawn; two rows one behind the other were a tangle. The spines are tubes, as a blade's
  tip is under a pixel and vanished.
- **Patagotitan**: the giant, a great barrel on thick pillar legs, a broad head (`titan`).

`dinoSpines` draws both kinds in the second colour, which the maker calls Spines
(`KM_SECOND_OF`). An animal named there shows that colour on a Solid coat too, so a
Triceratops's Frill and a Stegosaurus's Plates can be picked on one now.

## The dinosaurs in five groups (2026-12-28)

Zoe: "lets reorganize dinosaur kin. do therapods sauropods ornithcians, pterasaurs and
marine ... so then the subcats can go in the other fllter pill". The Dinosaurs family's
eleven species are five now, each animal a breed of its group, as the big cats are:

- **Theropod**: T. rex, Allosaurus, Spinosaurus, Therizinosaurus, Utahraptor, Velociraptor, Yutyrannus, Archaeopteryx
- **Sauropod**: Brachiosaurus, Diplodocus, Amargasaurus, Patagotitan
- **Ornithischian**: Triceratops, Stegosaurus, Ankylosaurus, Maiasaura, Parasaurolophus, Pachycephalosaurus
- **Pterosaur**: Pteranodon, Tupandactylus, Quetzalcoatlus, Tropeognathus
- **Marine**: Ammonite, Mosasaurus, Plesiosaurus, Anomalocaris, Trilobite

A new animal is a form in its group. A form's `plan` and `flav` are its own where the
group's differ (the Archaeopteryx flies to catch up, the Maiasaura wears what a biped does).
`kinds` on a species keeps the Breed step open on a group of one, since that is where the
animal is named. The Maiasaura's Belly is the group's Two tone, the same paint.
The second colour's name goes by the animal (`KM_SECOND_OF`: Frill, Plates).

A kept Kin comes back as its animal in its group, everything else as it was (`KIN_MERGED`,
which also took over the dinosaurs `KIN_RENAMED` held). A phone on an older build doesn't
know the groups and leaves out a dinosaur saved since. 71 species now, the same animals.

Checked headless in WebKit: every old dinosaur in every pattern in nine poses, 414 drawings,
the same pixel for pixel after the move.

## The Pteranodon, the Archaeopteryx and the Ammonite, redrawn (2026-12-28)

Zoe: "Now the archaepteryx and the pteranodon and the ammonite". The last of the
Dinosaurs family. The first two left the birds' rig for the theropods' model
(`dinoThero`, `fx` `ptero` and `archaeo`), their species `plan` still `bird`, so they fly to
catch up and their patterns and wear are the same.

- **One wing for both** (`dinoWing`, a form's `wings`): shoulder, elbow, wrist, tip and
  trailing edge, posed folded, half open facing you, up when happy, flung out on its back,
  and beating (`fly0`, `fly1`, only for a form with `wings`; `soar` is the hip's height
  then). `skin` is a membrane in scallops with the long finger along its front; `quill` is
  three rows of feathers ending in points, laid by the camera's `flats` in the order given
  (each its own depth and the near wing hid its own paler rows).
- **The Pteranodon**: a long toothless `bill`, a crest swept back in the second colour
  (`sail`), wings tipped in it. Side on it walks on its hands, wings folded up behind. It is
  drawn at 1.5 now, it was 1. Its bow sits behind the eye, clear of the crest.
- **The Archaeopteryx**: a bird's round head and a short gold bill with a tooth in it
  (`peek`), a feathered cap (`tuft`), wings and a long barred tail in the second colour
  (`dinoQuill`), clawed hands. Drawn at 1.25. Without the bill and the cap it read as a crocodile.
- **The Ammonite** (`kinAmmonite`, `rad` 15, it was 12): each pixel is asked where it is on
  the spiral, so the seam and the ribs are a rule. The whorl comes round underneath so its
  mouth faces forward; the other way the head hung off it. The animal is the second colour;
  the ribs rock as it drifts. A hat or a bow sits on top of the shell. A new one is
  Sand and Pink (was Sand and Brown), and its line is "Rocks gently in its spiral shell."
- Stripes show on the first two now; the birds' rig never drew them.
- New ones start with Big eyes; a kept one keeps its own eyes and colours.
- The birds' rig lost what only these two used (membrane wing, `ptero` crest, `long`,
  `teeth` and `snout` beaks).

## The Stegosaurus and the Ankylosaurus, redrawn (2026-12-27)

Zoe: "now do the stegosaurus and ankylosaurus". On the four-legged rig below (`dinoFour`),
so every dinosaur on legs has been redrawn and the old rig (`dinoGiant`) is gone.

- **The Stegosaurus**: a back humped high over the hips (`arch`), nine kite plates in the
  second colour (`dinoPlates`) set along the real line of its back from nape to tail, each
  square to it, the near row whole and the far row darker in the gaps. Four spikes at the tail
  (`dinoSpikes`), a small low head with a narrow beak. Its spots and stripes are a darker
  shade of its own coat, as the plates have the second colour.
- **The Ankylosaurus**: a domed shell in the second colour (`dinoArmour`, `dinoShell`), bone
  studs down the spine, a row of paler scutes, a rim of spikes over the legs, a two-lobed
  club, and a broad head in a helmet of the same (`cap`) with a horn at each corner. More
  studs than that only read as speckle. On a shell as pale as bone the spikes go brown.
- The shell's colours are in `keepC` (`keep`): the contact shadow round every small part
  greyed the whole shell.
- New ones start with Big eyes; a kept one keeps its own.

## The four-legged ones, redrawn, and no Parasaurolophus (2026-12-27)

Zoe: "now maiasaur, trike and brachi, and remove parasaurolophus", and "since their four
legged that may need a sligtly different approach". So not the T. rex's build: a rig of
their own, `dinoFour` (`fx` `cera`, `hadro`, `sauro`).

- **The body** is a barrel with a rump and a chest (`rump`, `chest`), the pale underside
  modelled chin to tail, and four legs you can count: the far two stand off the near ones
  (`stance`), a foreleg its own thickness (`lf`), each leg bending (`bend`).
- **The skulls** are profiles in `DINO_SKULL` on `dinoRexSkull`, with no teeth and a horn
  `beak` where there is one.
- **The Triceratops**: its frill is the one under "The Triceratops's frill" above. Its hat and
  bow sit on the frill, a scarf goes under it.
- **The Maiasaura** walks on all fours now: a long gentle face, a broad pale bill, a small
  solid crest. Its species `plan` is still `biped`, so its patterns and wear are the same.
- **The Brachiosaurus**: a curved neck, tall forelegs and a sloping back, a dome over the
  eyes with its nose on it, round dapples (`dinoRexCoat`'s `round`).
- New ones start with Big eyes; a kept one keeps its own.
- **The Parasaurolophus is gone** (it came back 2026-12-28, at the top). A kept one comes back a Maiasaura, the other duckbill,
  its name, coat and eyes kept (`KIN_RENAMED`). 77 species now.

## The other theropods, redrawn (2026-12-27)

*How it is drawn was replaced 2026-12-28 (The dinosaurs, sculpted).*

Zoe, of the T. rex below: "now give the other therapods the same treatment". The
Utahraptor, the Velociraptor and the Allosaurus, on the T. rex's build and each its own animal.

- **One skull builder, a profile each** (`DINO_SKULL`: `rex`, `allo`, `raptor`, drawn by
  `dinoRexSkull`). The Allosaurus's is longer and lower with a horn before each eye; a
  raptor's has a round braincase and a slender, scooped snout.
- **The raptors are feathered** (`plume`): a crest swept back, a folded wing a shade darker
  than the coat with its ends in the second colour, a barred frond at the tail's end. The
  sickle claw is pale and held up. The feathers are `KR.ear`, so the coat never tints them.
- **The Allosaurus's arms** (`arm: 'claws'`) are strong, three fingers each, clawed.
- **The Velociraptor is modelled at 1.25** (`KIN_GROW_OWN`), it was 1: too few pixels for a
  face. Still clearly the smaller raptor (the Utahraptor is 1.5).
- Under stripes and spots their undersides are a paler shade of the coat (`dinoUnder`).
- No brow over a happy eye, the T. rex's too: together they drew an X.
- New ones start with Big eyes; a kept one keeps its own.
- The Archaeopteryx was on the birds' rig then (redrawn the day after, above).

## The T. rex, redrawn (2026-12-27)

*How it is drawn was replaced 2026-12-28 (The dinosaurs, sculpted).*

Zoe: "redesign the trex kin. id like for its features to be clearer and for it to be
obviously a trex", then of a first take (a better head on the old body) "thats better but
needs an overhaul still", and "other dinos are poorly dsiged too so best not to use them as
refderences". It was a small wedge of a head on a lizard's body, its arms lost in its belly.

- **A skull of its own** (`dinoRexSkull`, `skull: 'rex'` in `DINO_SHAPE`): big, but in
  proportion (`sk` 10, it was 12 for an hour; Zoe: "make the head a bit more proportional
  to the bodt"), deep at the cheeks, a dip after the brow, a blunt snout, a curved lip, a heavy jaw
  with a pale chin. Lips still cover its teeth till it opens wide (her rule of 2026-12-20).
- **The body**: a deep chest, heavy drumsticks, big three-toed feet, one foot ahead when it
  stands (`stance`), a thick level tail. Two-fingered arms held clear of the chest; side on
  only the near one is drawn. Claws are pale (`KIN_HORN`), so they read on the dark edge.
- **Its pale underside is modelled**, chin to tail, not tinted by column (that ran an arch of
  belly over its hip). `dinoRexCoat` lights it and lays dark bars down its back.
- **Facing you** the body turns further and the head less (`turn`, `look`), so its snout
  shows and both eyes do. A new one starts with Big eyes; a kept one keeps its own.
- A collar or scarf goes under its jaw.
- The other theropods followed the same day (above). The rest want the same treatment.

## The gynandromorph (2026-12-27)

Zoe: "add a gynandromorphic butterfly type for kin". The Butterfly's fourth breed, half
male and half female, split down the middle: a form flag, `half`, in `kinFlutter`.

- Its coat is the left wings, its second colour the right (Blue and Orange to start), and
  the maker's colour rows say Left wings and Right wings (`kmSwatchLabel`).
- With both colours spent on wings, its markings are dark on either side, cream on a
  wing that is itself dark (`mark`). All four patterns work.
- The right wings are a touch bigger, as a female's are.
- Its name breaks on its tile at a soft hyphen (`kmFormName`), too long for a cell.
- **It is never mirrored** (`kinSpr` drops the flip), or its halves would trade places
  each time it turned round.

## No Mosasaurus, no Plesiosaurus (2026-12-27)

*Both came back 2026-12-28, redrawn (top of this page).*

Zoe: "remove mososaurus and plesiosaurus". Both are gone from `KIN_SPECIES`, the
Dinosaurs family and the `float` rig (`'mosa'`, `'plesio'`). A kept one comes back as an
Ammonite, the last of the old seas, its name and coat kept (`KIN_RENAMED`). 78 species
now. Triassic Park's own Mosasaurus is another game's and stays.

## A Kin's card is Say hi's head (2026-12-25)

Zoe: "make the kin's card on tap look like the headers for mini chats. remove the edit
button and turn treat and play into icons and instead of what profile info would be on
the chat headers", "let people feed and play with other people's kins", "how about
'user's kin' the way we have usernames in the chat header", and "add the words play and
treat next to the icons".

- The glass card over the pad is laid out as `.nb-head` is: the Kin's picture (`kinStrip`,
  four frames in one PNG, `KIN_CARD_FRAMES`, whose order `kc-idle` and `kc-glad` read, kept
  equal by hand; two to four times its size, whole pixels; a tap pets it), its name,
  "@sam's Kin" or "Your Kin" (`kinWhose`), and Treat (a bone) and Play (a ball), icon and word. No breed,
  line or status (the maker has them). Edit is gone: My Kin in the bar opens the maker.
- **Anyone may treat and play with anyone's Kin.** The card stays up while you do; the
  neighbour waits with theirs (`kinHold`); a treat flies from YOUR hand, in Mini Heights too since 2027-01-01, where you go
  in to give it (`kinDo`, mini-city.md's Going in). The action
  button says Treat. It is only on your screen, nothing is sent.
- **No stats.** Counted pats, treats and plays, with a table of their own, were built and
  taken out the same evening, never shipped (Zoe: "no sql or stats").
- **Charm, on your own only** (2026-12-27, Zoe: "add the charm button to the kin's card"):
  in Tria the three share a row under the picture (`.card--mine`), a third of the card each.

## The spiders (2026-12-24)

Zoe: "add spiders (jumping!) to kin", then "make it cuter pls!" and "just spider but
have species like tarantula". **Spider** is the 80th species, in Bugs after the
Firefly, on a rig of its own (`plan: 'spider'`, `KS`, `kinSpiderFront`,
`kinSpiderSide`; it lives as a quad). It was "Jumping spider" for its first few
minutes; one kept then comes back as its kind (`KIN_MERGED`).

- **Nine kinds**: the jumpers (`KJ`) Bold, Regal, Zebra and Peacock (`f.fan`, a
  striped fan up behind it when it's happy), then Tarantula (red-kneed) and
  Pinktoe (`f.fuzz`, a fluffy bottom, `kinSpiderFuzz`), Black widow, Garden
  and Wolf. `f.ab` is the size of its bottom.
- **Redrawn to match the other bugs** (2026-12-27, Zoe: "redesign spider to match the
  other bug kin"). It had been about twice a bee's size, with great glossy eyes no other
  bug has. Now it is a bug among the bugs: a bee's head, the face they all wear
  (`kinEye`, Dot to start, a blush, a one-pixel mouth), a round bottom behind it in
  its pattern, and one-pixel legs. Gone: its own eyes (`kinSpiderEye`), the shine and the
  coloured fangs, which muddled so small a face. A kept one with Big eyes keeps them,
  drawn as every Kin's Big are.
- **Facing you it has all eight legs**: three a side, the back ones' feet higher up the
  ground to keep daylight between them, the front pair under its chin. Happy, the back pair go up.
- **Side on** the near four are full arches and the far outer pair show between them, a
  shade down; the far inner pair are hidden behind the near ones.
- **Its Black is a near-black** (#2e2a33), so its eyes are lit honey as a Monarch's are.
- **Only the jumpers leap** (a form's own `hop: 'leap'`, `kinHop`, `kinHopUp`):
  following you one gathers itself, then springs 7 high all stretched out. Stopped
  in the air it comes down to land (`F.leap`); for a short step to your side it
  scuttles. The rest walk. No leaps under Reduce Motion.
- **On its own**: a form may have its own `flav`. `semaphore` is its front legs
  waving (its back pair, facing you); a jumper's `pounce` is a crouch, a wiggle and a leap on the spot.
- **Patterns**: Spots, Stripes, Two tone, Knees, Socks, Hourglass, Solid. Wear is
  None, Bow, Flower. Its second colour is "Markings".

Checked headless in WebKit (2026-12-27): every kind in every pattern, eye, cheek and
wear in 21 poses (296,352 sprites, none threw or was cut off), and every other species unchanged.

## No more water orb (2026-12-23)

Zoe: "lets get rid of the water orb for aquatic kin. they can just float cutely".
Every water Kin, small and big, is now the animal alone, floating at its Mini's
side with a slightly bigger bob. Gone: the ball, its sand, weed and glint, the
bubbles rising, the tints (`KIN_ORB`) and the swimmer's own inner outline; it
wears the edge every Kin does (`KIN_EDGE`).

- **Extras is Wear**, not Orb: None, Bow, Flower, as a flutterer's. It
  sits on top of the head just behind the eye, found off what's drawn. A Kin saved
  with a tint comes back as None (`cleanKin`).
- **Names**: a form's `orb` is `rad`, half the box it's drawn in; `kinOrbR` is
  `kinSwimR`, `KIN_ORB_R` is `KIN_SWIM_R`. `KIN_SWIM_TOP` is headroom for a hat.
- Its size, height off the ground and distance are as they were.

Checked headless in WebKit: every swimmer in every pattern, eye, cheek and wear
in nine poses, 79,632 sprites, none threw or was cut off; six of them out in the
city, none hidden by its Mini; the maker's Wear tab at 390.

## A small soft body under a big head (2026-12-23)

Zoe: "I feel like mammal kin bodies are disproportionate to their heads and look
a bit awkward. make cute!". Facing you the body was a column as tall and as wide
as the head; side on it was a long box that ran to a point at the rump.

**`kinChibi`** is the proportions, in one place, for every four-legged Kin (24
species): a form's `bw`, `bh` and `leg` still say how one animal differs from
the next, and this pulls them in (the long and the tall the most, small ones
hardly at all), so a dachshund is still the long one. `f.fy` is half the body's
height facing you. Both views draw from what it returns, so a coat, a wear or a
part measured off `bw`, `bh` or `leg` follows. **To change how chibi they are,
turn the numbers there, not a form's.** The head's size and face are untouched.
Side on there's a round rump (`rr`, `rpx`, `rpy`), on the ground when it sits,
and the tail hangs off it. `kinGround` clips what fell under the ground (a mane
lying down, a sitting tail, a scarf on a sniff). The primates (biped) and the
bat are other rigs and were left as they were.

Checked headless in WebKit: every Kin's every form and pattern in 17 poses with
six sets of options, 74,460 sprites, none threw, only the 24 quads differ.

## The ears, redrawn, and cut to each animal (2026-12-23)

Zoe: "redesign all the kin ear options and make sure they properly apply to each
animal". One drawing for every ear on every four-legged Kin (`kinEar`), one ear
at a time, side on and facing you; a breed's own ear uses it too. What was
wrong: an elephant kept its big ears under a picked pair, one flop tore a hole
in a lion's mane, wool hid Pointy, Round and Tiny, Floppy and Lop looked alike
and covered small faces, the far ear side on took the legs' colour, and the
dinosaurs offered eight pictures that did nothing.

- **The eight names are the same** (a kept Kin keeps its pick). Pointy a tall
  triangle; Floppy hinges at the crown and hangs to the cheek; Lop hangs past the
  chin, wider at the foot; Round a bear's; Long a hare's; Tiny a nub. The ones
  that stand have a lining (`KIN_EAR_IN` by the animal, pink for the rest).
- **`kinEarsOf` says what each ear is on each animal**: a picked one is sized to
  the head and REPLACES the animal's own. One flop stands one as the breed has it
  (pointy where the breed's hang, long on a Lop bunny) and hangs the other
  (a bunny's a lop).
- An ear that hangs never covers an eye; one that stands comes up clear of wool,
  a topknot or spines (`up`).
- **`G.ears` / `G.earAt`** knows which pixels are ear, so a mask, points or a
  panda's black colours both ears and nothing else (`kinEarCoat`), and a cow's
  patch takes the whole ear. Don't tint ears by region: facing you they share the
  tail's, side on the far one shares the legs'.
- **A form with no ears has no Ears chip** (`kinHasEars`: the dinosaurs).
  Primates draw their own on `biped` and have no choice of ears.

Checked headless in WebKit against the drawing before: every form in 17 poses
with every ear and pattern, 88,434 sprites, none threw, none newly cut off at the
canvas's edge, and nothing without ears to choose changed.

## The cows, cuter (2026-12-23)

Zoe: "can you make cows cuter". The Holstein's patches fell on its eyes, the
smile sat on the nostrils (it read as a pig), the ears were thin. Now, all three
breeds: a bigger, rounder head on shorter legs; a broad soft muzzle with a pale
ring, the nostrils wide apart over a curved smile (`kinCowFace`, a part's
'head' stage); soft drooping leaf ears (a form's `ew`, half an ear's height); a
tuft between the horns. **A cow's patches are placed, not noise**
(`kinCowPatches`): one over an ear and brow, never on an eye, big ones on the
body. The Highland has slim upswept horns and a fringe of long locks. Checked
headless in WebKit: every Kin's every form and pattern in 17 poses with six sets
of options, 74,460 sprites, none threw, only the Cow differs.

## The elephant's trunk (2026-12-23)

Zoe: "redesign elephant kin pls, not a whole lot just the trunk isnt showing".
Facing you it was the head's own colour and region with the mouth drawn on top;
side on it was a stub. Now `kinTrunk` draws it tapering to a curled tip, folds
across it. Facing you it is a region over the head (`KR.ear`), a touch lighter,
drawn after the mouth and the collar so it hangs in front of both, the tusks
(`kinTusks`) beside it. It lifts to one side (`kinTrunkUp`) when happy, on its
back, with its mouth open, or with any Mouth but Smile picked, and the mouth
shows under it (`kinTrunkMouth`). A wag sways the tip. Head, ears and body are
as they were. Checked headless in WebKit: every quad in 12 poses with nine moods
and six sets of options, 65,448 sprites, none threw, only the Elephant differs.

## Whales and sharks, the big swimmers (2026-12-22)

Zoe, 2026-12-22: "add whales to kin and whale shark/shark. bigger fish can get
bigger bubbles. redesign accordingly kinda like weve done with mammals".

**A form's `rad` is half the box it's drawn in** (`kinSwimR`; `KIN_SWIM_R` 12 is
everyone else's). They were in bigger orbs until 2026-12-23. A bigger one has a
wider shadow (measured, `kinFoot`) and floats lower (`kinFloatZ`, so a whale
never sails over its Mini's head). `F.g` over 1 also gives it a grown Kin's
distance and see-through. The treat and crumbs aim at its middle (`F.rad`).

**Drawn at their size** (`kinBigSwim`, as `kinFine` draws a grown quad): the body
is laid column by column off a profile (`KIN_SWIM`, knots `[t, back, belly]` in
body lengths, tail stock to snout, drawn `KIN_SWIM_DEEP` 1.2 deeper for the
chibi), the spine bending with the beat. Each pixel's colour is a rule (`col(t,
s)`, s from the back to the belly), so countershading, an orca's patches and a
whale shark's spots are rules. Far pectorals are a region under the body, near
ones over it, so the light draws the line. A whale's flukes tilt with the beat,
spread as if seen a little from above; a shark's tall tail (upper lobe the longer)
foreshortens as it sweeps. The face is one pixel (`kinEye`, the honey eye on a
near-black coat by `kinEyeOn`); each draws its own mouth, teeth only open.

| Kin | `rad` | What reads |
|---|---|---|
| Dolphin: Bottlenose, Spotted (new), River | 16 | beak and melon, falcate dorsal, a darker cape, a smile; the river one pink, long beaked, a ridge for a dorsal |
| Orca | 19 | white belly, chin, flank lobe and eyepatch, grey saddle, tall dorsal, round paddles |
| Whale: Humpback | 21 | long white knobbed flippers, pleated throat, knobs on the head, a small hump |
| Whale: Blue | 22 | long and slim, mottled (Spots), pleats, a tiny dorsal far back |
| Whale: Sperm | 20 | the box head, the narrow pale jaw (teeth when it opens), wrinkles, knuckles |
| Whale: Beluga | 16 | white, the round melon, the neck crease, a ridge, a big smile |
| Whale: Narwhal | 17 | dark spotted back (Spots), pale belly, the spiralled tusk |
| Shark: Great white | 18 | the jagged white belly line, gills, tall dorsal, sickle pectorals |
| Shark: Hammerhead | 18 | the hammer end on, an eye at each end, the tallest dorsal |
| Shark: Blacktip | 16 | Fin tips (`tips`, new pattern) black on its dorsal, pectoral and tail |
| Shark: Whale shark | 21 | broad flat head, wide mouth at the front, white spots in rows (Spots), pale ridges |

Statuses (from memory, check against the IUCN Red List): blue whale and whale
shark endangered, sperm whale, great white and blacktip reef vulnerable, great
hammerhead critically endangered. Both new species are in Aquatic after the
Crab (`KIN_FAMILY_LIST`), their second colour "Belly" (`KM_SECOND`). 79 species
now.

**Not redrawn**: the Sea turtle is still at the small size. It'd take a `KIN_SWIM`
profile and a `rad`.

Checked headless in WebKit: every form of every swimmer in every pattern, ten
poses and five face and orb options (3,950 sprites, none threw), the Kin maker's
Aquatic grid and stage at 390, and a humpback out in the city.

## Three more amphibians (2026-12-22)

Zoe, 2026-12-22: "add 3 more amphibians to kin". **Toad** (Western, American,
Fire-bellied) is the frog's body (`kind: 'frog'`, so it hops), squatter, gold
eyed (`kinGoldEyed`), with its own coat, **`warts`** (`KIN_PATTERN_NAME`: Warts),
bumps in the second colour over body, head and near legs, side and front.
**Salamander** (Tiger, Fire, Red) and **Newt** (Eastern, Rough-skinned, Great
crested, the last with the crested gecko's `crest`) are the lizard's body,
smaller and slimmer. All three are in Amphibians (`KIN_FAMILY_LIST`), after the
Frog. 77 species now.

## The Species tab wears its family; the families are its chips (2026-12-22)

**The chips are words** (later the same day, Zoe: "replace the types icons with
words"): each family is a plain `.part` chip by its name (Mammals, Birds...),
as the Mini's Skin and Build are, and Find is a chip that says Find. The glyphs
are only the Species tab's now; `.km-fp` and `KM_FIND_ICO` are gone. What
follows is how it stood before that.

Zoe, 2026-12-22: "the kin editor needs to be more consistent with the mini
editor. lets make the species type its own icon in the main customizer bar".

The Species tab in the foot no longer wears the field guide: its glyph is the
family your Kin is in (`KIN_FAMILY_GLYPH`), a paw on a dog, a fish on a
goldfish, and its name says it ("Species, Aquatic"). `kmPaint` swaps it when the
family changes (`data-fam` on the tab); `KM_TAB_ICO.kind`, the field guide, is
only the fallback for a family with no glyph.

The families left the pane for the dock: on Species they ARE the part chips
(`#kmParts`), the strip where the Mini's Skin, Build, Height sit, so both makers
read tab, chips, grid. Each is still a 44px round `.part.km-fp`, now a tab
(`aria-selected`, as every part chip), Find an animal the strip's first chip, a
magnifying glass (`.part.ic`; 2026-12-23, Zoe: "make the kin species search an
icon and put it first", it was the word Find, last), and washed while you're finding; a family chip leaves Find. The pane holds only the
animals, the family's name over them. `.km-fam-pills` is gone. The `#kmParts`
click handler owns `fam` and `find`; the pane's handler keeps `unfind` (the
field's ×).

Checked headless in WebKit at 390: a new Kin, Aquatic from the chips (a
Goldfish, the tab a fish), Find with "corgi", Mammals out of Find (a Dog, Find
closed), then Body (its own chips, unchanged).

## The Family is a row of icon pills (2026-12-22)

Zoe, 2026-12-22: "instead of a dropdown switcher for kin species use a row of
all the icons like the existing pills". The Species tab's Family is one row
(`.km-fam-pills`): every family a part chip (`.part.km-fp`) wearing only its
glyph, a 44px circle (Zoe: "make em circles", "they need to meet hig ie 44px"),
the live one washed with `--pill-band` as a chosen chip is (`aria-checked`, a
radiogroup, each named for its family). Nine 44s don't fit a phone and two rows
of them read as a grid ("looks like ass"), so the row slides as the part chips'
strip does, its far edge faded, and `kmPaint` centres the live one in it. Find
an animal is the row's last pill. The family's name heads the grid under it, the
animal you're on beside it ("Birds Chicken"). A tap takes the family's first
animal (`kmSet('family', …)`); the family you're in does nothing.

Before (2026-12-20 to 2026-12-22): a full-width pill (`.km-fam`) with the
family's glyph and a chevron that raised a sheet of the families, each with a
line of who's in it (`kmFams`, `kinFamilyLine`). Before that, pills of names.
The glyphs are `KIN_FAMILY_GLYPH`, Tria's line icons: a paw, a round songbird, a
tortoise, a frog, a fish, a T. rex (both redrawn 2026-12-27, Zoe: "redesign
birds and dinosaurs icon"; they were a thinner bird and a sauropod), a butterfly, a sparkle for Mythical. A new
family needs its glyph there, or it wears the sparkle.

## The big cats' coats, redrawn (2026-12-22)

Zoe: "redesign the spots stripes manes etc of big cats of kin min city".

Each breed now wears its own marks, stamped on the grown pixels (`kinCatCoat`,
called first by `kinFineCoat` for a Big cat; any other species is untouched,
checked against HEAD: 9,313 other sprites identical, 431 big cat ones changed).
A mark is a stamp (`KIN_ROSE`, `KIN_DOT`, rows of X for the ink and o for a
darker middle) laid on a staggered grid (`scatter`), a few of a big ring's
pixels left out so it reads drawn. **No mark falls on the muzzle, the pale belly
or chest, round the eyes, the feet's last two rows, or a lion's mane.** The coat
runs before the rig places the eyes, so `kinCatCoat` works out where they will go
itself.

- **Tiger** (stripes): measured down from each column's top of the back, so it
  holds in every pose; leaning, two wide at the top tapering to one, long and
  short in turn, every third forked at its foot. Facing you, slanting down and
  out either side of the chest. Three strokes over the brow (a line down the
  middle, a stroke curving over each eye, facing you), two stripes sweeping back
  on each cheek, bands on the outside of the upper legs, rings to a dark tail tip.
  This replaced the cheek "=" dashes and the block bars.
- **Leopard** (rosettes): small 4x4 rings round a darker middle, unbroken;
  **jaguar** bigger 5x5 rings with a dot inside; **snow leopard** big open ones,
  far apart, a softer grey middle; **Amur leopard** wide apart with thick rims.
  All of them: single dots along the spine side on, solid dots on the legs
  (smaller to the paws) and tail, one-pixel dots on the crown and cheeks. A black
  jaguar's rosettes are ink on black, there if you look.
- **Cheetah** (spots): small solid spots, close and even, 2x2 with some single
  pixels, never a ring; one-pixel dots on the legs and head; rings to a dark tail
  tip. **King cheetah** (patches): blotches, and three stripes run together down
  the spine side on.
- **Lion** (the mane, `kinCatMane`, `kinCatManeE`): a ruff of lobed locks round
  the face, every other lock a shade darker, the ones under the chin hanging
  longer, a tuft on the crown between the ears. Side on it wraps the back of the
  head and the neck, with three locks down the chest. On the grown pixels the
  mane is lighter where it meets the face and has strands toward its edge
  (`KIN_FINE['Big cat']`). This replaced the flat ellipse with a spiky fringe.

Not changed: a big cat bowing draws dark lines across its front leg (it does at
HEAD too, every big cat, from the paw detail), left for its own fix.

## The big animals in detail (2026-12-22)

Zoe: "big cats, bears, deer, elephant, cow, horse need to be more dtailed kin
since they are now bigger than the smaller standard pet sized kin".

**The audit.** These six are the quad rig (`kinQuadSide`, `kinQuadFront`) drawn
at pet size and then scaled 1.5x by `kinGrown`, so every pixel was doubled: the
eye a 2x3 block, the blush a 2x2, every edge a staircase, nothing more to see.

**Now a grown quad is drawn at its size** (`kinFine`, as the dinosaurs are with
`p.fine`). The rig still works in its own units, but onto a painter
`KIN_GROW_BY` as big: every ellipse, line and polygon is laid out at the bigger
size, so its edge, the light and the 1px outline are fine. A line of width 1
stays 1 (antlers are spindly now), wider ones scale. What is one pixel stays one:
the face (eyes, nose, mouth, blush, cheeks), claws, a collar's tag, a vest's
patch go straight on the real painter (`px`) at `at()`, so a grown face is as
fine as a small one's. A tint is asked in the rig's units, so its geometry holds;
a texture counts real pixels (`fi`). A half pixel rounds to even (`kinRound`), so
a face on the middle column still mirrors. At 1 the painter is itself: **every
other Kin is unchanged, pixel for pixel** (checked against HEAD, 39,900 sprites
identical). The pony is small and untouched; the orangutan and gorilla (biped)
still use `kinGrown`.

**Their own detail** (`KIN_FINE`, by species, at the rig's 'coat' stage under
the face and 'face' over it, `kinQuadFine`):
- **Big cat**: a pale muzzle and chin (whisker pads facing you), whisker dots in
  rows, a pale mark over each eye, a bigger nose warmed pink, toes split on each
  paw. The mane and the coats are their own since the redraw above.
- **Bear**: the shoulder hump (filled in behind the line of the back), fur tufts
  over the back and head (`kinFur`), a lighter muzzle on a dark coat (not a
  panda's), dark inner ears, a bigger nose, pale claws at the toes when the claws
  aren't painted.
- **Deer**: a white throat, a dark nose with a pale band behind it, a white rump
  and tail, pale pink inner ears, cloven hooves (`kinHooves`: a notch facing
  you, a dewclaw side on, a light on each hoof).
- **Elephant**: folds down the trunk (its own drawing since 2026-12-23, above), flecks of wrinkled skin, a crease over the
  feet, toenails, tusks on the African ones (none on the Asian).
- **Cow**: pink inner ears, cloven hooves, the Highland's shaggy coat (its face and patches are their own since 2026-12-23, above).
- **Horse**: its own drawing since 2026-12-31, above; here only a lit hoof.

**The coats at the grown size** (`kinFineCoat`, a big cat's in `kinCatCoat`
since the redraw above): patches are soft blots off value noise so
a Holstein's edges curve, fawn dots run in loose rows. A tear mark runs longer on
a grown cheetah. The Highland's fringe counts real pixels.

Checked headless in WebKit: every species, form and pattern with ten sets of
options (wear, wheels, three legs, one eye, one flop, painted claws, long ears)
in 19 poses, 47,595 sprites, none threw; only the six species differ from HEAD.

## The makers' bar and foot (2026-12-22)

Zoe: "create a switcher version of the two icons and use that", then "put it in
the corner like the buttons and size it the same as the buttons on mini city".
The Mini | Kin switch (`#mkSeg`, `#kmSeg`) is the person and the dog face
(`#ico-mini`, `#ico-kin`, drawn once in a sprite before the makers), each with
its `aria-label`, in the bar's right corner wearing the city's own corner pill
(`.tops`: glass, 52 tall, 44px round buttons). It replaces the corner discs
(`#mkKin`, `#kmMini` are gone, the switch's click does what theirs did). The
thumb is one `.mk-seg::before`, sliding over from the side you left only on a
switch (`.maker.instant`), `--dur-quick` on `--ease`, none under reduced motion.

**Shuffle is gone** (2026-12-22, Zoe: "remove shuffle"), from both makers, and
its Undo with it (`shuffleTab`, `kmShuffle`, `undoDraft`, `kmUndo`, `SHUFFLE`).
For an afternoon it sat as a disc beside the switch.

**Outfits, the hanger** (2026-12-22, Zoe: "use a hanger to allow for saved
outfits for minis"): once you live here the Mini maker's foot leads with a
hanger (`data-foot="rack"`, `ICON_HANGER`), which raises Outfits in the colour
sheet's material (`mkRack`, `rackHtml`): Save this, or Take off rack when what
you have on is saved, then each outfit drawn on you. An outfit is the Mini's
`FIT_KEYS`, as a fit's set (`outfitOf`), up to twelve (`RACK_MAX`), on your
home (`home.outfits`, `cleanOutfits`), and a tap puts it on as a fit does
(`applyFit`, so what is someone's own stays); the sheet stays, Done keeps it.
The rack keeps at once (`keepHome`), not on Done. It follows you to another
phone once `outfits.sql` has run (`Store.outfitsReady`, `city_homes.outfits`,
only your own row read); until then each phone keeps its own.

**One stage, at the Mini's scale** (2026-12-22, Zoe: "make the window for
viewing the mini and the kin the same size on both pages enough for the biggest
kin", "make sure sizes are accurate and scaled to minis"). Both makers' window is
`STAGE_ROWS` (52) of the city's pixels tall at one scale (`stageK`: 3, 2 on a
short phone, 4 wide; `--sk` on `.mk-stage`), 180 wide. The tallest Mini stands
51 rows and the tallest Kin, the Brachiosaurus, 44 (the T. rex is the widest at
38), and the city draws both 1:1, so a Kin now stands at its true size beside a
Mini. Before, the Kin maker drew at 5x to the Mini's 3x and cut its stage to
each Kin. A Kin stands on the floor where a Mini does (its two rows under the feet
come back off). The Fits tab's line ("A fit changes your clothes...") is gone.

**Your Kin and Outfits are one picker** (2026-12-22, Zoe: "make outfits and kin
the same style and base it off of the edit profile color picker menu"): both
sheets are `pickerHtml`, Edit profile's Theme sheet (app.css `.swatches`) in the
city (`.pk`, `.pk-i`, `.pk-d`, `.pk-n`): three across, a 72px disc a choice with
its name under it, the rest stood back at .62, the one you have in the two rings
with its name bold. A disc holds the Kin or your Mini in the outfit drawn 1:1
(`drawKinThumb` at 1, `drawMini1`), so sizes stay true. The Kin out with you
wears a dot (`.pk-dot`); New Kin, Save this and Take off rack are discs with a
+ or a minus. The Kin strip's `.km-y` and the rack's `.fit` tiles are gone.

**Hold to remove, as a sticker charm** (2026-12-22, Zoe: "allow for removal
like charms"): in either picker, hold a Kin or an outfit 450ms and a red x takes
its disc's corner, no wiggle (`pkRemovable`, `.pk-del`, app.css's
`.charm-tile-del`). The x removes it at once, shrinking out; a tap anywhere else
or Escape puts it back; a right click is the hold; a drag is a scroll. The tiles
with a + or a minus can't be held. A Kin goes through `kmDrop`, which the Extras
pane's Remove now shares: the one you're making loads the next and the sheet
stays, any other just leaves it.

**Your saved Kin sit where Shuffle was** (2026-12-22, Zoe: "put my saved kin
where shuffle was", "with an icon"): the strip under the bar (`#kmYours`) is
gone. Once you have a Kin the foot leads with the header's Kin face
(`data-foot="mine"`, `ICON_DOG`; the Mammals paw until 2026-12-27, when the
2.6.1 audit found it standing right under the Species tab's own paw), which raises the colour sheet's material titled Your Kin
(`kmMine`, `kmYoursHtml`, `kmYoursDraw`): your faces and a + wrapping, the
one out wearing its dot. A pick closes it and loads that Kin, asking first if
you have changes; the dim or Escape closes it.

## Eyes on a dark coat, lit from inside (2026-12-21)

Zoe: "redesign for kin with darker colored skin as well make sure everything is
consistent cohesive and beautiful".

**The audit**: every coat under 0.3 got a cream or gold eye. A Dot was a pale
slit with no pupil; on Sparkle and Big the dark pupil vanished into black fur,
leaving a bracket that read as an angry brow; and dark BROWN coats (an otter, a
dark big cat, a seal cat) got cream eyes they never needed, since a dark eye
reads on them as well as their dark nose does.

- **`KIN_DARK` (0.22)**: only a near-black coat gets a light eye. Brown at any
  depth keeps the dark eye with its two glints every other Kin has.
- **Honey or gold** (`KIN_EYE_LIGHT`, `#dca45e` and `#f0c64a`): gold for the
  animals whose eyes are gold (`kinGoldEyed`: Cat, Big cat, Frog, Owl, so a
  panther has gold), honey for the rest. Was cream for all but the pink-nosed.
- **The same eye, lit from inside**: the shapes and glints don't change, only
  the dark becomes the shine. Dot is one solid shine (as it's one solid dark on
  a light coat); Sparkle and Big keep the white glint top left, the corner under
  the lid a deep shade, the low glint a bright one; Sleepy's lid, Happy's arch,
  shut eyes and lashes are drawn in the shine. **Nothing dark at its edge**, so
  the fur never eats the shape.
- **The deep shade** of honey and gold mixes toward a warm brown (`#7a3e1c`):
  gold darkened plainly goes olive. A chosen iris is lifted until it reads
  (lum 0.5) and shades as itself, so Blue stays blue.
- The Microduck's glowing lens (`S.glow`) is left as it was.

Checked headless in WebKit: the 79,968-sprite sweep (none threw), sheets of
every near-black and dark brown coat facing you and side on, Blue on black, and
the light coats and the Microduck unchanged.

## The eyes, redrawn (2026-12-21)

Zoe: "redesign and refine polish all of the eyes for mini kin".

All of them are one function, `kinEye`, that every rig calls, so this was one
redraw. **The audit**: Sleepy read as a dash, nearly a blink; Sparkle and Big
had one glint, so the eye was flat; Lashes flicked the same way on both eyes
facing you (both right) and toward the nose side on, and fell off a shut or
happy eye; a sleeping Kin's eyes were the same line as a blink; and on a dark
coat the eye goes light (`kinEyeOn`), where a white glint on cream vanishes, so
a penguin's Big eyes were blank patches.

- **`dir`**, `kinEye`'s last argument: which way is OUT for this eye, -1 for a
  left eye and a face side on, 1 for a right eye. Every right eye passes 1 (the
  quad front, `kinFaceFront`, the flutter's `face`, the biped's `F.eyes`, the
  crab's second stalk). Lashes and a light eye's pupil follow it; glints don't
  (the light stays on one side).
- **Dot**: unchanged, two tall, the base look.
- **Sparkle**: 2x2, white glint top left, a soft low glint bottom right.
- **Big**: 2x3, white glint top left, the iris the lower two rows, the low glint
  bottom right.
- **The low glint** is a lift of the iris; on a natural dark eye a warm brown
  (`#6e4432`), never the grey a tone toward white gives.
- **A light eye** (superseded the same day, above: lit from inside, no dark
  pupil) got a dark pupil on the inner side. The Microduck's glowing lens is
  left as it was.
- **Sleepy**: a lid three wide that droops one row at its outer end, the pupil
  under its middle. Tried first: a flat lid over the pupil with a shadow at
  the outer corner, which read as a frown.
- **Happy, Wink**: the arch, as before.
- **Lashes**: the dot with a flick at its outer corner (one beside, one above),
  kept on a happy eye and a shut one.
- **Shut**: a blink is the line, as before; **asleep** (`+sleep`) a soft curve,
  sagging in the middle, so it never reads as the happy arch upside down.
- The eye's own colours (the low glint, the pupil, the lid's shade) are kept off
  the lighting: `kinPixels` points `kinEyeKeep` at the Kin's `keepC` while it
  draws, and `kinEye` adds to it.

Checked headless in WebKit: every form of every species in each eye style, two
irises, with and without One eye, in 14 poses (79,968 sprites, none threw), and
sheets of a light, a dark and a white coat, birds, a frog, the crab, the
penguin and the Microduck, facing you and side on.

## The dinosaurs, in the round (2026-12-21)

*How it is drawn was replaced 2026-12-28 (The dinosaurs, sculpted).*

Zoe: "dinosaur front views are horrific. audit and redesign fully, redesign side
views and dinos themselves if needed. they should be more detailed. for the best
result. keep syntax clean."

**The audit.** Facing you was the side rig squashed: the body cut short, the far
legs stacked right behind the near ones (one column of legs), the tail hooked
up, a face-on head stuck on a profile neck. The Stegosaurus's face was two black
bars, the Brachiosaurus's blush stood off its head like ears, the Triceratops's
frill a jumble. And a grown dinosaur was drawn at 36 by 32 and scaled up 1.5x,
so its pixels were doubled, not detailed.

**Now each dinosaur is one model in three dimensions** (`kinDinoPixels`, its rig
`DINO_RIG` by the form's `fx`, its numbers `DINO_SHAPE` by form name; the
`KIN_SPECIES` forms keep only `fx`). Model space: x forward along the spine, y
down from the ground, z out of the near side. `dinoCam` turns it and draws its
parts far to near: `egg` (an ellipsoid, filled as its exact projected ellipse),
`tube` (limbs, necks, tails), `prism` (a skull: a side profile with its width,
both sides and every face between), `flat` (plates, horns, spikes). Side on is no
turn; facing you the body turns `DINO_TURN` 0.8 and the head `DINO_LOOK` 0.32
more, and the camera looks down `DINO_TILT`, so the far legs stand behind and
above. Every pose of a view is measured off its standing pose, so nothing jumps.
**Slices don't work**: drawing a solid as slices across its width leaves
slivers and gaps when a slice is seen edge on (the first take's frill).

- A grown one is modelled at its grown size (`kinGrow`), `p.fine` so `kinGrown`
  leaves it be. Detail on top, laid only where its part shows (`dinoDecal`): toe
  claws, a raptor's sickle claw held up, the T. rex's brow, nostrils, a lip line
  round the front with its corners up, the Triceratops's frill rim with knobs
  and its middle washed with the second colour, an Ankylosaurus's armour bands,
  nails on the big feet. Eyes, cheeks and nostrils never land off the head.
- **Theropods** (`dinoThero`, `dinoSkull`): a deep chest, an S neck, a skull that
  narrows to the snout (`taper`, `snout`), the jaw drops on a yawn or a chomp
  over a mouth, teeth only open; three toes; T. rex's two fingered arms, a
  raptor's feathered wing and tail fan, a hadrosaur's paler bill and hand.
- **The big ones** (`dinoGiant`, `dinoBigHead`): pillar legs, the frill a shield
  up and back off the skull (its own region, `KR.tail`, so its tint never
  reaches the legs), the Stegosaurus's plates in two staggered rows each in its
  own edge side on, its markings its own darker tone; the Ankylosaurus a ridge of
  spikes and bands, no studs (studs read as noise at this size).
- Belly: lying on its back, legs tucked up, no plates or spikes (they're under it).

Checked headless in WebKit: every species in 22 poses with each body option and
five wears (367,950 sprites, none threw), sheets of every dinosaur in every pose,
and wear, wheels, three legs and the face options on them.

**Small mammals true to size** (2026-12-21, Zoe: "bunny headehog hamster guinea
etc and other small mammals should be more true to size"). The Bunny, Hedgehog,
Hamster, Guinea pig, Ferret and Prairie dog were nearly a cat's size (a sitting
hamster 19 high to the cat's 21). Their own body, head and leg numbers came down,
not a pixel scale, so the face and the 1px outline stay as fine as ever; front on
the haunches tuck in with them (`hs` in a `KQ` form, 1 for everyone else). Side
on a hamster is 10 high to the cat's 18, a hedgehog 11, a guinea pig 11, a lop
bunny 12 (a Dutch 18 with its ears up), ferret and prairie dog 11. Front on
they're about two thirds of a cat (14), since the face needs its rows.

**Grown, no young** (2026-12-21, Zoe: "kin have ages right?", then "no hatchlings
or anything. They can be as big as minis", then "go 1.5x"). No Kin is a baby:
every label lost hatchling, cub, calf, fawn, foal, piglet, lamb, kid, kit, pup,
cria, chick and baby, and the forms that were only ever young grew into breeds of
their own (Lamb is Merino, Duckling is Pekin, Gosling is Goose, Emperor chick is
Emperor, the hen's Chick and the condor's Chick are gone). A kept one comes back
under its new form (`KIN_FORM_RENAMED`). The animals bigger than a person
(`KIN_GROWN`: the dinosaurs but the Velociraptor, elephants, bears, big cats,
deer, cows, horses but the pony, the orangutan and the gorilla) draw at
`KIN_GROW_BY` 1.5 (`kinGrown` in `kinPixels`): the rig's regions are scaled
BEFORE they're lit, so the light and the 1px outline keep the Mini's fineness.
The Brachiosaurus is about a Mini's height (41 to the Mini's 44), the reindeer
38, a lion 35. Zoe saw 2x (even, chunkier, the lion as tall as a Mini) and
picked 1.5x. A grown Kin stands further off (`F.g`: the gap, its spots, the
heel, the zoomies' ring, the treat, its shadow) and goes see-through in front of
your Mini as a building does. Ages are not a setting; Grey muzzle is still the
old one's look. Rule 7 and Scale below are history. Since 2026-12-22 the six quads (big cats, bears, deer,
elephants, cows, horses) are drawn at their size instead (`kinFine`, above).

**Big cat and Primate, one species each, the animals their breeds**
(2026-12-21, Zoe: "lion tiger leopards etc can be under big cats and breeds
thereof", then "give monkeys the same treatment"). Lion, Tiger, Snow leopard,
Cheetah, Leopard and Jaguar are now the breeds of `'Big cat'` (Lion, Asiatic
lion, White lion, Bengal, Sumatran and Golden tiger, Snow leopard, Leopard,
Amur leopard, Cheetah, King cheetah, Jaguar, Black jaguar); Monkey, Lemur and
Ape the breeds of `Primate` (Capuchin, Snow monkey, Golden lion tamarin,
Ring-tailed lemur, Orangutan, Gorilla). Each breed keeps its own shape, its
default colours and its status line (`f[4]`); the species' coats and patterns
are the union of the old ones'. A kept Kin of an old species comes back as its
breed, coat, pattern and name kept (`KIN_MERGED`: the old species to the new,
its renamed forms, a default). Find an animal still finds "tiger" by breed. 74
species now (81 before).

**No Carnotaurus, no Therizinosaurus** (2026-12-21, Zoe: "remove carnotaurus,
therizinosaurus"). Both are gone from `KIN_SPECIES` and the Dinosaurs family,
and with them what only they drew on the theropod rig: the `'claw'` arm, the
`'horns'` and `'fluff'` crests and the `fluff` body. A kept one comes back as
its nearest left, name and all (`KIN_RENAMED`): a Carnotaurus as an
Allosaurus, a Therizinosaurus as a Maiasaura (as itself since 2026-12-28, when it came back). 81 species now (83 before).

**The Kin maker, five steps on one grid** (2026-12-20, Zoe: "combine all colors
instead of natural and bright", "bright screen flashes when I switch from mini to
kin", "go back to front view as default for kin again", "audit and redesign this
again, I want a grid system and I want a clear heirarchy and user flow for
creation from species to breed to body to face to extras etc").

The audit: four levels stacked (tabs, part chips, the Family filter, then an
"Animal Dog" line saying what the washed tile already said); Breed hidden as a
chip under Species; a "Body" chip inside the Body tab; every block on its own
gutter (10, 14, 2) and pictures at whatever scale came out, small animals
swimming in big boxes; Natural and Bright two lists of one choice.

- **The steps** are the tabs, in the order a Kin is made: Species, Breed, Body,
  Face, Extras (`KM_TABS`). Breed is its own step (`KM_PARTS.breed`), dimmed
  (`aria-disabled`, `kmTabOn`) for an animal with one form. A NEW Kin's primary
  button is `Next: <step>` (`kmNext`, `data-foot="next"`) until Extras, then
  Done; a saved Kin always says Done. Shuffle on Breed picks a breed.
- **The levels never repeat**: step, part chip (only where a step has more than
  one), cells (a grey line of what's picked sat between them until 2026-12-28); the "More in Breed, up top" note is gone.
  The Body tab's Body chip is **Traits** (same `body` key).
- **THE GRID** (`#kinMaker` CSS): `--km-g` (Tria's `--gutter`, 14) each side,
  `--km-gap` 8 between cells, `--km-cols` 4 on a phone and 6 at 760 and up.
  Picture cells are 72 tall; swatches five a row; picker pills two columns;
  sections 24 apart, a section's line 8 over its cells. A whole-Kin group draws
  at ONE scale (`kmDrawGroups`, the biggest filling `KM_PIC` 68, half steps), so
  an elephant reads bigger than a hamster and nothing floats. Scoped to
  `#kinMaker`: the Mini maker is untouched.
- **Colours are one list** (`kmSwatchSets`): the animal's own, then `KIN_FUN`
  less any it already has. Shuffle still picks from the animal's own.
- **The flash**: every `.maker` fades in from clear, and switching hid one maker
  at once while the other faded in over the bright city. A maker opened within
  250ms of the other closing (`makerGone`) wears `.instant` (no fade). From the
  city it still fades.
- **Front by default again**: `kinRest` is `f-sit` (the stage, thumbnails,
  charm, a still Kin in the city), the maker's blink, spin and shake end facing
  you, and a dinosaur on its legs stands for you (`view === 'f'`). Side on was
  the rest pose for one evening (below).

Checked headless in WebKit at 390 by 844: every step, the colour sheet, a new
Kin's Next through all five steps, Breed dimmed and dead for a one-form animal,
Mini to Kin and back with no fade (and a fade from the city), all 81 species in
13 poses (2,704 sprites, none threw), and the Mini maker unchanged.

**Side on by default, the front view back** (2026-12-20, Zoe: "bring back the
front views for kin", then "but make side views the standard default"). The
`*Front` rigs draw the `'f-'` poses again, and those are only the moments a Kin
turns to you: pet, love, hello, eat, yawn, pant, groom, and the middle beat of
the maker's spin. Everything at rest is side on: `kinRest` is `s-sit` (the
maker's stage, the thumbnails, the charm), a still Kin in the city sits `s-sit`
before it lies down, the maker's blink and the end of its spin and shake are
`s-sit`. The dinosaur's stand (below) now reads `s-sit` as `stand`, so a
dinosaur at rest still stands, side on, and turns three quarters to you for the
animations. Checked headless in WebKit: all 81 species in 13 poses (2,704
sprites, none threw), and a sheet of each at rest and facing you.

**A dinosaur stands for you** (2026-12-20, Zoe: "make default view standing not
sitting"). Where any other Kin sits (an `f-sit` pose: the maker's stage, the
thumbnails, the charm, the eat and wag reactions, a still Kin in the city
before it lies down) a dinosaur on its legs (`DINO_COATS` and a form `fx`, so
not the Pteranodon, Archaeopteryx or the sea ones) stands: `kinPixels` reads it
as `stand`. An `s-sit` still sits, and lying and sleeping are as they were.

**The Maiasaura for the Dilophosaurus** (2026-12-20, Zoe: "remove
dilophosaurus and add a maiasaurus"). The Dilophosaurus is gone; the Maiasaura
(its real spelling, the "good mother lizard", Montana's state fossil) is a
hadrosaur on the theropod rig like the Parasaurolophus: `bill: true` (so its
head keeps its own size, `HS` 1), `arm: 'hand'`, and a new crest, `'knob'`, a
low solid bump just ahead of the eyes a shade under the coat. The `'double'`
crest went with the Dilophosaurus. A kept Dilophosaurus comes back as a
Maiasaura, name and all (`KIN_RENAMED`), so nobody's Kin vanishes. Still 81.

**A theropod sits on its legs** (2026-12-20, Zoe: "the default dinosaur kin
view is missing legs"). The default pose is `f-sit` (`kinRest`), which since
the front view went draws side on sitting, and sitting (or lying) `legAt` drew
only a thigh in the body's own colour on the body's layer, its foot lost under
the tail: no legs. Folded now, as a bird sits: the drumstick, the shin back
to the heel and the long foot forward under the chest, the toes past the belly,
on `KR.near` with a rim a shade down (`tone(c, -0.24)`), since inside the
body's shape it gets no outline of its own. The four-legged dinosaurs were fine.

## The makers, one grammar (2026-12-20)

Zoe: "Mini and Kin customization is messy and convuluted. Deep research clean
ways to design LOTS of customization options and find solutions. Audit and
fully redesign the selectors and UI and everything for a cleaner more seamless
beautiful experience for creating a mini and a kin. use the filter species
element and others, invent new elements. find any uxui flaws bugs or quirks and
make sure everything is clear and accessible".

**The research, in short.** Sideways rows hide what is in them: people expect
to scroll down, not across, and miss later items even with a cue (NN/g on
horizontal scrolling and mobile carousels), and our rows held 14 to 26 options
with four or five in view. The creators that cope with many options (Mii,
Memoji, the Sims' Create a Sim) keep you in view, go one part at a time, and
treat a colour as an attribute of a shape, not a list that competes with it.

**The audit found** (driven in WebKit at 390, 320 and 1024 wide, light and
dark): the two makers had two grammars (the Mini's part chips, the Kin's
stacked groups: Face was six rows long); colour rows sat over the shapes and
slid off the edge (on Hair, 18 colours over 26 styles), and a part of only
colours (Skin) slid one row across an empty pane; the Kin's breeds sat under
all 33 mammals; Coat and Bright were two rows of one choice, and Bright's label
went blank on a natural coat; every Kin face picture was the whole Kin at twice
its size, so Dot, Sparkle and Big read the same; the Kin's stage was a fixed
40 by 42 box, a small animal under a tall empty sky; a first Kin wore a lone
ringed + in an empty strip; the bar's switch was an unlabelled dog or person
disc; the city's "Drag the pad to walk" toast could land over the maker; part
chips were 38 tall; nothing drew a keyboard focus ring.

What each maker is now (`games/triacity/index.html`):

- **One grammar.** The bar is a switch, **Mini | Kin** (`#mkSeg`, `#kmSeg`; a
  first Mini keeps its title, there is no Kin before you move in). Then you on
  the stage, the tabs, the part chips, and a pane of one part. The Kin's parts
  are `KM_PARTS` (Species: Animal, Breed; Body: Coat, Claws, Body; Face: Eyes,
  Ears, Mouth, Nose, Cheeks; Extras: Wear or Orb), each tab remembering its part
  (`kmPartOf`). A chip strip shows only when a tab has two or more parts.
- **The colour pill and its sheet** (`pickHtml`, `sheetHtml`, `mkSheet`,
  `kmSheet`). In a part that has pictures, a colour is a full-width pill (the
  old Family filter's pill made general): its swatch, the label small over the
  colour's name, a chevron. Two pills share a row. A tap raises the confirmation
  sheet's material over a **clear** dim with every swatch named under it
  (`.sw-n`, colour is never the only cue); a pick lands at once and the sheet
  stays, so you flick and watch yourself change. The dim or Escape closes it.
  A Kin's coat sheet is Natural, then Bright (`kmSwatchSets`). A part with no
  pictures (Skin, Metal, a Kin's coat with one pattern) lays its named swatches
  open in the pane.
- **Every grid wraps.** No group slides sideways now (this undoes "make all
  customizer options single rows that slide" of the same day: with one part a
  pane and colours in pills, each pane is one grid, and a grid shows all of it).
  `rowsAt`/`rowsBack` and `wrapLone` are left in place and do nothing harmful.
- **The crop that changes** (`kmCrop`, `kmDrawGroups`): a Kin group's pictures
  are drawn on one canvas each, lined up as the stage stands them, and the box
  round every pixel that differs from the first is the crop for them all
  (padded, near square, at least 16 by 15, eight clear columns either side so a
  snout can sit centred). Eyes show the eyes and Mouth the mouth, on any body
  plan, with nothing written per species. Nothing differs, or the box is most
  of the Kin: the whole Kin. Animals, breeds, Body and orbs are never cut.
- **Find an animal** (`kmFind`, `kmFindHits`): the magnifying glass at the start of the
  families' row (a pill at its end until 2026-12-23, a disc beside the Family filter until 2026-12-22) turns the row
  into a 16px field; it finds a Kin in every family by the
  animal's name or a breed's ("corgi" is the Dog's Corgi), and a pick takes that
  animal and that breed (`kmSet('find', …)`, `KM_SEP`). Typing redraws only the
  results, so the caret stays.
- **Hold to see before** (`holdStage`, `mkCompare`, `kmCompare`): once you've
  changed something, the line under the name says so ("Hold yourself to see how
  you were.", "Hold your Kin to see how it was."); holding the stage 320ms shows
  what is saved, "Before" over it, until you let go. A tap still waves or pets.
- **The Kin's stage is cut to the Kin** (`kmStage`, `kmInkTop`): the canvas is
  its resting sprite's ink plus 12 rows of headroom taken back off the layout.
  The strip of your Kin shows only once you have one.
- **Accessible**: a focus ring for every control (`:focus-visible`), part chips
  40 tall with a 48 hit, swatches named, Escape closes a sheet before the maker,
  then a Find before the maker. The city's first toast waits for the makers to
  be shut.

Checked headless in WebKit: both makers' every tab and part at 390, 320 and
1024 wide, light and dark; the colour sheet (pick, stays, Escape, the dim),
hold to see before, the switch asking before it discards; Find; and every form
of every species through every Kin part and colour sheet (1,766 panes), no
error.

**No front view** (2026-12-20, undone the same day, above) (Zoe: "drop the front view from mini city kin,
they all look bad but the side views look great"). Every Kin is drawn side on,
always: `kinPixels` reads an `'f-'` pose as its side twin (sit sits, `beg`
sits, `belly` lies down), so the animations (pet, love, hello, eat, yawn, the
maker's spin) keep their pose names and play side on. The `*Front` rigs
(`kinQuadFront`, `kinBipedFront`, `kinTheroFront` and the rest) are no longer
called; the three-quarter sections below are history.

**No muzzles** (2026-12-20, Zoe: "remove muzzles from all kin"). No Kin wears a
pale (or dark) patch round its nose: the Muzzle pattern is gone from every list
(Bear, Capybara, Pangolin, Otter; a saved one comes back Solid through
`cleanKin`), and Two tone, Tuxedo, Crescent, Blaze, Tricolor, Brindle, Bandit,
the red panda and the big cats' `pale` keep their chest, legs and blaze without
one. The capybara's nose end is its coat now. The snout's shape stays, and so do
the pig's and cow's snouts (they are the nose) and **Grey muzzle**, the elderly
body option someone picks.

An outline written 2026-12-20, then built the same day (see **Built**, next).
The outline's sections below stay as the plan for what isn't built yet; a built
piece's section names the code as it landed.

Zoe, 2026-12-20: "Create 'Kin' your mini's companion. Kin are customizable options
for companions that follow you around the map and can be a charm on your profile.
Each Kin should have variations of microanimations interaction with the user and
their mini with and without tapping so: idle animations, cute interactions,
pets/love, treats, chatting, etc. Kin customization should follow the mini
customiation outline and design ... for now make one base model and then we will
create subspecies and customization. I just want an outline so the architecture is
correct before anything." The word replaces "pet" (Zoe: "pet is degrading").

## Theropod heads a size up (2026-12-20)

Zoe: "make therapod heads a bit larger mini city kin". `kinTheroSide` draws
every theropod's skull at `HS` 1.18 times its form's `sk` and `skh` (the
crests, eye and jaw follow, since they hang off those). A form with a `bill`
(the Parasaurolophus or Maiasaura, which only borrow the rig) keeps its own. The sprite is
36 wide now (was 34) to hold it; the T. rex's head still meets the right edge
lying down, bowing and sniffing, as it did before.

## The T. rex's face, tail and posture (2026-12-20)

Zoe: "now fix the trexs face and tail please. therapods have lips no teeth
showing unless mouth open. the posture should be that of an accurate trex".

- **Lips, for every theropod**: `teeth` now show only with the mouth open
  (a yawn or a chomp), two along the upper jaw side on, two in the mouth
  turned to you. Shut, the lips cover them. This is true of every theropod, so
  it holds for the Allosaurus and the Carnotaurus too.
- **The T. rex's posture**: the body level (`tilt` -0.02, was -0.18 front up),
  the tail straight out behind as the back's own line, long and thick, never
  turning up. Zoe, on the first take: "tails too short and skinny ans going
  up". `tl` 13.2 (was 11), `tr0` 1.1 (the tail's root radius over `dep`, 0.78
  for the rest), `tp` 0.8 (how fast it tapers, 1.05 for the rest: under 1
  keeps it thick further out), `tc` 0 (the tip's lift, 0.9 for the rest). The
  sprite is 34 wide, so the tail and the head share it: a longer tail needs a
  shorter skull or body. Its legs stand under its hips, the body balanced
  over them (`lx` 2, how far a form's legs set back; Zoe: "legs are too far
  forward now").
- **The T. rex's face**: a big deep boxy skull (`sk` 6.8, `skh` 5.4, were 6.2,
  4.6), held forward off a shorter thick S neck (`neck` 5 at `nup` 0.85, `nr`
  [3, 2, 2.5], `ns` 1.2). The nape's notch stays.

## The T. rex's neck (2026-12-20)

Zoe, with a pixel raptor whose neck rises in an S off its chest: "the
dinosaurs (therapods) have no neck. fix. Only do Trex for now". The T. rex's
neck sat short and fat on its shoulders, under the chest. Its form got its own
neck: `nr`, the neck's radii at the root, the bend and the head, and `ns`, how
far the S bows back. These are form keys in `kinTheroSide`, read only where a
form gives them, so the other theropods are as they were. When their turn
comes, they get the same two keys (the T. rex's numbers are in the section
above, the neck's first take was `neck` 6.4 up at `nup` 1.2).

## Mythical and the Xeno (2026-12-20)

(The Xeno was redrawn 2026-12-28, see **The Western, the Wyvern and the Xeno, sculpted**.)

Zoe: "rename mini kin mini citys own to mythical. add a xenomorph and a
minicitystyle walle esque robot". The family is **Mythical** (`KIN_FAMILY_LIST`):
Dragon, Xeno, and two robots until 2026-12-28 (above).

- **Xeno** (`fx: 'xeno'` on the biped's life): a
  glossy alien crouched on digitigrade legs, a long dome of a head swept back
  with a shine along it, a silver grin,
  tubes off its back, a segmented whip of a tail with a blade. Pattern Ribs puts the second colour across the body and neck.
  Open or a yawn shows the inner jaw. Two forms: Drone, and Queen with a crest
  like a crown. Claws paint its toes; wear is the biped's.

Checked headless in WebKit: every form of all 85 species in 18 poses with a
Santa hat (none threw), and sheets of both new Kin in every pose, pattern,
coat and wear.

## The dinosaurs redrawn, and turned to you (2026-12-20)

Zoe, with two pixel references (a dark theropod walking level, pale at the jaw
and flecked at the shoulder, and a mottled green sauropod lit from above):
"redesign dinosaurs to be more like this", then "front views need workkkkk".
Out of the chibi, into real proportions. The pterosaur and Archaeopteryx stay
on the bird rig.

- **Theropods** (T. rex, both raptors, Allosaurus, Parasaurolophus,
  Maiasaura) are `fx: 'thero'` on `kinTheroSide`. The
  body is level, the chest deep, and an S neck carries a long, low skull with
  its jaw line. The tail is as long as the body, and the legs bend as a bird's
  (drumstick, knee, a long foot, toes). Each form gives its proportions (`len`
  `dep` `leg` `thigh` `sk` `skh` `neck` `nup` `tl` `tilt`) plus its `arm`
  (tiny, arm, claw, hand), `crest`, `teeth` and `bill`. The whole sprite is
  centred off the standing pose, so no pose ever jumps.
- **The big four-legged ones** (Triceratops `cera`, Ankylosaurus `ankylo`,
  Brachiosaurus `sauro`) are on `kinGiantSide`: pillar legs with pale nails, the
  frill and horns, armour and a club, a neck up tall. The Brachiosaurus's first
  form is Green with Forest spots now, the reference's mottling.
- **The coat**, `kinDinoCoat`: light from above and the underside a shade down
  (worked per column off `kinRunsOf`). Belly and Two tone put the second colour
  under the throat, belly and tail. Stripes are bands down from the spine.
  Spots are dapples and flecks. The near legs side on are the body's own
  region, shaded and not outlined, as the references draw them.
- **Facing you is three quarters, not face on.** Face on, a long, level animal
  was a box with an L for a tail. Now `f-` poses run the side rig with `q`: the
  body shortened, the far legs up and over, the tail sweeping low behind, and the
  head turned to look at you (both eyes, the muzzle come round), from
  `kinGiantHead` for the big ones. The Triceratops keeps its head in profile
  (its frill and three horns face on were a jumble at this size). The
  Stegosaurus's side rig turns the same way, so `kinStegoFront` is gone. Belly
  is the side view rolled over, feet up.

Checked headless in WebKit: every form of all 81 species in 21 poses with
wear and body options (25,830 sprites, none threw), the dinosaur charm shots,
and sheets of every dinosaur in every view.

## Redrawn off her references: tiger, stegosaurus, toucan, condor (2026-12-20)

Zoe: "mini kin needs some visual work. here are some direct inspo for some
redesigns", with five pixel pictures: a sitting tiger cub facing you, a
stegosaurus side on, two toucans perched (a Toco and a Keel-billed) and a big-beaked
bird of prey with its wings up in a V (read as the condor). Each redesign is behind a
form's `fx`, so no other species moved.

- **Tiger** (and the big cats, through `BIGCAT`): the quad's `stripes` coat
  (`kinQuadCoat`) is drawn as a tiger wears it, not scattered: bars down from the
  back that stop above the pale belly, three marks on the crown (tall in the
  middle), two dashes in from each cheek, a banded tail, banded legs. Round ears
  are pale inside on a `pale` form. Facing you, a `curl` tail (`BIGCAT.curl`)
  curls up its side and hooks in, the tip dark on a striped or maned cat.
- **Stegosaurus** has its own rig, `kinStegoSide` and `kinStegoFront` (picked in
  `kinPixels` by `fx: 'stego'`), still a quad in its life and options: the back
  arched high over the hips, four near plates in the second colour with the far
  row's three darker between them, **each plate in its own dark outline** (five
  outlined plates were too small to read), a small head low on a short neck,
  thick legs (the back pair longer), a long tail with two pairs of spikes, a pale
  belly. Its markings are the coat's own darker tone, so the second colour stays
  the plates'; its first form's pattern is Spots (a dark spine, blotches low on
  the flank). Facing you the plates are a fan behind it.
- **Toucan** (`fx: 'toucan'`, in `kinBirdSide` and `kinBirdFront`): upright on
  the perch, a `hang` tail down behind, blue feet, a ring round the eye (`ring`),
  and **the beak as long as the bird** (`kinToucanBeak`, `bl` its length,
  `KIN_TOUCAN` its colours): the Toco's orange with a yellow stripe and a black
  tip and base, the Keel-bill's lime, orange and red over a blue lower half. Its
  Belly pattern is a bib (white or yellow) on the throat and chest, the
  Keel-bill's edged red (`bibEdge`), with a red patch under the tail.
- **Condor** (`fx: 'condor'`): the California form is grown now, labelled
  California condor (rule 7 bends: a condor is never big at a Kin's scale):
  hunched level, a bald orange head darker at the throat (`fc`), a big pale
  hooked beak with a dark hook, a bare neck out of a dark ruff, a long folded
  wing with the adult's white bar (`bar`). **Happy, it lifts its wings into a
  V** (the reference's pose); it flies on bigger wings. The grey fuzzy chick
  stays as the second form, **Chick**. A Brown coat was added.

Checked headless in WebKit: every form of all 81 species in 21 poses, with a hat,
a collar, a vest, wheels and three legs (25,830 sprites, none threw), the charm
shot of each redrawn Kin, and sheets of the four at 10 to 14 times.

## Every species on the list (2026-12-20)

Zoe, with the species list selected: "lets add the rest of these animals pretty
please! I love love love these so far", adding therizinosaurus, Dilophosaurus,
Carnotaurus, shoebill, chickens, ducks, macaws, toucans, archaeopteryx, "dragon
(ghibli style)" and, in the orb, ammonite, mosasaurus, plesiosaurus, dolphin and
orca. Her pixel references: theropods walk level with a long tail, the T. rex
stands up with tiny arms and a pale belly, the Triceratops is round under a big
frill, every outline thick and dark.

**81 species, about 200 forms**, every one in the maker's field-guide families
(`KIN_FAMILY_LIST`): Mammals, Birds, Reptiles, Amphibians, Aquatic (the
swimmers and the crab), Dinosaurs (with the prehistoric sea's
ammonite), Bugs, and Mythical (Mini City's own until 2026-12-20: the Dragon and the Xeno). A
family shows once it has a Kin, so the list stays the one place to add one.

- **A rig a body** (`kinRigOf(k)`: a form's `plan` over its species'):
  - `quad` grew parts (`kinQuadPart`, stages back, body, head and coat): plates,
    antlers (`kinAntler`: branch, nub, palm), mane, frill, big ears, spines,
    armour, wool, trunk, snouts, horns, hooves, whiskers and more; tails
    (`kinQuadTail`: tuft, piggy, horse, otter, scaly, dino, spiky, club, pom) and
    coats (`kinQuadCoat`: stripes, rosettes, fawn spots, a crescent, tricolour,
    a blaze, brindle, a bandit mask). Big cats, deer, elephants, farm animals,
    the small friends, Triceratops, Stegosaurus, Ankylosaurus, Brachiosaurus.
  - `biped` (`kinBipedSide`, `kinBipedFront`, with bills by `kinBeakSide`):
    monkeys and apes sit upright; chickens, ducks, penguins and the shoebill
    waddle; **theropods lean level** (`f.lean`) with the tail out behind and the
    legs out under the hips, the T. rex upright with its tail on the ground.
  - `bird` (`kinBirdSide`, `kinWing`, `kinBirdFront`): parrots, macaws, toucans,
    owls, songbirds, the condor, Pteranodon and Archaeopteryx, and the Dragon's
    winged types (sculpted since 2026-12-28).
    **Birds fly to catch up**: following past 20, `F.wantUp` lifts them 7 and
    the pose is `s-fly0`/`s-fly1`; stopped they land.
  - `low` (`kinLowSide`, `kinLowFront`): geckos, the bearded dragon, the
    chameleon, tortoises, frogs.
  - `crab` (`kinCrab`): four crabs, the hermit in its shell.
  - `flutter` (`kinFlutter`), always in the air at your shoulder on the swimmers'
    life: butterflies, moths, bees, dragonflies, the firefly (it glows at night
    in its second colour, `drawKinOver`), hummingbirds, bats.
  - `float` added the seahorse, octopus (and dumbo), sea turtle, dolphin and
    orca and ammonite to `float`.
  - `KIN_LIFE` maps a rig to a life: flutter lives as float, the rest as quad.
- **The maker follows the rig**: Wear is the rig's (`kinWearOf`, `KIN_WEAR`),
claws only for clawed rigs (`KIN_CLAWED`); body,
  ears, mouth and nose only on `quad`; the Breed row hides with one form.
- Faces and wear are shared across rigs (`kinFaceSide`, `kinFaceFront`,
  `kinWearAt`), so a new rig gets the eyes, cheeks, blush and every hat free.
- **Statuses** are on the forms (a fifth field, its sentence on the card),
  written from memory: check each against the IUCN Red List.

Checked headless in WebKit: a sheet a family of every form in every pose (no
throw, no species in two families), the city with a T. rex, toucan, dolphin and
firefly out, and every maker tab on three of them.

## The Dragon, four types (2026-12-20)

Zoe, with two pixel references (a slim green dragon rearing up under tall pink
wings, and a red serpentine dragon with a cream mane, antlers, whiskers and a
pearl): "redesign dragon kin heres some inspo add types". The old round chibi
sky dragon is gone; a saved one comes back as a Western (`cleanKin` falls back
to the first form), its colours kept, since the old coat names are still on the
list. **The Western and the Wyvern were redrawn
2026-12-28** (see **The Western, the Wyvern and the Xeno, sculpted**).

- **The maker's row is Type** (`KM_BREED`), the second colour is "Wings and
  crest" (`KM_SECOND`), patterns Belly, Scales and Solid.
- **Western** (Moss, Petal) and **Wyvern** (Ember, Gold) live as the birds do and
  fly to catch up. Happy flares the wings, lying folds them.
- **Eastern** (Crimson, Cream, Scales) and **Sea** (Deep, Mint) are on the
  `flutter` rig (`kinLung`), so they live as the swimmers do, aloft at
  your side: a serpent spine that ripples between `swim0` and `swim1`, a crest
  and a tail tuft in the second colour, a mane, antlers, a whisker, a toothy
  grin and a pearl; the sea dragon has fins for legs, frills for antlers and no
  pearl. Asleep it lies long and low. Its sprite is 36 wide (anchored by its
  middle, as every sprite is).
- The bird rig's dragon-only parts (the `dragon` tail, its mane and whiskers)
  went with the old one.

Checked headless in WebKit: a sheet of the four in every pose, with Scales and
a Santa hat, no throw.

## Never hidden behind its Mini (2026-12-20)

Zoe: "Kin often get stuck behind my mini as I walk around and stop. make sure
thats fixed and accounted for as animals are added."

Why it stuck: when the Mini stopped, the Kin set off for its side spot, but the
trail's crumbs were still there and the following code walked it straight back
onto them, right behind its Mini, where it jittered (the Bear and Bunny sat
65 to 87% hidden). Also, once settled it never moved again for a step shorter
than the trail gap, and a Mini pushing into a wall counted as walking.

- **`F.hid`**, measured each frame in the draw pass (`kinCover`): how much of
  the Kin's ink its own Mini, drawn over it, covers, 0 to 1. It is read off the
  real sprites, so **a new species or body plan needs nothing extra**: a bird,
  a crab or a big bear is judged by its own picture. Walkers' Kin too.
- **Stopped**: once its Mini has been still 0.6s and the Kin is within
  `KIN_GAP + 10`, the trail is dropped. It settles at a spot from `KIN_SPOTS`
  (near and a touch in front, wider, beside and a touch behind), on its own
  side and then the other, skipping a blocked one. Still more than 35% hidden
  there, it tries the next. Any move of its Mini, however small, has it settle
  again.
- **Walking**: if it goes more than 30% under its Mini (straight down the screen
  it's right behind), it heels out 11 to one side of the trail (`F.heel`,
  `F.lat`) until its Mini stops, back onto the trail wherever the side is
  blocked.
- **Moving means going somewhere** (`stepKins`): your Mini's leader is moving
  only when it actually changed position.
- If a new plan's Kin floats or flies high over its Mini, `kinCover` still
  measures it by its picture; a plan that should never settle beside its Mini
  (a bird on its shoulder, say) needs its own branch before the STILL code in
  `stepKinF`.

Checked headless in WebKit at 390 by 844: Dog, Bear, Bunny, Fox, Capybara,
Goldfish, Jellyfish, walking 40 to 90 down the screen, stopping, then steps of
5 to 8. Every one ends at 0% hidden, the orb swimmers at 19 to 20% (under the
threshold).

## Built (2026-12-20)

Zoe, with the moodboard: "go crazy I love this!!!!! add water kin in the floating
orb. make sure people can name their kin and save kin that they can show at
different times."

**The look** is the moodboard's: chibi, a big head on a small body, dot eyes, a
pink blush, a warm dark brown outline (`KIN_EDGE` #2a1710, `pixCanvas`'s new
`edge` argument; the Minis keep theirs). Everything is in
`games/triacity/index.html`, the KIN block before THE BRIDGE.

- **Species built** (`KIN_SPECIES`): on `quad`, Dog (Mutt, Shiba, Corgi, Pug,
  Beagle, Husky, Dalmatian), Cat (Tabby, Orange, Tuxedo, Calico, Siamese, Void,
  Blue), Bunny (Lop, Dutch, Snow, Wild; it hops), Red panda (Himalayan,
  Chinese), Capybara (and one with a yuzu on its head; redrawn 2026-12-20 off
  Zoe's pixel reference, `fx: 'capy'`: a barrel with a flat back, the head low
  on it with no neck, a block head with a blunt square nose, its end a darker
  brown with the nostril high in it, dark feet; facing you, a long face, a broad
  dark snout, two nostrils, eyes wide and high), Fox (Red, Arctic,
  Fennec), Bear (Brown, Black, Panda, Polar); on `float`, **water Kin** in a
  floating orb of water (gone 2026-12-23): Axolotl,
  Goldfish, Jellyfish, Pufferfish, each in four looks. A species is `plan`,
  `sound`, `treat`, `flav` (its idle flavours), `line` (its card's sentence),
  `coats`, `patterns`, `names` (ideas) and `forms` `[key, KQ(proportions),
  [coat, coat2, pattern], label, status?]`.
- **The art**: `kinQuadSide` (stand, walk, sit, lie, sleep, bow, sniff, hop),
  `kinQuadFront` (sit, beg, belly), `kinFloat` (the swimmers, puff),
  read by `kinPixels(k, 'view-base+mods')`, cached by `kinSpr` (`KIN_SPR`).
- **Saved Kin, named, one out** (rule 4 as built): `home.kin` is
  `{v: 1, out, list}`, up to `KIN_MAX` (12), each `{id, species, form, coat,
  coat2, pattern, eyes, body, wear, wearC, name}`, kept by name (`cleanKin`,
  `cleanKinHome`, `outKin`). `out` is the one with you, or null.
- **Its life** (`stepKinF`, `kinPoseF`, `stepKins`): it walks your crumbs
  `KIN_GAP` behind, bounds when far, catches up in sparkles in your colour past
  `KIN_FAR`, and when you stop it comes to your side (the side it's nearer, never
  across your feet). It sits, lies down, sleeps (sooner at night), and now and
  then wags, sniffs, play bows, yawns, flicks an ear, grooms or does a binky
  (`KIN_FLAV`), says its sound (`KIN_BUBBLE`: woof, purr, paw, bub), shakes off
  after rain, answers your wave, catches your yawn, and meets other Kin.
- **Taps** (`tapKin`, `showKinCard`): a tap is a pet (a heart, a lean); three in a
  couple of seconds is love (a belly up, or a puffer's puff), once in a while.
  Every Kin's card: Treat (it comes, your Mini tosses, it chews, crumbs) and
  Play (zoomies round its Mini), under whose it is.
- **The Kin maker** (`#kinMaker`, `openKinMaker`, `kmPaint`, `KM_TABS`): the Mini
  maker's layout and rules; your Kin a strip of faces up top, its name under
  the stage (tap it to rename, `kmNameEdit`), then Species
  (Family, Animal, Breed), Body (coat, Bright `KIN_FUN`, pattern, claws, and body:
  three legs, wheels, one eye, a grey muzzle, never shuffled), Face (eyes, eye
  colour, ears, mouth, nose, cheeks), Extras (`KIN_WEAR`; the service vest PROTECTED). Done takes the one you're on out. The Mini maker's corner has Kin and
  the Kin maker's has Mini. The dock is My Mini and My Kin (Meet a Kin before
  your first).
- **The charm** (`kinCharmShot`, `{tria: kincharm}` in the `?face` frame; in
  Tria `makeKinCharm`, `refreshKinCharms`, `useKinAsCharm`,
  `tria:kin-charm:<uid>` keyed by the Kin's id): made by **Charm** on your own
  Kin's card since 2026-12-27 (it was on the card after Done, gone the same day). With two charms on it asks which one
  it replaces (`wearMadeCharm`, the Mini's too, 2026-12-27). On a held up face it is alive and can be petted (2026-12-30, docs/profiles.md). Each charm follows its own Kin; a name isn't
  drawn, so a rename redraws nothing. **Not built yet**: a My Kin tile in Edit
  profile's Charms, an earned sheet for the first Kin.
- **On the account** (`supabase/kin.sql`, `Store.probeKin`, `Store.kinReady`):
  a `kin jsonb` on `city_homes`, at most 6000 bytes. Until it runs, Kin stay on
  each phone and no one else's Kin show; `saveHome` names the column only once
  the probe answers.
- **Not built yet**: a back view, riding (the Mini's anchors), perching and
  landing on the Mini, the action button saying Pet, holding a small Kin, Kin in
  Discover's `?watch`. (The other body plans came the same day: see **Every
  species on the list**.)

## The words

- **Kin**, one or many ("your Kin", "Lulu's Kin", "three Kin by the fountain").
  In code `kin` (`home.kin`, `KIN_*`, `kinPixels`), the same word both sides.
- You **meet** your Kin, never adopt or buy it. It is never "owned" on screen:
  "your Kin", "Kin of @lulu", never "@lulu's pet". 
- A **species** is what it is (Dog, Axolotl, Utahraptor). A **form** is its
  subspecies or breed (Corgi, Tabby, Snow leopard), what "subspecies" meant in
  Zoe's ask. A **plan** is its body (four legs, two legs, wings) and only lives in
  code.

## What is load-bearing (the rules)

1. **A Kin needs nothing.** No hunger, no happiness meter, no streak, no "your Kin
   misses you", no decay while you're away, nothing that gets worse. A treat is a
   moment of joy, never a chore. This is the No COUNT rule and Tria's
   non-addictive ethos applied to the one feature most likely to break them.
   Nothing about a Kin is a number, anywhere.
2. **A buzz only for something you caused** (a pet, a treat). A Kin never buzzes
   or notifies by itself.
3. **A Kin is never guessed.** Residents without one walk alone. Unlike
   `seededMini`, nobody gets a Kin they didn't choose.
4. **One Kin out at a time.** Since 2026-12-22 you can save up to three (Zoe:
   "only allow 3 kin saved at a time"; twelve from 2026-12-20), each named, and
   pick which one comes out (Zoe: "save kin that they can show at different
   times"). `KIN_MAX` (3) gates a new Kin; a list kept from before holds up to
   `KIN_KEEP` (12), so nobody loses one, they just can't meet another until
   they're under three. There is still nothing to collect: no locked species, no
   count of how many you have, no grind.
5. **It is a sprite, a pure function of the Kin.** The hour, the weather, the
   season and the person are laid over it, never drawn into it, as with a Mini.
6. **Kept by name, not by index.** A Mini is kept as indices and needed `namesV1`
   and `namesV2` to survive reordering. A Kin is kept as names from day one
   (`{v: 1, species: 'Dog', form: 'Corgi', coat: 'Fawn', ...}`). An unknown name
   falls back to its species' default, so lists can grow, reorder and add forms
   freely.
7. **Big animals are drawn young** (until 2026-12-21: now grown, see the top). An elephant, a bear, a brachiosaurus or a
   T. rex is a calf, a cub or a hatchling, so every Kin stays at a companion's
   scale beside a Mini (see Scale). That is the honest reason a baby elephant
   trots behind you, and it is also the cute one.
8. **A Kin is not a critter.** It is never a `critter` item and has no `fk`, so a
   tap on a Kin fox never "spots" a fox (`spot`, the animal charms).

## The architecture in one picture

```
KIN_PLANS     body plans: skeleton, poses, views, gait, follow numbers, charm crop
   └ KIN_SPECIES  each species: its plan, proportions, parts, forms, natural coats,
        │         idle flavours, sound glyph, status (Endangered and so on)
        └ forms   each form: proportion nudges, parts, its coats and patterns
kin (kept)    {v, species, form, coat, coat2, pattern, eyes, eyeC, wear, wearC, name}
kinPixels(k, pose, view)  plan rig + species parts + pattern → painter → pixCanvas
kinSpr(k, pose, flip)     cached like miniSpr (KIN_SPR, keyed kinKey + pose)
newKinAct / stepKin / kinPoseOf   its little life, the same shape as newAct/stepAct/poseOf
kinFollow     where it walks, off your Mini's breadcrumbs
kinShot / kinCharmShot    share picture and charm, like miniShot / charmShot
```

**The plan is the unit of work, not the species.** Poses, views, gait and every
microanimation are written once per plan. A new species on an existing plan is a
set of proportions and a few parts (a trunk, horns, a crest), not new frames. A
new plan is the expensive step. That is what makes thirty-plus species possible.

## The body plans

Each plan is a **parametric rig** drawn with the city's `painter` (regions, the
Minis' light, `soft` and `keep`, the dark outline from `pixCanvas`), the way
`foxPixels` and `reindeerPixels` are drawn, but posed by joints rather than
redrawn per frame. A species gives numbers (body length and depth, leg length,
neck, head size, snout, ear shape, tail) and part functions. A pose gives joint
angles.

The table is the plan as written; where each species landed is in **Every
species on the list** (as built, `bird` is Avian, the bat and the hummingbird
are `flutter`, the sea turtle floats, the axolotl floats).

| Plan | Who | Moves by | Can |
|---|---|---|---|
| `quad` | dogs, cats, big cats, bears, deer, foxes, red panda, farm animals, elephant, capybara, parasarolophus, maiasaurus, triceratops, brachiosaurus | walk, trot, bound | sit, lie, roll over, beg, dig, shake off |
| `low` | lizards, tortoise, axolotl, pangolin, crocodilians | scurry, pause, scurry | bask, tongue flick, ride a shoulder (small ones) |
| `biped` | T. rex, Utahraptor, Allosaurus, Maiasaura, penguins, shoebill stork, chickens, ducks, kakapo, monkeys (they sit upright) | step, waddle or run | hop, flap, sit back on the tail, ride a shoulder (monkey) |
| `Avian` | songbirds, parrots, mckaws, toucans, owls, crows, archeaopteryx, pteranodon, dragon (ghibli style) | hop on the ground, fly to catch up | perch on the Mini's shoulder or head, preen |
| `flutter` | butterflies, moths, bees, dragonflies, fireflies, hummingbirds | always in the air, orbiting | land on the Mini's head or hand, glow at night (firefly) |
| `crab` | crabs | sideways scuttle | wave a claw, dig into sand on the beach |
| `float` | water Kin: axolotl, sea turtle, jellyfish, seahorse, ammonite, dolphin, orca | drift beside you | swirl, bubble |

**Views.** As a Mini has three (front, from behind, turned and flipped for
left), a Kin has `front`, `back` and `side` (flipped). Walking up the screen
shows the back and down shows the front, the same as `faceFor`. Flyers add height
(`z`) with a shadow on the ground that narrows as they rise, as the city's birds
do.

**Riding.** Small Kin (`bird`, `flutter`, small `low`, the monkey) can ride on the
Mini. This needs one new thing from the Mini's art: **anchors**. `miniPixels` has
to report where the shoulder, the top of the head and the hand are in each pose,
so a rider sits on the shoulder as it bobs, turns and waves. That is the one
change the Mini code needs, and it should go in with the base model.

## Scale

A Mini is about 44 art pixels tall (the big sprite is 24 by 46). A Kin's box is
measured against that:

- **Small**, up to 14 high: butterflies, bees, songbirds, crabs, geckos,
  hedgehogs, hamsters, the axolotl, chicks.
- **Medium**, 14 to 22 high: most dogs and cats, foxes, the red panda, monkeys,
  penguins, lambs, piglets, tortoises, raptors.
- **Large (young)**, 22 to 30 high, never above the Mini's shoulder: the elephant
  calf, bear cub, fawn, foal, calf, the big cat cub, and the young of T. rex,
  triceratops and brachiosaurus.

A Kin is drawn no taller than the Mini's shoulder, so it never hides the person.
(Until 2026-12-21; the grown ones reach its head and fade in front of it.)

## Following you (`kinFollow`)

- It follows **your trail, not a straight line**: your Mini leaves breadcrumbs
  every few units, and the Kin walks them, so it never snags on a building. It
  uses the same `blocked`.
- **A loose leash.** It settles 10 to 22 units off your heel, to the side you're
  not walking toward. Past 22 it walks to catch up, past 40 it trots or bounds (a
  flyer flies). Past 120, or when it's stuck, it catches up with a sparkle in your
  colour (`drawSparkles` with your `ink`) and not a jump cut.
- **It goes where you go.** When you go into a place in Tria (a sheet over the
  city), your Kin sits on that place's teal mat and looks up at the door. When you
  come back, it's there. In a wheelchair it walks beside you, not behind.
- **Everyone's Kin** (2026-12-31, Zoe: "everyone should be able to see everyone
  elses kin if made"). Every resident who has made a Mini walks the city, with
  their Kin if one is out ("every mini should also be visible", the same day), and
  guessed Minis fill the walks up to 24 (`seedWalkers`, `walkLateHomes` for homes
  that come late). Nobody else's is seen until `kin.sql` has run; then a Kin made
  before it goes up by itself the next time its owner's city loads
  (`Store.cityHomes`). A Kin left home isn't out, so it isn't seen. It walks off the same walkers' graph, culled with `near` before its sprite is asked for
  (the rule since 2026-12-12). In Discover's card (`?watch`) your Kin follows the
  autopilot.
- **Depth.** It is an item in `depthOrder` with its own footprint, like a walker.
  A rider draws in the Mini's own item, after it.

## Its little life (`newKinAct`, `stepKin`, `kinPoseOf`)

The same shape as a Mini's: a state that ticks, a pose built from a base plus
mods (`'sit+blink+wag1'`), and nothing under Reduce Motion but standing, sitting
and blinking. Each plan writes the animations below, and each species picks
**flavours** from them (a cat kneads and grooms, a dog sniffs and play-bows, a
lizard basks, a bird preens), so species feel different without new code.

**Idle, on its own** (no tap, no Mini nearby): blink, breathe, a tail beat, an ear
flick, a look round, a sniff of the ground. It sits after a few seconds still,
lies down after about twenty and curls up asleep after about a minute (a `z`
bubble, breathing). Now and then a stretch, a yawn, a scratch, a shake.

**With its Mini, without a tap:**
- When you stop, it comes and sits by you and looks up.
- **A yawn is catching.** A Mini's `yawn` fidget sets off a Kin yawn a beat
  later, and the same goes for a stretch.
- When your Mini waves, it hops and wags. When you run, it bounds alongside.
- When your Mini is greeted (THE GREETING), the Kin perks up too. When two
  residents stop to chat (`stepChats`), their Kin meet: a sniff, a nose boop, a
  play bow, and sometimes a little chase round the pair.
- When you save in the maker or move in, it shares your sparkles.
- When you're near a wild animal (a fox, a magpie, the heron), it points, ears
  up. It never chases or startles one.

**With a tap (yours or anyone's):**
- **Pet** (a tap): it leans in, its eyes go happy, a heart bubble, a wag or a purr
  glyph. A light haptic, because you caused it.
- **More love** (a few taps close together): it rolls over for a belly rub or
  does the zoomies, at most once a while so it never becomes a button to mash.
- **Treat** (on your own Kin's card): your Mini kneels or reaches, a tiny treat
  is tossed and caught, a happy chew and crumbs. Every species has its own treat
  drawn (`TREAT_ART`, thirteen since 2027-01-01; a new species' is its `treat`, a dinosaur breed's a line in `TREAT_OF`). Unlimited, meaningless, a joy.
- **Play** (the card's second button): fetch for `quad`, a hop and chase for
  `biped`, a loop through the air for `flutter` and `bird`.
- **Chat** (its bubble): now and then it says something in its own glyph
  (`EMOTES` plus a sound glyph for each species: a bark mark, `~` for a purr, a
  note for birdsong, a chirp for a raptor). A tap on its bubble makes it say it
  again.
- **Hold** (small Kin only): your Mini picks it up, or it hops onto a shoulder.
  Tap again to set it down.
- **Someone else's Kin** can be petted, and it reacts to you. Nothing is written
  or sent, and they aren't told.

**The world, laid over** (never drawn into the sprite): asleep at night on Utah's
clock, a shake off after rain, snow dusting its back and a penguin's or husky's
joy in it, a lizard or cat lying in the sun on a sunny day.

**The action button** says Pet when your own Kin is the nearest thing.

## Making your Kin (the maker)

**The cleanup (2026-12-20).** Zoe: "retitle 'Kind' to Species. For families lets
just go with mammals, birds, reptiles, amphibians, aquatic, aviary, dinosaurs,
add whatever else but it should be that type of categorization. tap the name to
edit it. remove 'tap to pet' type eyebrow. extras dont needa be the single row
since its only got one subcategory (fix on all)", and "breeds subspecies etc dont
need to be single row either".

- **Tabs: Species, Body, Face, Extras.** The tab's key is still `kind` in code.
- **Families as a field guide has them** (`KIN_FAMILY_LIST`): Mammals, Birds,
  Reptiles, Amphibians (the axolotl), Aquatic (goldfish, jellyfish, puffer),
  Dinosaurs, Bugs (the `flutter` list's butterflies, bees, fireflies). Aviary was
  folded into Birds, the same family. **A family shows once it holds a Kin**
  (`KIN_FAMILIES` is the list filtered), so Birds, Reptiles, Dinosaurs and Bugs
  appear with their body plans. A bat is a Mammal, a hummingbird a Bird, a
  pterosaur goes under Dinosaurs with the card's note.
- **The name is tapped where it stands** under the stage (`#kmNameBox`,
  `kmNameShow`, `kmNameEdit`): it turns into a field in the same serif (16px or
  more), with the species' name ideas as chips under it; Return, a tap away or an
  idea ends it, and an empty name goes back to the first idea. No Name tab;
  its buttons moved to the foot of Extras. No "Tap to pet" line under the name
  (the stage is still a pet).
- **Rows wrap when they have the room** (`wrapLone`, `.wrap`): a pane with one
  row of pictures wraps it into a grid, in both makers (Kin's Extras, the Mini's
  Fits, any part with one shape row), and the Species tab wraps every row
  (animals, breeds; the families were a wrap of chips until they became the
  Family filter, above). Swatch rows still slide.

**The maker as it is (2026-12-20, the polish).** Zoe: "put yours up top with the
icons for easier access", "animal Genus first, then Species? or Family species?",
"remove coat wear, etc in favor of more depthful customizations like minis, I need
to be able to customize eyes and floppy ears and a silly lil tongue sticking out
and painted claws and stuff".

- **Your Kin are a strip of faces under the header** (`#kmYours`, `kmYours`): the
  one you're on ringed in `--heart`, the one out with you dotted, a + for a new one.
  There is no Yours tab. Nothing sits under Extras' grid (2026-12-23, Zoe: "this
  can go": the note on three Kin, Everyone stays home, Make it a charm and
  Remove). A Kin is removed by holding it in Your Kin.
- **The menu is Family, then Animal, then Breed** (`KIN_FAMILIES`), the families
  as the cleanup above has them; a family of one animal skips straight to its breeds.
- **Tabs, as the Mini maker's**: Species, Body, Face, Extras. **Body** is the
  coat (natural, Bright), pattern, second colour, Claws (None, Painted, Tips) with
  a Polish swatch (`KIN_POLISH`), and Body (three legs, wheels...). **Face** is
  Eyes (Dot, Sparkle, Big, Sleepy, Happy, Wink, Lashes), Eye color (`KIN_IRIS`,
  the low half of the eye), Ears (Natural is the breed's own; Pointy, Floppy,
  Round, Long, Lop, Tiny override it; One flop, "lemme just flop one ear", stands one as the breed
  has it, pointy for a breed whose ears hang, and folds the other over), Mouth (Smile, Blep, Tongue out, Grin,
  Fang), Nose (Natural, Pink, Dark, Heart) and Cheeks (Blush, Big blush,
  Freckles, None). Swimmers get eyes, eye colour and cheeks. **Extras** is what
  it wears.
- All kept by name in `cleanKin`; a Kin saved before has every new key Natural or
  its old look. A mouth pose (a yawn, a chomp, panting) wins over the chosen mouth.
  Changing animal keeps the face picks.

**The Mini maker's layout and rules, with Kin's own tabs.** At the top a switch,
**Mini · Kin**, so it is one maker you already know, reached the same ways (My
Mini, the Thrift Store) plus a tap on your own Kin's card (Edit). Your Kin is
pinned at the top drawn whole (3x on a phone), then the tabs, then THE PARTS
chips, then THE PANE, the only scroll. Colours come first as 56px swatches and
shapes as a grid of thumbnails of **your** Kin cropped to the part. Shuffle covers
this tab only and turns to Undo, Done saves, and the X asks before discarding.
Don't bring back sideways rows.

Tabs, first draft:

- **Kind**: species (grouped: Dogs, Cats, Birds, Small friends, Farm, Wild,
  Reptiles, Dinosaurs, In the air, By the water), then form.
- **Coat**: coat colour, second colour, pattern, markings. A form's natural coats
  come first.
- **Face**: eyes, eye colour, ears (where the species has a choice), and the
  form's own options (a mane, horns, a crest).
- **Wear**: collar, bandana, bow, bell, harness, each with a
  colour.
- **Name**: optional, up to 16 characters, shown on its card.

**Patterns are functions, not art**: solid, two tone, spots, stripes, tabby,
tuxedo, calico, merle, points (Siamese), brindle, rosettes, patches, piebald,
dappled. Each one tints the painter's regions by `(x, y)`, so a pattern works on
any species whose plan has those regions. A species lists the patterns it really
wears.

**Trying things on**: THE POP and THE LOOK, with Kin's reactions (`KIN_REACT`): a
new species or form is a spin in a burst of sparkles, a coat is a shake off, wear
is a look up and a happy wiggle, a name is a wag. A colour on its own is just the
sparkles.

**Fairness, Kin's version.** Animals come in every body too: a three-legged dog,
a dog in a wheel cart, a cat with one eye, a deaf (blue-eyed white) dog, an
elderly grey muzzle. These are options in **Body** (a Kin tab that comes later,
after Kind). A **service harness** (a guide dog's, a service vest) is in Wear and
is PROTECTED: Shuffle never takes it off. A Mini with a white cane is never handed
a guide dog without asking.

## The charm and sharing

- **`kinCharmShot(k)`**, after `charmShot`: the Kin's head and chest on nothing,
  cut along the plan's own crop line (a long neck is cut to the head, a flutter is
  drawn whole). It is square, 12 to the pixel, a PNG. It is asked for over THE
  BRIDGE as `{tria: charm, kin, id}` → `{cd: charm, src}` in the same `?face`
  frame.
- **Tria's side** mirrors the Mini charm: a **My Kin** tile in Charms by My Mini
  (`makeKinCharm`, `refreshKinCharm`, `tria:kin-charm:<id>`). It follows your Kin
  on the phone you made it on, is a sticker that counts toward the fifty, and is
  **earned by meeting your first Kin** (`earnKinCharm`, a New charm sheet, once a
  phone).
- **Done ends on no card** (2026-12-27, Zoe: "remove the kin customization after
  card"): the maker closes on your Kin saying hello. A Kin and its Mini together
  (`kinShot` with the Mini beside it) is the picture worth posting.

## Kept where

- **On the phone**: `home.kin` beside `home.mini` and `home.room`
  (`triacity.home.<id>`).
- **On the account**: a new `kin jsonb` column on `city_homes`, checked at 6000
  bytes or less (twelve Kin of about 170 bytes), in `supabase/kin.sql` (additive; folded into schema.sql). It
  needs `Store.kinReady`, off a probe that selects `kin` (an unknown column
  answers 42703). **Until it runs, `saveHome` must leave `kin` out of the upsert**,
  or the unknown column fails every save of the Mini too. Kin stay on the phone
  until then, and others' Kin don't show.
- **The bridge**: `init` and `homes` carry `kin` for you and each resident, and
  the game's `{cd: home}` carries it back.
- **`cleanKin(k)`**, after `cleanMini`: names in, an unknown name the species'
  default, an unknown species no Kin at all (rule 3).

## The species (the list Zoe asked for, and what to add)

Each species has its `plan`, its `size`, its forms and a **status** for the ones
that are threatened (IUCN's words: Vulnerable, Endangered, Critically
endangered). **Check each one against the IUCN Red List when that species is
built**, since these were written from memory and assessments change. The status shows as a small line on its card and in the maker, with
one sentence about it. It informs; it never guilts.

**Dogs** (`quad`): Mutt (the base model), Corgi, Shiba, Golden, Lab, Husky,
Dachshund, Poodle, Pug, Frenchie, Border collie, Pit bull, Greyhound, Chihuahua,
Bernese.
**Cats** (`quad`): Tabby, Tuxedo, Calico, Siamese, Black, Orange, Maine coon,
Sphynx, Persian, Scottish fold.
**Big cats** (`quad`, cubs): Lion, Tiger (Endangered), Snow leopard (Vulnerable),
Cheetah (Vulnerable), Amur leopard (Critically endangered), Jaguar.
**Bears** (`quad`, cubs): Brown, Black, Polar (Vulnerable), Giant panda
(Vulnerable), Sun bear.
**Deer** (`quad`, fawns): Mule deer (Utah's), Reindeer (the city's), Elk, Moose.
**Farm** (`quad` and `biped`): Piglet, Lamb, Goat kid, Calf, Foal, Alpaca, Bunny,
Chick, Duckling, Gosling.
**Elephant** (`quad`, calves): Asian (Endangered), African forest (Critically
endangered), African savanna (Endangered).
**Monkeys and apes** (`biped`, they sit upright): Capuchin, Golden lion tamarin
(Endangered), Ring-tailed lemur (Endangered), Orangutan baby (Critically
endangered), Gorilla baby (Critically endangered).
**Birds** (`bird`, `biped` for the walkers): Budgie, Cockatiel, Parrot, Crow,
Owl, Burrowing owl, Robin, Penguin (African, Critically endangered; Emperor),
Kakapo (Critically endangered, a flightless night parrot), California condor
chick (Critically endangered, flying free again over Zion).
**Reptiles and amphibians** (`low`): Gecko, Bearded dragon, Chameleon, Desert
tortoise (Utah's, Mojave; Critically endangered), Sea turtle (on land, a hatchling), Frog,
Toad, Salamander, Newt (2026-12-22), Axolotl (Critically endangered).
**Small friends** (`quad` small): Hedgehog, Hamster, Guinea pig, Ferret,
Black-footed ferret (Endangered, brought back to Utah), Utah prairie dog
(Endangered, found only in Utah), Red panda (Endangered), Pangolin (Critically
endangered, the most trafficked mammal), Capybara, Raccoon, Fox.
**By the water** (`crab`, `float` later): Crab, Hermit crab, Otter (`quad`),
Seahorse, Jellyfish, Octopus.
**In the air** (`flutter`): Monarch butterfly (Vulnerable), Blue butterfly, Moth,
Bumblebee, Dragonfly, Firefly (glows at night), Hummingbird, Bat (`bird`).
**Dinosaurs** (`biped` and `quad`, hatchlings, feathered where they were):
**Utahraptor** (Utah's state dinosaur), **Allosaurus** (Utah's state fossil),
T. rex, Velociraptor (feathered), Triceratops, Stegosaurus (found in Utah),
Ankylosaurus, Brachiosaurus, Parasaurolophus, and Pteranodon (`bird`; a flying
reptile, not a dinosaur, and the card says so).
**Mythical** (Mini City's own until 2026-12-20): a little farmbot (`bird` plan, hovering), the friendly
machines that already tend the farms, with an eye and no face.

Why these additions: Utah's own (the prairie dog, the black-footed ferret, the
desert tortoise, the burrowing owl, the condor, the Utahraptor and the
Allosaurus), because Mini City is a Utah town. Animals people love that are in
trouble (the axolotl, the kakapo, the pangolin, the red panda, the monarch, the
African penguin). And animals in every kind of body.

## The base model (the first build)

**The Mutt, on the `quad` plan.** Four legs covers the most species on the list,
and a dog has the widest range of interactions (wag, sit, beg, fetch, play bow,
roll over), so the first build proves the most architecture:

- `KIN_PLANS.quad`: the rig, the three views, walk, trot, sit, lie, sleep, roll
  over, beg, play bow, shake off, and the tail and ear mods.
- `KIN_SPECIES.Dog` with one form, Mutt: four coats, solid, two tone and patches,
  and a collar in Wear.
- `kinFollow`, `newKinAct`, `stepKin` and `kinPoseOf` with every interaction
  above (idle, with the Mini, tap, treat, chat). A tap goes through `slopHit`'s
  sibling for Kin.
- The Mini's shoulder, head and hand anchors (needed later for riders, cheapest
  to add now).
- `home.kin` on the phone and over the bridge, and `kin.sql` with
  `Store.kinReady`.
- The maker's Mini · Kin switch with the Kind, Coat and Wear tabs, `kinCharmShot`
  and the My Kin tile. Admin Dictionary entries for Kin, the Kin maker and the
  Kin charm in the same commit.

After that, each new species is proportions and parts on a plan that already
works, and each new plan (`biped` next, for the dinosaurs and penguins) is its own
step.

## Open for Zoe

- Where you first meet your Kin: the maker alone (Meet a Kin in the dock, as
  built), or also a spot in the city (the Commons' great lawn)?

Answered 2026-12-20 by the build Zoe asked for: the moodboard came (the look
above); names are kept and shown on a Kin's card; fun coats are in, as Bright
after the natural ones.
