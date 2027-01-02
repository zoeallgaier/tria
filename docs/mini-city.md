# Mini City, the Minis and their homes

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## The city is live (2027-01-02)

Zoe: "now that mini city is all freinds only, make it live so its always everyone actually on the app ... id love to see a
version of this where minis are tracked live based on actual user activity on app. the lights on and off should be within
the hour too". The street still had all of Tria walking it, at random, on or not. Now:

- **A friend is out on the street while they are on Tria, this minute** (mutual friends; `outNow`). One with no Mini yet is
  still out, as their guessed one.
- **Strangers walk too** (the same day, Zoe: "let strangers walk around so people can meet others outside"; for a few hours it
  was friends and nobody else). Whoever is not your friend is about the city whether or not they are on, as before, and a tap
  is Say hi. **Nothing says a stranger is on**: Tria never sends it, so never draw it or count it. Live strangers would also have
  been nobody: one signed in person was on in the hour it was checked.
- **Lights on is on within the hour**, in the windows, inside, and on a profile's pinned home (there, for friends; to anyone
  else they are in, as before). It was today or yesterday.
- **The bar says who is out**: "3 friends out now", friends only (`HERE`, `setTitle`). With none out it is the citizens, as it was.

**How** (`supabase/here-now.sql`, WHO IS HERE in the app). While Tria is on screen it calls `im_here` once a minute, every 20s
with the city open, and each answer is `{ now, hour }`, ids of your mutual friends. **The database keeps that rule** (both
ways friends, never a block), and never hands out a time. One row a person, written over, no history, nothing about what
anyone was doing. A poll and not a socket: the call that says you are here is the one that asks who is.

- **On is in use**: a touch, a key or a wheel in the last five minutes (`HERE_IDLE`, in a game's frame too, `hereWatch`).
  Untouched it only asks (`null`). Put away it says so at once (`hereLeave`), else the database lets go in 150 seconds.
  Never while hidden, so Background App Refresh puts nobody in the city.
- **Every answer goes to every open city** (`{tria: here}`), a visit and My Circle's card alike. `hereIn` takes it.
- **Coming on** (`arrive`): out of Mini Heights' door if you can see it, else in from the side of the screen and over to you.
  **Going off** (`leave`, `stepGoing`): a wave, and off the side. Out of sight, or under Reduce Motion, they are just gone. With
  the Say hi sheet open they stay till it closes, and a home you are in keeps its lights till you leave it (`lightsHere`).
- **They keep up with you** (`stepNear`, `NEAR_N` 4): where on the street somebody is was never said, only that they are on. So
  walk to another section and whoever is out finds their way over, one every few seconds, friends first and then strangers.
- **An older version of the app never beats**, so its person is never out; Tria opened, a post or a comment in the last hour still
  lights their window.
- **Without the SQL** (`Store.hereMissing()`, `{tria: here, off}`), signed out, or `?demo`: as it was, everyone walks.

Checked: the SQL in a real Postgres (a one way add, a stranger, a block, anon), the city in WebKit and Chromium with friends
coming and going, Reduce Motion, and the whole app signed in against a pretend Supabase. **The SQL is run** (2027-01-02, on the live database). **Not tried: two real phones.**
Not built: two people seeing each other where they really stand.

## The caches: coins hidden about the city (2027-01-02)

Zoe: "put hidden coins or caches across mini city. keep it triastyle and beautiful" (`CACHES`, `openCache`, THE CACHES in the code).
Nine, one in each part of the city and one in the Wilds, 10 coins each, each got up as a thing that belongs where it is:

| Where | What it is |
| --- | --- |
| The Shore | a bottle in the sand |
| Town Square | a loose stone, one of the square's own flags, past Mini Heights |
| Gallery Row | a pot of paint, between the Cinema and the Record Store |
| Main Street | a hollow book, top of a stack by the Library |
| The Market | a crate of oranges, between the two stores |
| The Commons | a picnic basket, on the near lawn |
| The Airfield | a lost suitcase, past the airport |
| The Wilds | a stack of stones, on the near side |
| The Void | a supply crate, on the near side |

- **The tell is the same on all nine**: Tria's three dots somewhere on it, small (they shine after dark), and a glint every five
  seconds. Nothing else gives one away: no tip, no list, no arrow, and not in the places list. **A new cache wears the dots.**
- **The button opens it** (Open, Lift, Look), or a tap, and you walk over to one side of it and it opens (`goCache`). Six coins go up in a fan, its
  gold shows a second and a half, and it stays open and empty there for good.
- **Once each, never filled again, and nobody is told how many are left** (no COUNT). The last one says it is the last.
- **No SQL**: each is a `place` in the ledger by its `ref` (`cacheshore` and so on), the kind a new part of the city is, so it pays what a
  section pays. `coins.sql` takes 24 places a person. The eight sections, the two taken out and these nine leave five: **count before adding one**, and
  never change a `ref`, or it pays again.
- **No answer from Tria in twelve seconds and it shuts again** and says so, so nothing is opened for nothing.
- Art is letters in `art`, [shut, open]: G and y are gold inside (dark once taken), H and Y gold over the rim (gone).
- **A tap on a street coin walks you to it again**: the coin's own place was written over by where it is on the screen.

Checked headless in WebKit at 390 wide: a real finger on all nine from either side, the button, day and night, Reduce Motion,
VoiceOver's buttons, and a stand-in Tria that answers and one that doesn't. **Not checked**: the real account end to end.

## The audit, 2027-01-02: looks, coins, play, and how it sits in Tria

Zoe: "do a full design and uxui audit followed by a coin audit and game mechanic audit followed by an integration audit ...
ensuring everything is cohesively cleanly simply built into the actual social app of tria". What changed, and what to keep.

- **A home that is only late is never written over** (`city.due`, `homeDue`, `takeHome`): on a phone that keeps no home, with
  the account not answered in a second, the Mini maker opened and Move in saved a new Mini over the one on the account. Now
  the city waits, Tria asks again every 4s, and the maker opens only once the account says there is none.
- **No answer is not "no coins"** (`Store.coinsMissing`, `Store.cityMissing`, `purseKept`): one dropped call hid the purse and
  every price for the whole visit. The last balance this session stands in, and it is asked again.
- **While a buy is on its way nothing can change** (`payHolds`): the makers and the bars are inert, Escape too. A slow one
  says "Couldn’t reach Tria. Try again, you won’t pay twice." A thing in the store keeps its card till it is yours.
- **Going to earn keeps what you were making** (`keepDraft`, `unmakeDraft`, `MAKING_KEY`), and it is there when you come back.
- **One thing at a time at the start**: a tip waits while a card is up, and the first Mini's charm waits for the welcome card
  and for any maker to close (`first`, `sayWelcomed`, `{cd: 'welcomed'}`).
- **A price never covers the picture**: under the name for a Kin and a Look. **A name never covers a name board**: `lab` is
  where a place's label stands (`LAB_OVER` for the two that sit high), so a new place wants one.
- **Every animal can be spotted by everyone**: under Reduce Motion the sea and the birds hold still at a moment where they
  show (`t` in `drawPodsGulls` and `drawSkyBirds`), before which seven of thirteen were never drawn. VoiceOver has a button for each
  (`ABOUT`), and a small animal takes a tap 13 points off it (`slopHit`).
- **A friend's code counts even if you found them by name first** (`takeInvite`, `renderInvite`, an account under two weeks old).
- **Free is free everywhere**: the pride bunting (`rb.pride`) has no price, and a floor you own is a balcony's deck for nothing.
- The pin is said once, by the city. Chats goes back to Mini City when the coins sheet sent you there.

## The pad and the button, inside Mini Heights (2027-01-02)

Zoe: "lets replace pin and go outside with the d pad and action button so people can interact with the invironment. the
function should still exist maybe in place of the apt or the editor or something so I cna still pin but I want controls".
The city's own pad and button, in the same places (THE PAD, INSIDE in the code).

- **Left and right walk you** (`steer`), a run at the pad's rim: round your home, through the lift's doors, into a friend's
  home from their landing (`walkIn`), and about the lobby (`stepLobby`). A slant is a walk, so only straight up or down leaves a room.
- **Up and down are the lift** (`stepLift`): a tap is the next floor, held it runs, and let go it stops at the next landing
  its way. From across a room you hurry back to it first and it waits. Under Reduce Motion it is a floor at a time, there.
- **The button says what it does** (`inTarget`): what you are beside, a Kin to Pet, Say hi, Go in at a landing, Go out in the
  lobby, Get up or Stop once you are at something, and with nothing near it is Wave. The name of what it means stands over it.
- **Everything in `USES` is usable** (`thingBy`), by you at home and by you in a friend's home while their lights are on. A seat
  with a place free is shared with whoever is on it (`goTo`'s `near`). Its word is by how it is used (`VERB_HOW`), else by what it
  is (`VERB_OF`), else Look, which gives way to anything you can do. **A new thing wants its word.**
- **Your Mini lives its own life at home until you take hold** (`takeHold`, `A.held`), and then does only what you say till
  you leave. A big Kin goes round to whichever side of you has the room.
- **In a friend's home you are `IN.call` with `why: 'walk'`** (`yours`): they go on with their day till you say hi, and after a
  hello or a treat you are not sent back to the lift, it is the pad's again. Lights off, you tiptoe, and only the Kin is up.
- **Pin is in the Home maker's foot**, beside Done, its pin alone where there is a price or no room. **Go outside** is Go out,
  the button's word in the lobby; the swipe down the lift, a tap on the lobby and the back disc are as they were.

Checked headless in WebKit, at 390 and 320 wide: every thing in `USES` used from the button, on foot and in a wheelchair (who is
offered all but the seven in `NO_CHAIR`), a real finger on the pad, and Reduce Motion.

## The order, and no italics (2027-01-02)

Zoe's order, west to east: the Shore, Town Square, Gallery Row, Main Street, the Market, the Commons, the Airfield, the Void. The Square is **Town Square** on screen since (`square` in code).

- **The list is the street**: its order is `SECTIONS`, so one never changes without the other.
- **The sea shows behind the first two sections** (`SECTIONS[1].x1`), till the hills close it off, so Town Square's west end
  looks out on it. What the seasons call wild goes by a section's
  `kind`, never its place in the row. The birds' ways over the country end at the woods, as before.
- **The Wilds are the far side of the Airfield** (Zoe, the same day: "fold the wilds into the airfield as the last part of the
  map, then put the void after"). One section, 2080 wide, with two grounds: `LANDS` is the street by what is underfoot, and
  only the ground asks it (`landAt`). Everything else asks `sectAt`, so the bar says the Airfield there and it pays no coins of its own.
  **The Wilds is a place in the list**, under the Airfield (`WILDS_AT`, Zoe: "wilds can still be on map tho"), by the tarn.
  `SECT.wilds` is still where the woods, the tarn and the animals are placed, every one of them kept. The places list sets you
  down at a section's `mid` where it has one (between the terminal and the Sunbird), else its middle.
- Kept spots have a new number again (`triacity.pos5`, the card's `flat: 4`).
- **Nothing in Mini City is italic** (Zoe: "non italics for menu and minis and eveerything"): names, cards, the list,
  the makers and tips are the same serif upright (the plates are the pixel face, upright too). So are Tria's sheet titles (`.sheet-title`) everywhere and the name
  on a neighbour's sheet (`.nb-name`). Her pick: the rest of Tria keeps its italics.

## No jelly on the makers' switch (2027-01-02)

Zoe: "no jelly animations on the mini city switcher". The icon you land on in Mini | Kin | Home no longer hops and squashes
(`tap-hop` is the tabs' only). The thumb still slides over, straight, no spring.

## Nobody crowds you when you stand still (2027-01-02)

Zoe: "fix the bug where everyone crowds you if you go idle in mini city". A walker whose next step came within 20 of you,
and nearer, waited 0.6s and asked again, so with you standing still they never went, and everybody whose way ran past you
joined them (up to twelve in five minutes).

- **Nobody waits for you to move.** They step aside and go by (`stepAside`, `ASIDE`): up or down the pavement going along the
  street, to one side on the way to a door, inside `WALK0` and `WALK1`.
- **Nobody picks beside you to stop or to chat** (`byYou`, in `roomy` and `stepChats`).
- **Stood still three seconds, they wave as they pass and keep walking.** Walk up to someone and they still stop and turn to
  you, two at a time.

## No Farms, no Red Rocks (2027-01-02)

Zoe: "remove the farms and redrocks from mini city". The street was nine sections then (their order is above). The park walks straight into the Void.

- **Gone with them**: the farmbots, the fields, the orchard and solar glass, the arch and its hoodoos, the `mesa` ramp, the
  mesas and the butte far behind. All in git before this date. A tree kind nobody plants (`fruit`, `juniper`) is kept in
  `TREE_KINDS` and never traced.
- **The hawk circles over the woods now** (past the airfield)**.** It lived only over the Red Rocks, and it is a charm and coins, so **an animal always
  needs somewhere to be found.** The starlings' and geese's ways are shorter, at the speed they flew before.
- **Coins**: what someone was paid for walking into the two is still theirs. Nothing in `coins.sql` names a section.
- **Everything past the Commons moved west**, so a kept spot has a new number (`triacity.pos`, the card's `flat`): change
  them whenever a section comes, goes or changes width.

## Full width, and drag and drop (2027-01-01)

Zoe: "make the editor vew of apt full width and imprve the drag and drop", "it looks and works great but things are sooo
small", "lets go full width on the mini heights view itself too for better results and view and stuff".

**Mini Heights is the whole screen across** on anything held upright (`homeSize`, `FULL_BW`): no wall, sky or trees down its
sides, every home from the left edge to the lift, and the roof runs off both edges. Art pixels are bigger with it
(`insidePX`): a home and its lift are about 250 of them across, never under 222. On a 393 point phone that is 1.67 points
each, it was 1.33. A screen on its side still has the tower standing in the open.

**The Home maker's stage is the whole screen across** (`hmSize`), 2 points an art pixel on a phone, so a thing is a bit over
twice the area it was. The home is never wider inside than it is in the tower; only a short phone has it smaller, to leave the
pane its room. The pane is **three across**, not four, its pictures up to 2 points a pixel too.

**A balcony is never under 59 wide** (`balcW`), what its widest things were made to, whatever the home's width. So a place across
a home goes through `acrossOf` (kept place to pixels) and `alongOf` (back), **never `iw * x / 1000` by hand**. At `ROOM_W` they
are the same thing, so no kept home moved.

**Drag and drop** (`hmTake`, `hmCarry`, `hmDrop`, `#hmHand`):

- **What you pick up goes where your finger goes.** It was clamped as it moved, so a chair stopped dead at the wall and a picture
  at the floor. Now only where it *lands* is (`hmPlace`), shown under it: its shadow, and a fainter one of it the further off you
  hold it (`hmMark`). Let go and it drops there.
- **Lined up** (`hmSnap`, `HAND_SNAP` two art pixels): the middle of the wall, over or under the middle of something, shoulder to
  shoulder, level with a picture. A tick, and a fine dotted line.
- **From the pane**: hold a picture (`HOLD_MS`, a mouse just drags) and drag it in; it rides over your finger. Let go anywhere but
  the home and it goes back. A tap still adds. A balcony thing with no balcony says it opens one, and does.
- **Off the bottom takes it out**, and the stage says so in red before you let go (`#hmSay`), then a toast says Undo puts it back.
- A drag the phone calls off, or Escape, never happened. One put back where it was is not a step for Undo.

The thing in your hand is its own element over the page, so a drag only moves it; the home is drawn again when where it would land
changes. Driven headless in WebKit, touch and mouse, with and without Reduce Motion. **How a hold feels against the pane's own
scrolling only a phone can say.**

## The buildings, redrawn, and no signs over them (2027-01-01)

Zoe: "lets remove the floating icons above buildings. now that the 2d overhaul has been done, the building designs themselves
need work. make every mini city building (minus mini heights that one is perf) better designed and cleaner, polished clearer.
remember to keep things modern contemporary but playful." What holds now:

- **Nothing floats over a building.** The round signs (`badgesNow`, `BADGE_ICONS`, `drawBadges`) are out of the code, and a
  place has no `badge` or `icon`. The building says what it is, and the button at its door says the rest.
- **One big idea each, and its name in BOLD** (`BOLD`, `bold`, a 7 by 9 face): the **Cinema** is a curtained stage with the film
  on it, a marquee and a tub of popcorn; the **Record Store** a record half out of its sleeve, its levels jumping; the **Thrift
  Store** a tee on a giant hanger; the **Furniture Store** a doll's house of five rooms, an armchair and an arc lamp on the roof;
  the **Café** a cup on a kiosk; the **Newsstand** today's paper held up; the **Town Hall** a white colonnade, a glass dome and a
  clock; the **Library** a stack of books with one open on top; the **Gallery** its rotunda beside a white wing with two
  pictures in it and shapes on its roof; the **Airport** glass under one gull wing roof. The hangar and the control tower match.
- **Drawn from the front, for the front.** Each is a function that answers a model (`cinemaO`, `recordsO` and on, listed in
  `FRONTS`), put together from one kit, `raise()`: boxes, soft boxes, discs, balls, `word`, `window`, `room`, `doors`, `awning`,
  `planter`. **The part laid last wins.** It works out its own box, so there is none to keep by hand. Under 100ms each to trace.
- **The colour rule**: white or one strong colour for the walls, one accent, the teal doors. No vines, living walls, fins or solar
  strips on these any more (`livingAt` and `strand` are the tower's).
- **What is in a shop window is real**: `room` sets `GOODS` from the Home maker behind the glass, in the colour you ask for.
- **After dark**: `^` on a material shines as its own colour (a room seen through a window), `!` is still warm glass, now
  shaded from its lamps down (`WARMS`), and `flood` lights the big idea and its name. Keep `flood` over 0.72: an overcast noon
  counts as a little dark, and a lower one would be dimmer than the day.
- **A name's foot is at 60 or higher**, so the label at the door never covers it. Only the tower still asks `LAB_OVER`.
- **What moves** (`drawAnim`): the film and the marquee's bulbs, the levels and the label, steam, the headlines (`HEADLINES`, real
  words, at most fifteen letters in the first so it fits standing still), the clock's hands and the flag. Anything laid over a lit
  part is drawn on `gctx` too, or the glow covers it. All still under Reduce Motion.
- **The Base is not one of these**: it is the game's, and the Void's (below).

## The Void (2027-01-01)

(The Red Rocks went the next day, top of this file.)

Zoe: "make the red rocks look like the acctual cyberdefense biome, darker rock bots and stuff etc. make the base look as it
is in the cuberdef game. do it good do it clean do it pretty!", then "put another area in the red rocks tho I still want
those somewhere". So CyberDefense's ground is a section of its own, **the Void** (`void`, the last one since 2027-01-02,
952 wide), and the Base moved into it. The name is ours, easy to change: `name` and `sign` on its row in `SECTIONS`.

- **It is always dark there**, whatever the hour. `voidness()` is how much of the screen is the Void, `inVoid` is that while
  the city is being drawn and 0 otherwise, and `voidLight` eases the sky, the wash and the night to the Void's own by it. The
  hour still shows a little (`VOID_SKY` has a day and a night). No sun, moon or clouds over it; rain and snow fall, none lies.
- **The colours are the game's ramps**, copied under `cd` names (`cdConc`, `cdSlab`, `cdMoss` and on, equal by hand to
  CyberDefense's `RAMP`), and they keep the game's meaning: **purple is the Base's light and power, green is Lithium, blue is a
  server's LEDs, and red is only ever a bot.** Light lies on the slabs in steps (`VLIT`), never a gradient. Something that shines
  and should keep its shading is `cdGlow(ramp, step)`; a plain `!` is one flat colour.
- **The Base is the game's** (`baseModel`, `baseGeo`, `baseAnim`), seen from the front: the geodesic radome on its drum with
  slots of light, the ops block under its set back top floor and the turning radar bar, the turfed bunker and its lit door, two
  dishes, the lattice tower and its purple beacon, the hut, a fence gone to ivy. It was the town's pearl and teal from
  2026-12-03. Still the city's own copy of a look, never shared code. It names its `boxes`: move a piece and move its box.
- **What stands round it** is `VOID_KIT` ([what, along, how deep]): two servers, a turret, missiles, a Refinery on its pool,
  Lithium, split rock, old trees. Each has a card (`KIT_AT`). Models are `VOID_MODELS`, the bots `BOT_RIGS` (below).
- **The bots** (`VBOTS`, `stepVoid`): the Megapanzer, a Drone, Runners, a Panzer, an Infiltrator and a Sniper, each on its own
  beat out of the light. One that puts a foot in it is shot at, sparks and runs. **They never come near a Mini**, nobody wins,
  nothing is counted, and under Reduce Motion they stand. Red eyes open and shut out on the crags (`FAR_EYES`).
- **The edges**: the sections either side are dimmed as you see them from the Void (`dimBeside`, `dimOff`), and the crags in
  `farTile` are drawn light enough to take `VOID_DIM`. Its ground inks are in `VOID_HARD`, so no season tints them.

### The bots, sculpted (2027-01-01)

Zoe: "redesign all the bots on mini city cyberdef to be more detailed versions of the game and make them more detailed like
minis". They were the game's own few boxes blown up, two frames each.

- **Each is a solid**, traced a pixel at a time as the sculpted Kin are (`botSolid` over `dinoSolid`, `dinoTraceSteps`), then
  painted in the game's ramps by `botPaint`: five steps of light, a bright lip on an edge, a dark line where one piece passes
  another, and the red of its own eyes on the metal round them (`lamps`).
- **Still the game's five and its boss**, told apart by outline: the Drone (visor, plated shoulders, hands), the Runner (three
  shell plates, six legs, a row of eyes), the Panzer (its core in a cage, warning stripes, road wheels), the Infiltrator
  (a stealth wedge on a red jet), the Sniper (on one knee under a mantle), the Megapanzer (toothed drum, bridge, one
  skirt plate lost). The game's second boss, the Borer, is not in the city.
- **A rig is a row in `BOT_RIGS`**, in the game's own units, posed by `A`. How it is seen is `BOT_LOOK`; `stride` is the
  ground its walk covers, so **a walk goes by distance (`b.gone`), never the clock**, and no foot slides. A tread moves one link
  over its frames: `go` is 0 to 1, or the links stand still.
- **Poses** (`botPoses`): `w0` on walking, `s0` `s1` standing, `l0` `l1` looking at you (within 74 along the street),
  `h0` hit. `s0` is made first, so there is always something to draw. Under Reduce Motion it is all there is.
- **Their shadows go on the ground layer** with everyone's. On the items layer the night wash turned them into pale bars.
- **Each has its own stretch** in `VBOTS`. Two in the same slate, one before the other, lose both outlines.

Checked headless: every pose drawn, a tap on each opens its card, a hit, Reduce Motion, and 1,250 Kin drawings the same
pixel for pixel (they share the tracer). All 56 sprites take about 0.8 s on a Mac, in slices, once, then kept. Not timed on a phone.

## The places, from the name in the bar (2027-01-01)

Zoe: "I need a way to fast travel mini city. If I tap the title of my location up top, it should drop down and show a list
of all the locations all clean", a clean hierarchy.

- **The name in the bar is a button** (`#where`, an arrow after it; at 340 wide and under the arrow stands after the line
  below). Its target is all of the pill between the back and the icons.
- **The list** (`#travel`, `openTravel`, `travelRow`) drops under the pill, as wide as it, on `--surface`. Two levels and no
  more: each section in the title face, west to east, and under it what stands in it, set in, with what it holds small at the
  end of the row. Where you are wears your band and says You're here, and the list opens scrolled to it.
- **It is read off `SECTIONS`, `PLACES`, `LOTS` and the three spots as it opens** (`spotsIn`): a new section or place is in it
  by itself, so never write one in by hand. A place by its section's own name (the Commons) is that section's row.
- **A section has a glyph, a place has none** (2027-01-02, `SPOT_ICO`, `spotIcon`, Zoe: "use tria branded icons", then "No
  emojies for recondary places"): Tria's line glyphs on the 24 grid, as the makers' tabs are, by a section's id. The Shore is a
  beach umbrella, Town Square is Mini Heights, the Void is a bot. A place's name stands under the first letter of its
  section's. A new section wants its line in `SPOT_ICO`; without one its row only keeps the space.
- **A tap sets you down there** (`travelTo`, `setDown`): at a place's door, its button lit to go in, or in the middle of a
  section, your Kin beside you, one place fading into the next. It works from inside Mini Heights and the store too, where
  your own row only puts the list away. It never opens a place for you: you land outside.
- **A tap anywhere else puts it away**, the bar's icons and the back included (they do nothing while it is down), and Escape.
  The arrows, Home and End move in it from a keyboard, and the city behind is `inert`. Only a keyboard puts focus on a row
  (`travelKeyed`); from a finger it goes to the list itself, so no row wears a ring. Nobody walks while it is down.
- `setDown` is the one way to put somebody down somewhere (`goDept`, `goStore` and this). It sorts what is still to be made by
  where you now are, so on a first visit the building you went to stands in about half a second. The sort as you walk, every
  thirty frames, had never run (`!n % 30`), and does now.
- **It is a list, not the map** (built and taken out on 2026-12-27, below).

## Coins (2027-01-01)

Zoe: "we need a point or coin system built into mini city to earn kin and mini extras, outfits, etc and especially
apartment customization. The coins should be earned by interacting with the app and others. exploring the city and
espeically just using and posting on tria and espeically espeacially sharing tria with a friend. a little healthy friction
to encourage users. this is a priority." This replaces "no prices, no coins" everywhere it was written. What to know:

- **The account keeps them**, in a ledger (`supabase/coins.sql`, `coin_ledger`): every coin in or out is a row, a balance
  is their sum, and what you own is the same table. No client writes it. Posts, comments, friendships and the rest pay by
  triggers on rows Tria already writes, and **a trigger swallows its own errors**: a fault costs ten coins, never a post.
  Run since 2027-01-01. Without it `Store.coinsReady` is false and there is no purse, no prices, everything free.
- **What pays is one function, `coin_pay()`**, and the app's list of ways to earn is read from it (`COIN_WAYS` is only the
  words). Bringing a friend is worth the most by a long way: 150 when they join, 100 more with their first post, and they get 100.
  Then a new friend 20 (each of you), a post 10 (three a day), the daily 10 on top, comments 3 (five a day), a vote or a plan
  answered 2, a chat 2 (three people a day), opening Tria 5, a CyberDefense run 5. In the city: a section walked to for the first time 10,
  an animal found 15, nine hidden caches 10 each, once (The caches, above), and six coins on the street a day at 2 (`coinSpots`, `street`).
- **What pays nothing, on purpose**: likes, being liked or commented on (a popularity score), a bare repost, coming back days in a
  row. No streaks, nothing runs out, a day off costs nothing, and **coins are never sold for money**.
- **Try everything, pay at Done** (`billOf`, `pay`). Nothing is locked or grey. A tile wears its price until it is yours, and Done says what
  it all comes to, or how many more you need and opens the ways to earn. Tria takes the coins, all or none, before anything is saved.
- **Once, for good**, in every colour and as many as you like. What you had before coins is yours (`coinKeep`, once), what you
  came into a maker with is never on the bill, and a first Mini and its furnished home are free.
- **Prices** (`priceOf`): a home's by the part a thing is (`PART_PRICE`) and how wide, more for the later ones and most for a
  design piece (`by`), so **a new row in `GOODS` has a price by itself**. Finishes are `FINISH_PRICE`, each with a few that are
  free; a few of everything is free (`FREE_GOODS`). A balcony is free, with a chair, flowers, lights and plain finishes, and
  what you dress it with has prices. A Mini's clothes are `WEAR_PRICE`, a Kin is `KIN_PRICE`, and the everyday animals are free.
- **Never for sale: anything about who someone is.** Skin, body, hair, faces, glasses, mobility and health, headwear of faith or
  culture, pride pins, a service vest. A new one of those stays out of the price lists.
- **The number lives in the city** (the purse, and the sheet it opens), never on a tab, the icon, a profile or a push. It is not
  the count the no COUNT rule refuses: it doesn't climb at you, and nothing asks for it to be cleared. Nobody sees anyone else's.
- **The bridge**: Tria sends `{tria: 'coins'}` (balance, what you own, where you've been, `news`) and `{tria: 'bought'}`; the city asks with
  `{cd: 'coins'}` (open the sheet), `buy`, `earn` and `keep`. `COIN_SVG` in app.js and `COIN_I` in the city are equal by hand.
- **Invites are how a friend counts** ([social-links.md](social-links.md), Stage 3): your link is `/i/<code>`, and the same code can be typed at sign up.


## The balcony, and things for it (2027-01-01)

Zoe: "allow an option for a quarter of the mini heights apt to be a an outdoor balconcy type section. allow customization
and add outdoor stuff". An option, so nobody has one until they ask: an untouched home is never dealt one (compared: 3,000
homes, and the pixels of 40, the same before and after). What to know:

- **A quarter of the home, at either end** (`BALC`, `balcW`, `R.out` `'l'` | `'r'` | `''`). The home is no wider: the room closes up
  into the three quarters left, and opens out again when the balcony goes (`moveYard`, `spread`). Past the wall is the real
  sky, its weather and its stars, so **nothing behind a railing is ever painted in**. A post and a glass door folded back
  (`DOOR_W`) stand where it meets the room.
- **Kept in the home's own record** as `out`, `rail`, `deck` and `shade` beside `wall` and `floor`, only when there is a
  balcony. No SQL. An older Tria ignores them and shows the home without one, and drops them if that phone saves the home.
- **Which side of the door a thing is on is only ever its `x`** (`isOut`, `sideSpan`): drag it through the door and it is out
  there. What hangs on a wall stays in, and so does anything wider than the balcony (59). A bed fits, and may be slept in.
- **Three finishes, each a rule as the walls are**: `RAILS` (18), `DECKS` (8 of their own and 13 of the floors), `OVERS` (12 and
  none). `YARD_INK` is the colour each is first put in; a colour someone picked is kept through a change of style.
- **`yard: 1`** is a thing made for out there (72 of them, 400 in all), in four parts and four departments: Patio, Garden, Fire and
  water, Rail and lights. Adding one with no balcony opens one and says so (`hmOpens`), in the maker and in the store alike.
  **`at: 'rail'`** hangs on the railing, its foot `drop` under the top of it, and is dropped with the balcony.
- **Four looks** on the end of `LOOKS_IN`: Garden terrace, Sun deck, Cookout, Under the stars (`yard` in a look). `DEALT` is still 11.
- **The maker's fifth tab** is Balcony. What was on a balcony you shut comes back with it until you leave or undo it all
  (`HX.yard`), and a side picked and picked back is just as it was (`HX.memo`).
- **After dark** the deck is darker than the room, lit from the door and by what shines out there. With the lights off it
  is the things that dim and never the sky (`yardDim`). What shines on the railing is behind what stands before it.
- **A pinned home is a little taller than a home**, and the top row of it goes on up to fill. Over a balcony that is the
  slab (`H.cap`), never what hangs there.
- In `LIVES`, `P(x, z, w, h)` hangs DOWN from `z`: an outline is one up and two longer, not one down.
- **Used like everything else** (the next section's tables): a dozen seats in `SITS`, the cedar tub and the tank pool soaked in (`steep`,
  `dip`, `HOW.soak` with their own rims), everything that grows out there watered, and a Kin at the fountain, the grasses and the stumps.

## Everything in a home is used, and stirs (2027-01-01)

Zoe: "add microanimations for everything, especially kin using kin stuff and minis using their stuff". Before this a Mini
stood in front of a dozen things with a bubble over them. Now everything is used, or stirs, or both; only a window has
nothing of its own, and the live sky goes by in it. What to know:

- **Three tables, and a thing gets a row in one of them.** `SITS` is a seat: how high it is and where along it somebody fits
  (a number faces you, `[x, 'right']` is side on). `USES` is what a Mini does with a thing, `[face, dx, bubble, how]`, its
  `how` one of `HOW` (33 of them: sit, rock, sway, soak, row, ride, climb, lift, dance, sing, strum, throw, putt, pot, water,
  sip, read, fetch, preen and so on). `KIN_USES` is where a Kin goes and what it does there, one of `KIN_HOW`. And a row in
  `LIVES` for what the thing itself does. A seat with no row is never sat in, so **a new chair wants its line in `SITS`**.
- **A `HOW` is a few lines**: given a moment, it says the pose, what is in their hands (`PROPS`), and how far up and across.
  The new pose is `sit` (and `sit+out`, legs along it), in `miniPixels`.
- **Who is ON a thing is lifted to it with a hop; who is IN a thing has its front laid over them again** (`frontOf`, cut from
  the home's own picture by `keep`): the tub's side, a bed's bolster, a hut's wall, the tunnel's cloth. Nothing is drawn twice.
- **A Mini tries everything**: the picker leaves out what they did lately (`A.past`), and only lights it up if it can be got to.
  Only what stands behind the line they walk, and every seat. To move them yourself take them off it first: `A.go = A.using =
  null` and they hop down by themselves (`A.on` runs to 0), `leaveUse(A)` and they are down at once.
- **When you go in** (`aimCall`, below): they get down and come to meet you. For a hi their Kin stays at what it is doing; come to
  see the Kin, and it hops down to you (`F.use.call`). Lights off, it is petted where it lies, and one woken for a treat or
  Play takes itself back to bed (`A.slept`). Nobody starts on anything new while you are there.
- **Fairness**: somebody in a wheelchair pulls up BESIDE a seat, gets in the tub, lifts, sings and plays everything; they are
  not sent to climb, ride, row or into the booth (`NO_CHAIR`). The guess never decides it, their own Mini does.
- **A Kin's things are all real places now**: asleep in any bed, up on the bunks, the tree and the shelves, peeking out of a
  house, through the tunnel with the cloth rising over it, running in the wheel, splashing, scratching, at the bowls and the
  fountain, batting yarn and balls, flat out on a rug, and **up on the sofa beside its Mini**. What doesn't fit is stood by
  (`by`), a big Kin is not sent up a small perch, and the float ones come down (`F.sink`, with the floor rule below it).
  **Still nothing to fill, count or keep up: a Kin needs nothing.** It is never told to; it just likes them.
- **A mirror has you in it** (`P.glass`), the fridge and the wardrobe open when you go to them, a bookshelf gives up a book, the
  jukebox lights, the gong shivers, the printer prints. In `LIVES`: `P.on` is the seconds since somebody began with it (0 for
  nobody), `P.kin` the same for a Kin, `P.dark`, and `P.gleam(T, every)`, a light that crosses it once, for a thing with
  nothing to move. `winks` places its eyes by the picture's own pixels: read them off it, never by eye.
- **At the Furniture Store** (`liveGood`) what you are near stirs, and what you stop at does what it does.
- **What it costs**: nobody is drawn twice and no home is made again for it. A frame with every home on screen repainting went
  from 3.5 to 5.7 ms in WebKit. Under Reduce Motion nobody goes anywhere and nothing stirs; asleep in the dark, a Mini is in
  bed and its Kin in its own.
- The marimba's mallets and the printer's print are the moving part and not in the picture when it lives (`less: 1`, `LESS`).


## Going in: a hi and a treat in someone else's home (2027-01-01)

Zoe: "I want mini heights microanimations for going into others apt for giving treats and saying hi etc". Until then you
never left the lift: a hi was a wave through its doors, and their Kin's treat came out of its own person's hand. Now your
Mini goes in (`IN.call`, `callOn`, `stepCall`): the doors part, you walk in, you do what you came for, you wave and go back.

- **Saying hi** (`sayHiHome`): they come a few steps to meet you (`aimCall`) and the two of you share a hello, one of
  `HELLOS`, never the last one again: a high five, a laugh, a little dance, a heart. Then Tria's sheet rises under your
  feet and you go on talking over it, in turns (`stepTalk`), until it closes (`{tria: bye}`), and you both wave.
- **The two of you stay in sight over the sheet** (`visit`'s second argument, `sheetTop`, `IN.over`): their floor comes to
  rest just above it, past the foot of the tower if it must for the lowest homes. **`sheetTop` knows the sheet's height,
  74% or 680, kept equal by hand with `.sheet-scrim--neighbour .sheet` in app.css**, whose wash is a light 13% so they show.
- **Their Kin** (`kinDo`): a tap and it runs to you and you pat it, once it is in reach (`+pat`); Treat, you carry its own treat in and
  toss it; Play, you throw a ball (`throwBall`), it does its laps with it and gives it back. It minds you while you are
  there (`leadOf`) and you stay while its card is up. A big Kin stays by its person, and you stand at its nose.
- **Lights off, you tiptoe**: only the Kin wakes, and you and it are lifted a little over the dusk
  (`overDusk`) so you can be seen.
- **It never holds you up.** A second tap on the way in is the sheet at once. A drag on the tower, or the lift sent for
  from another floor, calls it off: you hurry back and the lift waits about a third of a second. Your own Kin, asked for
  from someone else's floor, takes you home first (`goDo`, `IN.later`). Another home goes straight on to it (`next`).
- **Reduce Motion, or no Mini of your own: as it was**, the sheet or the card at once and nobody goes in.
- Nothing is sent but the hi that always was. They don't see that you came by.

**A treat is their own** (`TREAT_ART`, thirteen, `treatOf`, `TREAT_OF` for the dinosaurs by breed), held up in your hand,
caught at the mouth (`kinMouth`, and off the snout for a dinosaur, `noseOf`), its crumbs its colour. The street's treat is
the same one. **A Mini's new moves** are fields of its `act`: `hold`, `five`, `bop`, `pat`, and `hopOf` is how high it is
off the ground, its shadow left on the floor (`drawMiniAt`'s `up`).

Checked headless in WebKit on a phone, a small phone and an iPad, every way in and out above driven, with Kin from a
Hamster to a Sauropod, and the hi and the street's treat in Chromium too. How it feels under a thumb, with the real sheet over it, only a phone can say.


## Music, play and hobbies, for people 20 to 50 (2027-01-01)

Zoe: "now add more for hobbies and play etc. polish existing things. lets make sure everything (though varied) is cohesive",
"kin stuff too", "more than one lamp should be allowed. remove note chandelier", and **"less kid options audience 20-50"**.
75 more things and four more looks. What to know:

- **WHO IT IS FOR: people 20 to 50 with a place of their own.** Ask it of anything new. A card table, a hot tub, a sauna, a
  tarot table, an exercise bike, a scooter, fermenting jars, a pour-over stand, a record wall: yes. Drawn that day and taken
  out again: a dollhouse, a rocking horse, a toy train, a brick castle, a puppet theater, a tin robot, slot cars, paper
  planes, a kite, a trampoline, a claw machine, an ant farm, a chemistry set, hopscotch and toy road rugs, and the gumball
  machine from the design pieces. An arcade cabinet or a photo booth is a grown-up's fun and stays. **For your Kin may be as
  cute as it likes**: a Kin is not a grown-up.
- **Three parts where Play was one**: Play (games), Music, Hobbies. The store has a department for each.
- **Four looks**, last in `LOOKS_IN`: Music room, Game night, Workshop, Slow Sunday. `lead: 1` is a look that puts two of what it
  is about in before any shelves. Nobody's untouched home changed (compared again: 3,000).
- **`keep: 1`** is a piece dealt in its own colours though it is after nobody (the Medallion and Lattice rugs).
- **WHAT MAKES IT ONE SET**: one part of a thing in your colour and the rest in the block's own inks (BLACK, RED, YELLOW, BLUE and
  so on at the top of THE DESIGN PIECES) or wood and metal; lit from the left, a light top edge, a dark one under; one dark
  outline all round, which wants a pixel, so **nothing is drawn wider than half its `w` less one** or the line is cut. `solar`
  is the solar panels' blue and never a sun: a sun or a flame is `gold`.
- **Redrawn** to sit with the new ones: the arcade cabinet, the rocking chair (side on), the ivy, the fern, the palm (`fronds`),
  the pampas, the canopy bed, the skis. Their widths are as they were, so homes they stand in did not move.
- **As many lamps as you like.** Nothing ever stopped a second one, but with a lamp picked a tap on another took its place. A
  light now joins the ones you have (`hmMany`), and every one throws its light (it was the first five). All else still swaps.
- **`spots`** is where a person goes in a piece, as many as it has (`[[x, y, w, h]]` on its picture: Four of you, the Photo booth);
  `dressed` is the piece with them in it, one picture, used by a home, the maker and the store alike.
- **The note chandelier is gone.** A home that had one, or anything else taken out, simply has one thing less (`cleanRoom`).

## The design pieces (2027-01-01)

Zoe: "add a bunch of sick designer furniture like eames and lloyd wright and stuff. we just need more modern or eccentric
or interesting apartment options for everything". 140 more things in `GOODS` (255 in all), twelve walls, nine floors, six
curtains and seven whole looks. What to know:

- **They are one block**, THE DESIGN PIECES, after the goods there were. `goodsIn(part)` is the order of every pane and every
  department: the credited, then the rest of the new, then what was there (`EARLIER`).
- **`by` is whose it is and when** ("Charles and Ray Eames, 1956"). The store's card reads it out: "After Charles and Ray
  Eames, 1956. Take it home, it's yours." **A name says what a thing is and is never the name it is sold under** (Lounge and
  ottoman, Ball hooks, Wishbone chair). A date nobody agrees on is left off.
- **A credited piece is dealt and shown in the colours it is known by**, never the store's `SHOW` or a look's `ink`. Its
  colours are still yours to change.
- **The seven looks** are on the end of `LOOKS_IN` and first in the pane: Midcentury, Prairie, Bauhaus, Memphis, Space age,
  Gallery, Curious. **An untouched home is only ever dealt from the first eleven (`DEALT`)**, so nobody's home changed: 3,000
  were dealt before and after and compared. Keep that when adding a look.
- **A bed is built round `bedding`**, its covers never wider than 17.6 either side, or whoever sleeps in it pokes out.
- **A window's `tint` may say null** for clear glass, so a pane can have colour in only some of it (Art glass, Confetti glass).
- **Four of you** (`spots`) has your Mini in it four times, in the store too, as Your portrait now does.
- **Kin portrait finds the head** (2027-01-01, Zoe: "kin portrait is bugged on larger kin"; `kinFramed`, `kinHead`). It took the
  top middle of the picture, which on a long animal is its back (the Brachiosaurus's was empty sky). One that fits the glass
  (`glass`, 28 by 26) is in it whole; a bigger one is its head, out to the frame, found by its `KR.head` pixels, its ears or
  crest in as long as its chin is. A swimmer side on is its front end. A new Kin needs nothing. All 244 were looked at.
- **What moves** is in `LIVES` as ever: `tvLife(x, z)` is any television, `handsAt(n)` any clock. `USES` has the new things
  to go and do (the drums, the grand piano, pinball, the pizza oven).
- **In the store's Art department** a sculpture, a mobile or anything tall has a stretch of wall to itself (`alone`).

Found on the way, and both older than this: after dark a moving thing beside another rubbed itself out (`livePaint` paints
what shines apart now, `liveTop`), and tapping a look before every picture was painted left the rest blank for good (`made`).

## The flat city, audited for use and for looks (2027-01-01)

Zoe: "do a full uxui audit of the new mini city", then "perform a full visual design audit and make sure eerything is
beautiful!!!". What holds now:

**Use**
- **A name stands over what it names** (`target.lab`, `paintPrompt`), never over your head: a thing in the store, a door,
  a person, a sign. At a door it keeps clear of the building's lettering (`doorLab`); a rug's lies in front of it.
- **A card never covers what it is about** (`liftForCard`, `cardLift`): the street slides up by as much as it would hide,
  you or the thing in the store, and back as it shuts (a cut under Reduce Motion). On its side a phone puts the card
  between the pad and the button; on an iPad it is 520 wide at most.
- **The store's departments are chips under the bar** (`#depts`, `goDept`): seventeen are too far to walk as the only way. Away
  where the screen is under 480 high. The signs to the next department hang from the ceiling.
- **Take it home can be undone** there and then (`putBack`, `tookFrom`): your home goes back exactly as it was.
- **Taps**: a far one runs, a sign always runs, and one at the very side of the screen, at a section's end, walks on into
  the next. A tap on the sun or moon is the weather's card (its chip had gone, so nothing opened it).
- **The weather's card never takes the button** (`CARD_DOOR`), since it can come by itself: it was one press from asking for
  your location. With it up, or a card with no door, the button waves and puts the card away.
- **VoiceOver and a keyboard can use the city** (`#here`, `paintHere`, `#whereSay`): the street is a picture, so each
  section's doors and the ways on, and each thing in a department, are buttons, unseen until focused. The section is said aloud.
- **People keep off the doormats and off each other** (`onMat`, `roomy`), and only two at a time stop for you.

**Looks** (NO FLOURISH still holds: no benches, lamps or flowers were added to the town, only its ground, sky and light)
- **The clouds** are heaps of puffs in three tones of the hour (`cloudSpr`), lit from under at dusk. The low sun warms them,
  never the weather's wash, which turned a snow sky's brown.
- **The Shore has surf** (`drawSurf`), a wandering shoreline (`backAt`), and the moon's or the low sun's path on the water
  (`drawGlitter`). `seaEnd` is where the hills end the sea; anything drawn on the water must ask it.
- **The grass this side of the kerb** is in tufts, deeper toward you (`verge`); it was a flat green, the foot of every phone.
- **The names after dark**: a pale board is lit from behind with dark letters, a coloured one has lit letters (`!!` on a
  material, `LETTER_LIT`). **Never light letters on a pale board**: they vanish at dusk and in rain. The signposts shine, and the
  Record Store, Thrift Store and Newsstand keep their windows lit.
- **Windows come on all at once** (`smooth(0.1, 0.24, night)`), never half way: half a warm light over teal glass is green.
- **Snow** leaves the paths trodden (`TRODDEN`), the pond ice, and drifts with a shape. The night's wash has more blue in it.
- **The store** has a planted ledge over its walls (`LEDGE`) and its Lights are on. Terrazzo is round chips, at home too.

Checked headless only (both engines, 375 to 820 wide, on its side, light, dark, Reduce Motion, every weather): no frame
over 100ms at a 4x slowed CPU. VoiceOver itself, and the glass over the new art, need a phone.

## Flat, a section at a time, and the Furniture Store (2027-01-01)

Zoe: "redesign mini city wholly, lets make it 2d like mini heights, and have each side of the screen a new section of the
map, like poptropica!!! reorganize the city as needed for this redesign. also build a furniture store". Then: "reesearch
graphics mechanics and poproptica and other games as needed", and "reseaching nitrome wpuld be so slay". **This replaces
the isometric town, THE GRID and the walks below**; the buildings, the trees, the animals and the people are the same
models, seen straight on.

**The street.** The city is one long street, seen from the front, in eight sections (`SECTIONS`), west to east: the Shore,
Town Square, Gallery Row, Main Street, the Market, the Commons, the Airfield (the woods on its far side), the Void. You
walk left and right along it and a little up and down (`WALK0` to `WALK1`, the doors to the kerb). Walk off a side of the
screen and the camera slides over to the next one (`CROSS`, 0.55s, a cut under Reduce Motion) while your Mini walks on
in. Nothing loads in between. A signpost at each end names what is next (`SIGNS`); tapping it walks you there. The bar
says where you are.

- **The camera never shows two sections at once** but as it slides (`camSpan`, `camIn`, `secCam`): a dead stop at each end,
  and it looks a little ahead of the way you walk.
- **What goes where** is `at: [section, x]` on a place. A new section is a row in `SECTIONS`, with what stands in it.
- **Places are where their names say**: the Gallery, the Cinema and the Record Store on Gallery Row; the Café, Mini
  Heights, the sundial, the suggestion box and the Newsstand on the Square; the Town Hall and the Library on Main Street;
  the Thrift Store and the Furniture Store in the Market; the Base out in the Void.
- **The coordinates did not change.** Everything still carries (u, v). `onSt(x, d)` makes one from a place along the street
  and how far down it (d: 0 at the buildings' feet, more toward you, less behind), `xOf` and `dOf` read it back, `scrS` puts
  it on the screen. Walking, Kin, taps and the animals never knew.
- **The art** is the same models traced from the front (`frontSteps`), in slabs so no frame waits; Mini Heights a storey at
  a time (`towerSteps`). `renderISteps`, the isometric tracer, is kept for `gen-daily-box.js` alone.
- **The ground** is baked in tiles as you come to it (`groundTile`), and the far country is three layers behind it that
  move slower the further off they are (`farTile`, 0.12, 0.3, 0.55), by whole pixels.
- **Birds fly side on** (`BIRD_ART`, two beats each). The ones drawn from above are gone.
- **On a door's mat, the button is the door's** (`mat`), whoever is passing. Before, a passer-by could take it.
- **The street stands well clear of the buttons** (`camRest`, 2027-01-02, Zoe: "the view of mini city needs to be wholly
  bumped up, my mini is practically touching the ui buttons all the time"): the buildings' feet are 62% of the way down
  between the bar and the pad (was 74%), and the kerb, the lowest you can walk, keeps 36 points over the pad, at any zoom
  that leaves room for it. The Furniture Store stands at the same height.
- **The card on My Circle** is too shallow for the whole street, so its camera comes down it with your Mini (`camDown`).
- Where you stood is kept under its own key (`triacity.pos3`), the card's with `flat: 2`, so an old spot is never read as a new one.

**The Furniture Store** is back (it was taken out on 2026-12-12, when it opened nothing). You go in, and it is walked as
the street is, a department a section (`DEPTS`, `SHOP`): Seats, Tables, Beds, Storage, Kitchen, Play, Plants, Lights, Art,
Rugs, For your Kin. Everything in `GOODS` but the windows stands in its department, on the floor, on a shelf or on the
wall (`STOCK`), so **a new row in `GOODS` is in the store by itself**. Stand by a thing or tap it for its card: Take it
home puts it in your home as it stands, in the colour you saw (`takeGood`), and Decorate opens the Home maker with it
picked. A thing that isn't yours yet has its price on its card (Coins, above); **no stock that changes, no sales, no timers.** It keeps its lights on at night. Go out
is at its door, or back, or Escape.

**What the other games taught it.** Poptropica: a scene ends at the screen's edge, and a sign there says what is next.
Night in the Woods: its loads between areas break the walk, so ours have none. Scroll Back (Itay Keren, on side scroller
cameras): look ahead, ease, stop dead at the bounds. Slynyrd's Pixelblog 23 and Godot's parallax guide: far layers move
slower, by whole pixels. Nitrome: a thing you can learn in seconds, one thumb, a chunky cartoon pixel look.

## Mini Heights, audited (2027-01-01)

Zoe: "do a full uxui audit to ensure every single detail of mini heights is smooth clear accessible and beautiful". And
in the middle of it: "remove the share card and make tapping the apt go to the editor". What it came to:

- **Your own home is the Home maker.** A tap on it, from any floor, or on your name plate, opens the maker; there is no
  card of your own any more, so no Share there (`askHome`). Your Mini still waves and your Kin is still petted. The card
  after you save a Mini ("New look", Share) is another card and stays: it is the one way to share a Mini.
- **Tapping someone's home brings the lift to it** and scrolls only as far as keeps the home clear of the card (`visit`,
  `CARD_H`). It used to cover the home you had asked about. Inside, the card says just the room, not the building too.
- **No pills at the foot** since 2027-01-02, it is the pad and the button (at the top). **No Decorate pill** (Zoe, the same day: "remove decorate
  button"): a tap on your home, or the house in the bar, is the Home maker.
- **The square and the tower give way to each other** (`giveWay`, `.was`): the last picture of the one you left fades over
  the next. None under Reduce Motion.
- **Running the lift**, a chip beside it says who you are passing, name and room (`.prompt.ride`).
- **Alone in it**, the bar says "Just you, so far" and, once, a toast says friends move in as they make a Mini.
- **The Home maker**: a pick changes the pane in place (no rebuild, so it never jumps or loses your scroll); a colour is
  always named (`hmColorName`, it said Custom); what is picked wears a white ring with a dark edge, so it shows on any
  wall; a short phone (620 tall or less) gets smaller tiles and no hint line (still read by VoiceOver); wide and short
  (an iPad on its side in a small window) puts the home beside the pane, it used to run under it. Cmd Z is undo.
- **VoiceOver and a keyboard**: the lift is a slider over its shaft (`#liftIn`, a floor a step, "Maya, Room 2"); a plate
  says whether the lights are on, which was colour only; each thing in your home is a button in the maker (`#hmThings`,
  arrows move it once picked); what is behind a maker is `inert`; a card takes focus and gives it back; Space and Enter
  press the button that has focus, not the action button. **Only a drag or the arrow keys move a thing**, and only a tap (not a hold) is there to add one without a finger.

**A maker only ever closes through `sinkMaker`.** Saving a Mini hid it by hand, so what was behind stayed `inert` and the
city took no touch until it was opened again (found and fixed 2027-01-01).

Write a box's buttons with `lay`, which writes only what changed and keeps focus where it was. Setting `innerHTML` on the
dock or a maker's foot drops VoiceOver to the top of the page.

## The pixel face (2027-01-02)

Zoe: "lets make the room numbers and names micro font and any other mini city stuff can use that font too, but oxygen is best
for legibility so just tastefully used on display and visual in game stuff", then "same font size no pills on names and room
numbers". Micro 5, one of Tria's own Fonts, as `--font-pixel` (`'Mini Pixel'`, declared in the city's page, the same files).

- **Where**: the name plates, the name over what you are by (`.prompt`), who you pass beside the lift, your coins and the
  "+25" that lands under them. **Only what is in the picture and a word or two long.** What you read or press (buttons, cards, tips,
  toasts, prices on tiles, the makers) is Oxygen, and the titles are the title font.
- **A plate is one size, no plaque**: the name, and the room in the same ink a little lighter. Beside the lift they are white in the
  art's own dark outline, no pill.
- **Sharp**: a letter's pixel is 1/11 of Micro 5's em, at `size-adjust` 200% the font size over 5.5. Size it through `--fp`, one
  letter pixel in whole device pixels (`paintPlates` sets the plates', about one and a half art pixels, so a name of some 19 letters
  is all there), never with a font size. Regular only, no bold, no italic.
- A letter it hasn't got (an emoji, another alphabet) is Oxygen's or the phone's. Before iOS 17 (no `size-adjust`) it is half the size.

## The name plates, redrawn (2027-01-01)

Zoe: "I want a much prettier design for the name and apt labels below on both the card and the actual mini city". The
slab under each home (`SLAB`, 18 art pixels, was 15) is a beam in a breath of its person's colour, a lit top edge and a
shaded foot, slate after dark. At its end a round porch lamp, lit and haloed while they are in, grey when they aren't.
The name and the room are the pixel face, one size (above; they were the serif and an enamel plaque until 2027-01-02). `drawInside` paints
the beam and the lamp; `paintPlates` sets the type, sized by the art (`--u`, one art pixel). A
pinned home on a profile had one too, until Zoe took it off the same day ("remove this on profiles, just the apt is
enough").

## Your home, pinned to your profile (2027-01-01)

Zoe: "allow people to pin their apartments on their profiles from mini heights. make sure its a beautiful animated card
like the mini city one on circle".

- **Pin** is a pill in the Home maker's foot (at your own door until 2027-01-02; `pinHtml`, `homePin`), Pinned when it is on. The
  city only asks (`{cd: pinhome, on}`); Tria writes it (`pinHomeFromCity`) and answers `{tria: pinned, can, on}` at once
  and again once it has saved or hasn't, so the pill never says what isn't so.
- **The card** is the city's `?home` (`ONEHOME`, `storeyStart`, `stepStorey`): one storey of Mini Heights, drawn by
  `drawInside` itself with no city made, so a change to the homes is a change to the card. They wave hello once. Just the
  apartment, edge to edge: no name plate, no roof over it, up to ten art pixels of ceiling past the top of a card.
- **A tap** goes to that home in Mini Heights if it is yours or a friend's. Anyone else's isn't in your tower, so they
  wave instead (`{tria: tap}`).
- Its still is `triacity.pin.<id>` in localStorage, the last six kept. The rest is in [profiles.md](profiles.md).

## Facial hair, sixteen choices (2027-01-01)

Zoe: "add more facial hair mini options". On the end of `BEARD`: Pencil mustache, Handlebar, Horseshoe, Soul patch,
Van Dyke, Circle beard, Chin strap, Sideburns, Mutton chops, Boxed beard, Long beard. `BEARD.order` is the maker's
row, `BEARD.was` (5) keeps a guessed Mini as it was. A style with hair over the lip goes in `LIP_HAIR`, so the mouth
steps down. Each has a line in the little Mini too.

## Mini Heights is you and your friends, a storey each (2027-01-01)

Zoe: "mini heights should only include your mutual friends. the outside building height
should be accurate". Notes below that say everyone lives there, ten homes a storey, at
least three storeys, or Room 1 is Tria's first account, are history.

- **Who** (`livedIn`): you once you have a Mini, and your mutual friends who have one
  (`friend` on each of `cityInit`'s residents, `Store.friends()`). **You are at the top**
  (Zoe, the same day: "the mini heights should be the users at the top and their friends
  below"), Room 1, and your friends are below you in the order they joined Tria. It was
  everyone in that order, you among them. So everyone's tower is their own, and a room
  number is only what you see in yours.
  Everyone else walks the city, a citizen, on Tria or not (The city is live, at the top).
  Signed out there are no friends, so it is your own storey alone.
- **How tall** (`settle`): a home is a storey, outside as inside, one for each person in
  it. With nobody in yet, one dark storey.
- **Its lights**: a storey is one home, so every window of it, round the east end too, is
  its person's colour, or has its blinds down. Your heart bubble floats at your storey.
- **Any height** (`towerSteps`): up to 14 storeys it is traced whole. Past that 12 to 14
  are traced and the middle is laid in again, three storeys at a time (`TALL`, `REPEAT`,
  `towerModel`'s `every`), which comes out pixel for pixel the same as tracing it all, in
  the same time and memory at any height.
- **The view climbs it** (`clampCam`): drag up the tower as far as its roof.
- **Moving in**: only a friend new to the tower comes out of its door (`seedWalkers`).

## Inside Mini Heights, and the Home maker (2026-12-31, rebuilt 2027-01-01)

Zoe: "deep research tiny tower mechanics and create a scrollable view of everyone's
apartment in such a way similar but with mini city's existing look and feel". The
tower cut open from the front (`scene === 'inside'`, `goInside`, `drawInside`): the
roof garden, a home a storey from your own down, the lobby. In by A at
Mini Heights' door (**Go in**), a tap on the tower itself (Zoe, 2027-01-01: "just make
tapping the tower go inside no card"; `tapTower`, its card is gone), or the house in the bar; the
back disc, Escape and the lobby (below) are the city again.

**From Tiny Tower**: one named floor a storey in a side cutaway, a lift you run by hand
with someone riding in it, decor you choose (bought with coins since 2027-01-01, above). **Left out on purpose**: stock,
timers, missions, alerts. Nothing waits for you and nothing counts. Everything else is
the city's: materials, outline, hour, weather, Minis and Kin.

**The rebuild** (2027-01-01), in Zoe's words: "hide all the empty apartments, adjust
count (keep user order) so that the tower just adds and changes apt numbers as needed
but people keep apts", "larger apts, smallerish minis, can be wider", "make all decor
customizable using the existing UI for customixing kin and minis", "add full
customization for everything, wall, floor, decor, windows, placement etc", "it should
just be straight on 2d to avoid awkward stretching", "add home icon to the top bar
instead of my home and remove find someone". A balcony on every home was built and taken out
the same day ("no balcony"). Later that day she asked for one as an option, which is the one there is
(The balcony, at the top).

- **Only homes that are lived in** (`livedIn`, `settle`): you at the top, then the friends who have
  made a Mini in the order they joined Tria, numbered from 1. Someone moving in only shifts the friends who
  joined after, never you. Kept on the phone (`triacity.homed`) so it is right before the account
  answers. `resettle` keeps you beside
  who you were beside. **Two counts, two words** (Zoe, 2027-01-01: "say the full mini
  city resident count outside the building but 29 inside residents", "citizens/residents"):
  over the city it is everyone, **citizens**; inside Mini Heights it is the homes lived in,
  **residents** (`setTitle`).
- **Lights on** (Tria within the hour, since 2027-01-02): up and wandering, their Kin with them.
  **Lights off**: in bed, chin at the sheet, the duvet drawn again over them, the room
  dim, their face a little over the dusk so a sleeper of any colour can be seen.
- **It opens at your own door** (Zoe, 2027-01-01: "make the default in mini heights the
  users apartment"; `goInside`): you step out of the lift and your Kin runs over, and your
  home is the first one drawn. It was the lobby and a ride up. With no Mini yet it is the
  lobby still, and after a profile or a chat it is where you were (below).
- **The lift** (`IN.car`) follows the view and stops at the nearest landing. You ride in it
  and step out at your own home. Stop where someone is up and you wave, and they wave back,
  once a stop. Ask for them or their Kin and you go in (Going in, at the top).
- **A quick swipe on the lift is home or out** (Zoe, the same day: "make the swipe up on the
  elevator lead into the apartment and outside easier"; `liftLands`, `SWIPE`, `SWIPE_MS`), by
  its way alone, never how far it got: **up is your own home**, at the top; **down is
  outside**. It was whichever landing the car
  had reached, and the car trails the finger, so a short swipe up from the lobby counted as
  the lobby and put you out in the square. Timed by the finger's own clock (`e.timeStamp`),
  so a frame busy drawing a home can't make a swipe a drag.
- **A slow drag is any floor you like**: half a screen is the whole tower, the name you are
  passing beside it, a tick a landing, and always at least the next floor the way you went.
  Over the lobby the chip says Outside when letting go there leads out; only a drag down does.
- **Taps**: a Mini and you go in and say hi (then the city's sheet, `{cd: person, act: hi}`), a Kin and you go in and pet it,
  elsewhere in a home is who lives there and your own is the Home maker, a landing calls the lift. The names on the
  slabs are real buttons for VoiceOver (`#plates`).
- **The house in the bar** (`goMine`) goes home from anywhere, and once you are there
  opens the Home maker, as a tap on your own home does.
- **The lobby is the way out** (Zoe, 2027-01-01: "lobby should take you back outside";
  `takeOutside`): a tap on it or its landing, the lift let go there, or **Go out**,
  the button's word once you are in it. The lift goes down if it has to, your Mini
  runs to the portal, its doors open (`stepOutside`, `drawLeaving`), and you are at the
  tower's door in the square. Only scrolled down to, it waits to be asked. **Asking again on
  the way** (a tap, another swipe down) is straight out; any other drag calls it off. Reduce
  Motion goes straight out.
- **A big Kin stands beside its person** (`KIN_WIDE`, 34 wide), never over them or over
  the bed.
- It opens again where you were after a profile or a chat, for half an hour
  (`triacity.inside`, this session only). Reduce Motion arrives at once.

**A home is one record**, `home.room` (`city_homes.room`, so it needed no SQL; the app
passes everyone's with their Minis, `cityInit`):
`{ v: 2, wall: [style, colour, second], floor, cur, items: [[kind, x, y, colour, second, flipped]] }`.
x is thousandths across, so it is the same home on any phone; a colour is a hex or ''
for theirs. `cleanRoom` is the only way in and leaves out what it doesn't know. Up to
`HOME_MAX` (40) things. A v1 room (My Space's) is not read. **Nobody has to make one**: a
home nobody has touched is dealt from its resident's id (`dealRoom`), the same record,
from the first eleven looks (`LOOKS_IN`, `DEALT`), and says nothing about them.

- **The catalogue** is `GOODS`, a row a piece (`good(...)`): name, part, where it goes
  (floor, rug, wall, win, ceil), size, its two colours, its model. Walls, floors and
  curtains are pixels by rule (`WALLS`, `FLOORS`, `CURTAINS`).
- **Straight on** (`frontSpr`): nothing shows its top but the floor itself. A unit
  across is a pixel, a unit up is a pixel; depth only says what is in front.
- **The picture** (`drawHome`) is made once, a few pieces a frame (`homeShot`), in
  layers, so you and your Kin walk between what is behind you and what is before you.

**The Home maker** (`#homeMaker`, `HX`, `hm*`) is the third maker, Mini | Kin | Home in
every bar. Its flow was audited the same day ("I want a nice clean user flow with good
clean organization"), and these are the rules it came out with:

- **Tabs go from the whole to the small**: Looks, Room (Walls, Floor, Windows,
  Curtains), Furniture, Decor. The first time it opens on Looks, yours first; after that
  on the room, or where you last were. My home is the first look once you have made one,
  so trying looks on is never losing yours.
- **Two states, never both.** Nothing picked: the pane is a catalogue and a tap adds,
  one after another, with no ring on anything. A thing picked (by tapping it in the
  home): the dock is its own, name, turn, another, take out, colours, in place of the
  parts and tabs; the pane is its kind, it ringed, and a tap **swaps** it where it
  stands, in its colour (but a light, which adds: `hmMany`). The chevron, Escape, the wall or the floor goes back. Before, a
  ring meant both "in your home" and "picked".
- **A drag moves a thing, brings one in or takes one out** (Full width, and drag and drop, at the top), and never changes the pane.
- **The line under the stage says what a tap does now** (`hmHint`).
- Undo is a step a tap and keeps what was picked. Nothing is kept until Done, which sets
  you down at your own door. Lights is shown as evening.
- **The chips** of all three makers keep the one that is on in view and inside the
  gutter (`chipIn`).

### What moves (2027-01-01)

Zoe: "do a comprehensive microanimations sweep: a bunch of cute fun ones you feel
confident doing". Mini Heights, its lift and the three makers; the street was not touched.

- **The homes**: a row in `LIVES` a thing (fish swim, a fire burns, a clock's hands go, a
  lava lamp, steam over the stove, a record turning, what is hung or potted swaying).
  Painted over the kept picture ten times a second (`liveLayer`, `LIVE_FPS`), never baked
  in and never modelled again; what stands in front is cut out of the layer. `less` is the
  part a model leaves out so that it can move. A new thing that moves is a row there.
- **People use what they have** (`USES`, `ACTIVE`): someone up plays the piano, cooks, or
  sits down with the television, and a Kin runs over when you come home.
- **The lift**: doors that part, a settle as it lands, and a cheer on Done.
- **The Home maker** (`HM_FX`, `HM_WIPE`, `hmPlayFx`): a thing added drops and lands in
  dust, a swap squeezes across, a turn flips, one taken out goes in a puff, a new wall or
  floor is rolled on from the side.
- **The makers' controls** (`.pop`, `POPS`): what you tapped springs, once, under half a
  second, though its pane is painted again.
- None of it under Reduce Motion, where every picture is whole and still.

Checked headless in WebKit at four sizes, by day, dusk and night, and every flow above
driven. 41 homes scrolled end to end draw at about 19ms a frame.

## The suggestion box by the sundial (2026-12-31)

Zoe: "put the suggestion box by the sundial on the city". `suggestO`, at
`SUGGEST_AT`, on the open stone between the Café and the dial (later that day:
"put the daily suggestion box between the cafe and the sundial"; it stood before
the dial, and beside the Newsstand, its first spot, the kiosk hid it). In Tria's teal, a ? on its front, a slip in its lid.
Near it A says Suggest; that or a tap opens Suggest a daily over the city
(`{cd: go, to: suggest}`), or the daily's sheet where nobody can suggest. It has
no round sign over it: it says what it is. **The daily's face is traced from this
model** (`gen-daily-box.js` writes `icons/daily-box.png`), so run that after
changing it.

## The live card is back, with your Kin (2026-12-30)

`?watch` is My Circle's Mini City card now ([docs/moments.md](moments.md)). **Your
Kin comes along**: `keepWatch` keeps its spot too, so it is put back beside you with
no arrival sparkle, and with a Kin out your Mini stops oftener and longer
(`stepAuto`), pets it once it has settled (`A.pet`), and the two share a heart. The
card asks for homes at most every ten minutes (`cardCityAsk`); who is out and whose lights are on come with the beat (`hereBeat`).

## Edge to edge on an iPhone Duo (2026-12-29)

Zoe: "extend mini city on the closed duo to remove the white/black bar on the
side". On `#/games/triacity` the web view keeps no side inset (`bleeds`,
`clearSides` in TriaViewController, `routeWatch` hears the route), so the city
runs under the clock and camera. The page reads `safe-area-inset-left/right`:
the header's pills stop short of that column, the pad and the button stay in the
corners, and both makers, being paper, step in whole. The dock's rule is as wide
as the maker, not the window, so it never runs through the clock. CyberDefense
keeps its strip. Needs a new binary; on an older one the strip stays.

## The ten classic cuts (2026-12-31)

Zoe: "add more classic mans cus to minis". Shaved, Crew cut, Ivy League, Comb over,
Brushed back, Tapered afro, Faux hawk, Undercut, Quiff, Pompadour, for everyone,
as the barbershop's are. On the end of `HAIR`, among the short cuts in `HAIR.order`.

- Each is a `case` in `hairFront`, a line in `FADES`, its comb in `hcolOf` and its
  own touch in `tinyPixels`. The tall ones come down to the skull under a hat.
- **Shaved draws no hair at all**: `scalp` is 1 (all skin) from behind, `look`
  drops its dye, and the little Mini skips the hair. A beard keeps the hair colour.
- **Unique, and cuts people get** (Zoe, the same day: "make sure theyre all unique and
  actual haircuts people 20-50 get"). Caesar, Flat top and Spikes, up for an hour,
  were too near the French crop, High top and Blowout, or dated; Brushed back, Tapered
  afro and Faux hawk took their places in `HAIR`. Look at a new cut beside all the
  short ones, front, back and little, before keeping it.

Checked headless: all ten in six poses with every hat and dye, none threw; the 41
before them the same pixel for pixel.

## The Braided pixie (2026-12-31)

Zoe: "add a mini haircut, a kiind of pixie with dual small braids on the back
sides", then "braids closer together, use fluffy as base". The Fluffy's own
shape (the same `case` in `hairFront` and `hairBack`) and two small braids, each
with a tie. `pixieBraid` is where they hang: out from under the jaw and over the
collar from in front, side by side at the nape from behind. The plait and the tie are
coloured in `hcolOf`, so a dye keeps both. Last in `HAIR`, moved beside the
Pixie in `HAIR.order`.

## The barbershop's fourteen (2026-12-28)

Zoe: "add more trending and gen z mens haircuts to minis". Fourteen new hair
styles: Low taper, Fringe, Edgar, French crop, Blowout, Burst fade, Two block,
Side part, Slick back, Flow, 360 waves, Twists, Short locs, High top. They are
for everyone, like every piece, so nothing in the maker says men's.

- **Kept on the end of `HAIR`** (a Mini keeps indices). `HAIR.order` is the
  maker's row, the short cuts together and first; `HAIR.was` (26) holds a
  guessed Mini to the hair it always had. A picture grid follows `rowOf` now,
  as the colour rows do, so any shape list may have an `order`.
- **`FADES` and `scalp`** are every fade: the row it starts at, how much skin
  shows there, and how much more each row down. A new faded cut is a line there.
- Drawn in `hairFront` and `hairBack`, and in the little Mini's hair
  (`tinyPixels`). Twists and Short locs are roped, 360 waves are rings, Slick
  back is combed (`hcolOf`). A tall top comes down to the skull under a hat.

Checked headless: every style in six poses with every hat and dye, none threw;
the 26 before them the same pixel for pixel.

## The pill header (2026-12-28)

**One pill since 2027-01-01** (Zoe: "make the mini city and top icons one large pill
instead of 2"): the crumb and `.tops` share one glass capsule the width of the bar
(`.full`, once you have a Mini; before that there are no icons and it is only as wide as
its words). Nothing in it moved. Below, two.

Zoe: "lets go back to the pill headers for mini city". The city's bar has no
band, so the city runs to the top of the screen, and it is two glass capsules,
52 tall. On the left the crumb: the back as a soft round inset, the name in the
title face over the residents. On the right `.tops`: My Mini and My Kin. The two
icons still sit exactly where the makers' Mini | Kin switch has them (Zoe,
2026-12-27: "put the icons in the same place as they are on the switcher on the
editor interfaces"): the bar is the makers' 66 under the notch, and `.tops` is
`.mk-seg`'s box. The makers' bars, on paper, keep their band.

For a day (2026-12-27) the city wore Tria's regular header instead, a blurred
band with a hairline and plain icons on it, and before that these same capsules
(THE CRUMB, 2026-12-12).

## The zoom, and no map (2026-12-27)

The city zooms out to one art pixel a device pixel (`NMIN` is 1; Zoe: "lemme zoom
out way more on mini city"): four times further out than the standard view on a 3x
phone, three times on a 2x iPad. Art pixels are whole device pixels, so on a phone
the steps out are 4, 3, 2, 1. It still opens at the standard view (`CITY` in
`layout`, 1.2 points an art pixel or more). Earlier the same day the standard view
was the furthest out ("now we can cap the zoom out a bit lower").

That cap came with a full screen map of the town (a Map icon beside My Mini and My
Kin), built and taken out the same day (Zoe: "remove the map. I dont think its
needed"). Don't bring it back. The code is in f86fbe5.

## One palette, both makers (2026-12-22)

Zoe: "take the largest mini or kin color palette, expand on it with new colors,
then give everything the same palette so everything has options and it
consistent". The largest was the clothes' (`CLOTH`, 24). It is now `PALETTE`,
42 colours in hue order: Cloud, Cream, Heather, Grey, Charcoal, Black; Khaki,
Camel, Mocha, Brown; Peach, Coral, Red, Cherry, Burgundy; Tangerine, Marigold,
Rust; Lemon, Butter, Gold; Lime, Mint, Sage, Green, Olive, Forest; Tria, Teal,
Sky, Denim, Ocean, Cobalt, Navy; Lavender, Lilac, Violet, Plum; Blush, Pink,
Bubblegum, Magenta. New: Grey, Khaki, Camel, Peach, Coral, Red, Tangerine,
Lemon, Gold, Mint, Green, Teal, Cobalt, Lavender, Violet, Blush, Bubblegum,
Magenta.

Every colour row is a part's OWN shades first, then the palette in that order:
hair (its naturals Ink to Silver, Butter its own blonde), eyes (the eight
naturals), bottoms (the four washes), shoes (White, Silver), hearing aids
(Beige, Silver, Purple); clothes, layer, hat and the Kin's wear are the palette
alone. On a Kin: coats are the animal's own then the palette (`KIN_FUN` is
`PALETTE`; it was six brights), polish is White then the palette, eye colour
Natural and Blue then the palette. **Skin and Metal keep their own lists** (a
tone, a material).

**A name is one colour everywhere**: a palette name in any list wears the
palette's hex, so a few saved picks shift a shade (hair's Bubblegum is hotter,
the Tria bottoms the brand teal, not the deeper one, a Kin's Cherry polish the
clothes' Cherry). An own shade within reach of a palette colour (`palNear`,
under 20 in RGB) stands for it, so no row holds two of one colour; a Kin's coat
row hides a bright near the animal's own, unless it is the one worn.

**A Mini keeps indices**, so `paletted(legacy, keep)` leaves every list's
colours where they were and puts the palette's others on the end; `.order` is
the row (`rowOf`, `swatchesHtml`), `.was` the old length. `seededMini` picks
inside `.was`, so nobody's guessed Mini changed. An older build reading a new
index falls back to the seed's colour, as `cleanMini` always has. Kin are kept
by name, so their lists are simply the row (`palRow`).

Checked headless in WebKit: v3 indices come back as the same names, every
colour of every Mini list and every palette colour on a Kin's coat, eyes,
polish and wear drawn without a throw, and both makers' rows in order.

## The makers' tabs are icons, in the foot (2026-12-22)

Zoe: "use tastefull on brand icons for these on the mini customizaer", then "put
it in the footer with the other buttons. give kin that treatment too". Both
makers' tabs are a row of line glyphs in the foot, over Done (and Outfits or
Your Kin), on the foot's paper with one rule above the two (`.mk-tabs` sits
just before `.mk-foot`, out of the scroll). The one you're on is in ink on a
pill washed in your band, as a part chip is; no underline. Each keeps its name
as its `aria-label`, and Kin's "Next: Breed" still reads the names.

**The part chips are in the foot too** (2026-12-22, Zoe: "put filters (skin
build height etcetc) under too"): Skin, Build, Height and the rest sit over the
tabs, the two in one `.mk-dock` over the buttons, one rule above it all. The
pane is all that scrolls. Mini tabs run Body, Face, Hair, Clothes, Extras; Fits is a
part of Clothes, the chip after Shoes and Socks (2026-12-23, was its own tab,
Zoe: "it can be folded into the clothe as another pill after shoes"). An edit
opens on it until you go elsewhere.

**The colours are rows that slide, in the dock too** (2026-12-22, Zoe: "colors
too, make colors a slider row instead of the dropdown everywhere"): every colour
that was a picker pill raising the colour sheet (Top color, Hair color, a Kin's
Coat, Eye color, Polish, Wear color) is a row at the dock's top (`crHtml`,
`mkColsHtml`, `kmColHtml`, `#mkCols`, `#kmCols`): the label small over the
pick's name at its start, then 44px swatches sliding, the far edge faded, each
row kept where it was slid to across a pick (`paintCols`, `rowsAt`). A Kin's
sets run on in one row with a gap. A part that is only colours (Skin, Metal, a
one-pattern coat) keeps its open grid in the pane. The colour sheet and
`pickHtml` are gone; Outfits and Your Kin still rise as sheets.

- Mini (`TAB_ICO`): Body a bust, Face a face, Hair long hair, Clothes a tee, Extras a bow (was a
  sparkle till 2026-12-23).
- Kin (`KM_TAB_ICO`, its own set since 2026-12-23, Zoe: "give the kin
  customizer new icons that are sensible and clear and unique and branded"):
  Species your family's glyph, Breed two eared heads, Body a cat sitting side
  on, Face a critter's face, Extras the Mini's bow. The Mythical glyph is a hatching egg.
  The paw stays Your Kin's.

## The makers, one grammar (2026-12-20)

The Mini maker and the Kin maker were redesigned as one (Zoe: "Mini and Kin
customization is messy and convuluted ... fully redesign the selectors"): the
bar's Mini | Kin switch, colours as a pill that raises a named colour sheet (a
sliding row in the dock since 2026-12-22),
every grid wrapped (no sideways rows), hold to see before. The research, the
audit and the names are in [kin.md](kin.md), **The makers, one grammar**. The
Mini maker's sections below are history where they speak of sideways rows,
colours over shapes and the bar's Kin disc.

## Kin, your Mini's companion (2026-12-20)

Kin walk with their Minis in the city: they are items of kind `'kin'` in
`depthOrder` (their footprint `boxOf`, a tap `tapKin` in `hitAt`), stepped after
the player (`stepKins` in `frame()`), drawn with their shadow and bubble
(`drawKinShadow`, `drawKinOver`). A resident's Kin comes in on `init` and
`homes` as `r.kin`. The Mini maker's corner switches to the Kin maker. All of it
is in [kin.md](kin.md).

## Spotting an animal (2026-12-20)

Every animal is tappable and a tap spots it (`spot`, `{cd: found, kind}`;
Tria's `foundAnimal` keeps it and raises its charm, docs/profiles.md). On the
board a critter carries `fk`; the swimmers (`drawSwim`'s `kind`) and the birds
overhead leave a box as they are drawn (`spotBox`, `SPOTS`, fresh each frame).
A tap tries the birds first, then the board, then the sea where nothing else
was hit, each a finger's width round (`spotAt`). Once a visit (`spottedNow`).
The critter still starts and you still walk there.

## Mini City (was Tria City), the Minis and their homes (2026-11-28)

**THE BEACH, ONE SHORE (2026-12-20)** (Zoe: "clean up and smoothen the beach transition on mini city. can be longer
a bit"). It was ruled bands: foam, wet sand cut off at v 10, dry sand, the lawn straight across at `SHORE` with sage
blots along it, and past the town's edge the lawn ran down to the foam (the `u < 0` grass fallback caught it before
the beach; the wilds' own shore in `wildGround` was narrower and almost never reached). Now `beachAt`, drawn in
`groundAt` before the wilds for the whole north shore (the creek's mouth still cuts it, farms win over it): foam,
a lace of swash, wet sand drying into dry in a grain over about ten units, then the dunes, sage tufts coming in 26
units in front of `beachEdge` (a line wandering round `SHORE - 3`) and the inland ground (lawn, farm or the wilds'
floor, a `null` falls through to it) taking over by 22 behind it; about 46 units of change where it was 12. The
wilds' floor now reaches the sea under it (`wildAt` from `v < 0`), and wild trees keep off the sand and dunes
(`beachEdge + 14`). Same colours as before, so the seasons and the snow read it as they did.

**THE GHOST CLICK AND A FINGER'S WIDTH (2026-12-20)** (Zoe: "going into places on mini city is OFTEN met with
mistaps or registers as a double tap or something. major issue"). Three causes. (1) The board acts on `pointerup`,
A on its `pointerdown`, and in Tria what they open (a place's feed, the daily, a neighbour, the Base) is a sheet in
the PAGE over the frame, up before iOS sends the touch's own click; that click hit-tests the point fresh and landed on
the sheet's dim (closing it) or a card in it (opening a post). The board, the pad and A now cancel `touchend`, so no
click follows; nothing in the city listens for one. (2) A tree or decor in front of a place stopped the tap and walked
you to it; they are see-through now (`hitAt`). (3) A tap a few pixels off a place, a home or a Mini walked
you; a miss is tried again at eight points 9 CSS px round (`slopHit`, places and Minis only, never a critter or you).
Also a primary `pointerdown` clears `pts`, so a lift the frame never heard can't make the next tap a pinch. Headless
WebKit at iPhone size: a tap, a tap through a tree and a near miss each open the Cinema. Desktop WebKit sends no click
after a touch at all, so (1) is only provable on a phone.

**THE UNDERSTORY, REDRAWN (2026-12-20)** (Zoe, over shots of a winter berry bush and a winter fern: "these need
to go ... audit and redesign smaller bushes and stuff. trees are good as is"). What was wrong: a shrub was one lumpy
dome on the ground (`shrub`), so at its few pixels it read as a pebble; a berry bush and a fern were `keep` in
`DECID`, so in winter the bush was one crimson lump and the fern a rust brown spider (which read as a stump). Now
the sagebrush, rabbitbrush and berry bushes are `bushO`: a few small clumps on a ring round a top one, each on its
own stem out of one root, shaded by the light and dark where a clump turns from the camera, so a line of shade
parts them; `fruit` hangs on the sunny sides (`berry` red, `ember@3`; `berry_1` a serviceberry's dark blue,
`lupin@1`), `tuft` is rabbitbrush's gold tips. All smaller (box r 9 to 10, was 14 to 18). `berry` left `DECID`:
evergreen, its berries on it through the snow. `fern` has no `keep`: it turns rust in autumn and dies back over
winter (a fern stands only while `hash(u, v, 911)` is under its own `leaf`), and its fronds are fewer with narrower
leaflets further apart. **The stump is gone** (`stumpO` deleted; its share of a clearing is a boulder's); the logs
stay. The boulders are smaller (r 8 and 11, were 12 and 17). Trees untouched. `shrub` stays for My Space's lot.

**THE PARK'S TREES (2026-12-20)** (Zoe: "make the parks trees smaller but not the xmas tree"). Every tree kind is
grown twice: full size, and the park's, `kind_s` (`kind_s_1` and on for its variants), at `PARK_G` (0.68) of its
size. `grow` scales a kind's height, crown, trunk (never under 1.5), fork, lean and a conifer's base and bare
trunk, so it is REGROWN at the smaller size, its leaves keeping their grain, never a shrunk sprite. Everything the
Commons plants (its ring, the willows by the lake, its woods) goes through `park`, which plants `parkSize` of the
kind it picked; a small tree's trunk is a solid at `PARK_G` of its kind's. The square's
aspens, the plots' entry trees and gardens, the tower's back garden and the wilds stay full size. Only the kinds
the park plants are traced (a plant is only queued where something stands).

**THE GRID (2026-12-20)** (Zoe: "clean up and redesign the map of mini city. For starters research solarpunk pixel
art and pixel architecture. The land between the city and the wilderness should and can be smoother, mini city is
integrated into the environment", "center the daily and park entrance and everything and make the walkway with the
sundial larger. make sure newstand and coffee shop are aligned properly too. The city should operate on a grid
system", "I want larger more detailed and futuristic buildings. Move the windmills to the airport and use that space
to make the buildings bigger", "flip the park so the christmas tree is closer to mini city and the fountain is at the
other end", "Do a sweep and fix any visual oddities as well", then "id also like to see more front lawnish entrance
for reach building centered in its plot"). Written at THE GRID in THE TOWN PLAN. Everything below about where
things stand (the Wind Meadow north west, THE LANE, THE MOWN WAY, the hedge, the farm by the beach, the plan's
numbers) is **history**.
- **One module, one axis.** `GRID` is `WALK_W` (40): every walk, plot edge and building front lands on it. The world
  is 1320 wide, `AXIS` 660. On the axis, north to south: Mini Heights' portal, the sundial, the Commons' north gate,
  the great lawn, the lake, the fountain, the south gate, Airport Road (`AIRRD`, now on the
  axis) and the terminal's forecourt.
- **The square** (`PLAZA`) is 680 by 240 (was 760 by 170 but shallow), the sundial ringed in its middle; the Café
  and the Newsstand are one size (96 by 58) and mirror each other across the axis at `AXIS ∓ CYL_X`, under the
  tower's two turrets. An aspen stands at each of the square's four inner corners.
- **Plots** (`plot: [row, west]`, `plotOf`): two columns of blocks either side of the Commons, three rows: Main
  Street's (the Town Hall north west, the Library north east, where the wind meadow and a farm were), the frame's
  (Gallery, Cinema) and Park South's (Thrift Store, Record Store). Each building stands in the middle of its plot
  (`P.fv` worked out from the plot and its depth, `depthOf`), with **a front lawn and an entry path** (`ENTRIES`, a
  walk 28 wide from the door to the plot's walk, with a spur in `ROUTES`), a slim aspen either side where the path
  meets the walk (52 out, clear of the name and the door), and a back garden of three trees when there's room.
- **Bigger, more detailed, more future.** Town Hall 216 by 116 by 116 with a planted mid floor ledge; Library four
  tiers to 150, its top a glass reading pavilion; the Gallery five stepped glass bands with light lines under each lip,
  a dome, and a glass bridge to a two storey wing; the Cinema's screen 116 by 42; every pod building (`podModel`) gets
  storeys every 32, solar fins on odd floors and planted ledges. Mini Heights is unchanged (the rail's art draws it).
- **The windmills are at the airport**: six turbines on the axis' grid in a meadow south of the runway (`WIND_V`,
  `WINDF`, a mown service track under them), the airfield shifted east by `AX` (97), the control tower with it.
- **The park is flipped**: the great lawn by the north gate, nearest the town; the lake
  (`PC`), its jetty and rowboat mirrored; the fountain by the south gate. Two gates, both on the axis (`GATES`). No
  woodland tree stands within 145 of the lawn's middle, so it reads clear. (A Christmas tree stood there in season,
  with charms people hung on it, 2026-12-19 to 2026-12-25; Zoe: "remove the mini city christmas tree".)
- **THE EDGE**: no hedge and no straight line. `wildAt` is a ragged noise edge (`outBy`, `wildK`) the woods fade in
  over 16 to 170, with a fringe of food forest (fruit trees and berries) where town meets wild, as solarpunk's
  ecotones and greenbelts do. Farms: north west and north east of the square by the shore, and one between the
  apron and the Base.
- **The sweep**: shot headless in WebKit at 390 by 844 at every place, by day and at 21:00. The walk graph is one
  piece (72 points, all reachable; the ends are doors).
- **Research**: Architizer's "Solarpunk Architecture and the Built Future", My Modern Met's "What Is Solarpunk",
  Dialogue Earth's "Solarpunk visions", the UN Decade on Restoration (terraced planted floors, solar, biophilic
  fronts, food forests at the edges); Slynyrd's Pixelblog 41 (isometric) and 14 (cityscapes), Envato Tuts+'s
  isometric apartment and office building tutorials (build to a module, floor height matched to the figure, true
  2:1 lines, reuse with variation).

**NO SANTA HAT (2026-12-28)** (Zoe: "remove santa hat from kin and minis"). It was `HAT`'s last option from
2026-12-19. A Mini keeps indices, so its place (14) stays, named Retired: `HAT.gone` lists it, `HAT.order` leaves it
out of the maker's row, and `keptIx` reads a Mini or a saved outfit still wearing it as None. The next hat goes on
the end, after it. Do the same for any option taken out. The Santa hat charm left too, on 2026-12-30.

**THE LIVE CHARM (2026-12-30)**: `?live` is one Mini's bust or one Kin on a clear canvas, for the charm on a held up
face in Tria (docs/profiles.md). In: `{tria: live, src, mini, kins, sure, mine, id}`, then `{tria: tap}`; out:
`{cd: live, who: mini | kin | '', name}` and the city's haptics. It runs `stepAct`, `poseOf`, `stepKinF` and `tapKin`
as they are, so a new pose or reaction shows there by itself. `charmSpr` is the bust in any pose.

**YOUR MINI AS A CHARM (2026-12-19)** (Zoe: "make it so I can make my mini a charm"). `charmShot(m)`: the big Mini's
raw pixels cut at body row 18 (plus the seat for a chair), the shoulders' last two rows rounded off, then `pixCanvas`
outlines the cut edge like the rest; square, bust at the foot, 12 to the pixel, a transparent PNG. **The bust, not
the whole Mini**: the whole Mini standing (head to shoes, one scale for all) was tried on 2026-12-20 (Zoe: "the full
mini") and put back the same day (Zoe: "ok fine use the bust"), since at a byline's 27px a whole Mini is a few
pixels wide and its face is lost. Tria's `MINI_CHARM_DRAWN` ('bust') redraws a whole Mini charm at the next Mini saved. Asked over THE
BRIDGE as `{tria: charm, mini, id}` → `{cd: charm, src}`, in a `?face` frame out of sight. Tria's side is in
[profiles.md](profiles.md).

**THE MAKER, AUDITED (2026-12-19)** (Zoe: "audit mini city and check for any UXUI issues especially with the mini
customization"). Driven headless in WebKit at 390, 375, 320 and 1024 wide, every tab and part. Fixed: an option's
name takes two lines, never an ellipsis ("Prosthetic a…", "Running bla…", "Limb differe…"), the pictures of a row
lined up at the top (`.opt` `flex-start`). A layer drew over every top's picture, so the tops looked alike: the Top
part's pictures leave the layer off (`TOP_KEYS`) and say "Shown without your cardigan, which goes over it.", as hair
under a hijab already did. A belt shows only when the top stops at the waist (`hemOf`, now one rule for the drawing
and the maker; any layer over anything but a tee lengthens the top a row), so on a cami under a cardigan Belt, Brown
belt and Studded changed nothing: the Belt part says "Your top covers your waist, so only a wallet chain shows."
(Overalls: "Overalls have no belt, so only a wallet chain shows."), and a hidden belt no longer brings up Metal
(`beltHidden`, `chainOnly`). Face's Marks part was headed "Skin" (Body's colour); it says Marks. A first Mini made and
closed by the X was lost without a word: every close with changes asks (`savedKey` is the starter's on a first
run). A pick made while it asks is keeping on editing, so Done comes back (`changed`). Escape is the X
(`leaveMaker`). Left for Zoe: colours over shapes buries the shapes (Top's 24 swatches are four rows, Hair's 18 three;
on an iPhone SE, Hair shows no style until you scroll), and wrist, pin and ear options are a few pixels on the torso
and head crops.

**THE EXTRAS, FIXED AND REDRAWN (2026-12-16)** (Zoe: "fix and redesign all mini extras"). Every option of the maker's
Extras tab was drawn on three Minis, big and in the city, and gridded up close; what was wrong, and what each is now
(all in `miniPixels`, the city's chibi in `tinyPixels`). **Headwear**: a cap's brim was flush with a crown wider than the
head and one pixel longer on the left, so it read as a mushroom; now the crown is the head's width with a button and
seams, the brim a pixel wider than the head both sides, lit on top, shadowed under. Backwards lost the fin it had up on
the right and shows the snapback's arch with the hair through it. The headwrap and turban were ellipses wider than the
head floating over a bare forehead; they sit on the head now, down to the brow and the temples (the wrap piled up with
a twist at the front, the turban's front edge dipping to a point with its layers running up and out). The durag's one
tail beside the right ear (it read as a flap) is gone; its ties cross the forehead. The hijab frames the face in an
oval, not a box with a light rim. Headphones' band rides the top of whatever is under it (an afro, a bun) by reading
the drawn head (`crownAt`); ear defenders are deeper all round. From behind, a covered head is painted in the
headwear's own region (no ring where the face was), a cap's logo turns to its colour and a hijab covers the chin.
**Glasses** all rim the same box round each eye and no white glint sits on a pupil: Round thin wire in your metal,
Square thick black with the bar out to the temples, Slim a dark brow bar over a wire lower rim, Cat eye tortoiseshell
flicked up, Shades dark glass with a glint, Tinted a rose wash over the eye (it tinted nothing before). **Ears**: a hoop
is a ring with its hole, huggies hug the lobe, stacked climb the rim, dangles drop to a pearl; nothing is drawn over a
headphone's cup. **Face jewelry** is drawn after the facial hair and the fringe, as a 'mark' so a turn carries it: the
septum ring hangs in a row of its own (the mouth steps down, as under a mustache; it had read as teeth), the nose ring
loops off the nostril clear of a smile, the bindi sits on the first row of skin between the brows (any fringe hid it).
**Neck**: a chain is one clean line (it was every other pixel light and dark), a cross is centred, pearls a strand, a
choker a velvet band with a charm, a bow a bow. **Wrist**: a bracelet stands a pixel proud of the wrist; bangles wear
the middle tones (silver's lightest made a white block); rings in the middle tone on both hands. **Belt**: the wallet
chain loops down the thigh instead of out into the air. **Carry**: a film camera with a lens (was a grey brick), a
phone in a lilac case (was black on black), a bear with ears and a snout (was a box with a brow), a pop-it (was four
dots), the board in the hand (it hung a column off it); what reaches four columns out slides in on a broad build so
nothing is cut at the sprite's edge. **Metal** now shows for any belt (every one has a buckle; it showed only for
Studded and the chain) and not for a bindi, pearls, a bow, beads or a sweatband (`wearsMetal`). Pride pins are
another session's (2026-12-16) and were left as they were.

**SHARE YOUR MINI (2026-12-15)** (Zoe: "cleanly add a way to post or share a mini after any customization or add
to profile"). Every save in the maker that changed something (and a first Move in) ends on a card over the pad
(`saveMaker`, `showCard(…, quiet)`: the save already buzzed), "New look" (or "Welcome home" with where you live, in
place of that toast), its one button Share (your own Mini's card had Share too until 2027-01-01, when Zoe took that
card out). Only in Tria,
signed in, moved in, never in Discover's watching card (`canShareMini`). Share (`follow('go:share')`, `shareMini`)
hands Tria `{cd: mini, full, mini}`: `full` is `miniShot`, the big Mini in `wave+happy`, trimmed to its ink, at 1x.
Tria's sheet is `openMiniShare` on `sendPictureSheet` (the charm's Send sheet made one for any picture, rows first as
the circle invite's): Post (`paperCard(full, {crisp})`, the Mini a whole number of times its size on your paper,
1080 square, into the composer through `pendingStill` and `frame.take`), More ways to share (`sharePictureOut`), then
friends ticked and sent as DMs, "My Mini, from Mini City." A charm of your Mini was weighed and left out: the face
already is the Mini.

**THE FRAME, redrawn (2026-12-12)** (Zoe: "remove the furniture store, push the library and thrift store down
and put the town hall where the library is currently", "resize the town hall and redesign as needed for the new plot
it sits on", "swap town hall and the gallery museum", "smaller town hall still a bit", "swap gallery and library").
Up the park's west side, top down: the Library (`BLOCK_W`, fv 676), the Gallery (`BLOCK_W + 5`, 866, its rotunda now
on the park side), the Thrift Store (1036). Up the east: the Town Hall (`BLOCK_E`, 676), the Cinema, the Record Store.
`PLACES` lists each side in v order; the outer walks' routes read `FRAME` in that order. The Furniture Store is gone
from `PLACES` (its `LOOKS` entry is still in the file, unreachable). The hall on its frame block (210 between the
avenue and the outer walk) is 172 by 92 (it was 216 by 84 on the square), its roof's solar strips start clear of the
drum (`HALL_DR + 8`). **Set back off its walk (2026-12-12)** (Zoe: "fix the positioning of the town hall with the
street"): its steps and colonnade stand 24 out from its front, which put them on its own walk, so the hall stands
at fv 652 with `apron: 24`, and `frontV(P)` (fv plus apron) is where its walk, door mat, walker route, gardens and
tap spot start: still 676, level with the Library's. Its colonnade is solid to fv + 10. Its old spot beside Mini Heights on the square is open lawn; the square's and Main Street's
walker routes no longer stop at it. THE LANE keeps its name and place.

**A PLACE'S FEED is Tria's sheet over the city too (2026-12-12)** (Zoe: "can you give the feeds for locations that
treatment too? like tapping the cinema just brings up a menu style card of the feed instead of the ask to go"). In
Tria, a place whose buttons include a post list (`FEEDS`, kept equal to app.js's `CITY_LISTS` keys) no longer shows
its card: a tap on it, or the action button at its door (`enter`), sends `{cd: place, name, sub, go}` (and
`keepPos`), and app.js's `openPlaceSheet` raises THE STANDARD SHEET at the hi sheet's height
(`sheet-scrim--place`): the place's name as the title, its line under it, a pill per list where it holds two
(`.pl-list`, the Record Store's Music and Podcasts), then the posts as feed cards (`syncCards`, the same set as
`#/city/<key>`, newest first, `PLACE_SHEET_MAX` 30, See all past that), and a page of its own (the Town Hall's
Circles) as a pill at the foot. A card's comments go to the post's page from inside a sheet (`asSheet` keeps the
link while `sheetOpen`). The Thrift Store and the sundial keep their cards and doors. Outside Tria every
place keeps its card. **The same day** (Zoe: "cyberdefense can just bring up its menu remove the initial one. make
sure all eyebrow text for each place is ubersimple and clear as to what the feed is. as little words as needed"):
in Tria a tap on the Base is CyberDefense's own sheet at once, no card first; and the sheet's line is no longer the
city's sentence (`sub` isn't sent) but the lists' labels joined (`CITY_LISTS` `label`): Film and TV takes, Book
takes, Notes, Frames, Finds, Polls, Place takes, Activities, Music and podcast takes. **Activities, never "plans"** (Zoe: "use activities instead of
plans. dont make up words when standard vocab exists"): Plans was the Commons' label for an hour, and its button
said See plans; both say Activities now, as Tria does everywhere. **The Thrift Store opens the maker at once** (Zoe:
"thrift store should open immediately too"), on a tap as its door's button already did, in Tria or not; its card is
gone. **And the sundial is today's daily at once** in Tria (Zoe: "fix the daily too"); outside Tria, where the daily
can't open, its card stays. No place in Tria shows a card first now. **The daily is a sheet, not the page** (Zoe:
"make sundial a menu style instead of the page"): `{cd: go, to: daily}` raises `openDailySheet` over the city
(`sheet-scrim--daily`, the place sheet's height): renderDaily's kicker (Daily · its time left), the prompt in its
serif, the hint, Add yours (`.dl-answer`, while you can still answer, closing the sheet into the composer), then
the answers as the page's tile grid (`ptileEl`, `dealMasonry`). `#/daily/<slug>` is unchanged for every other way in.

**SAY HI is Tria's sheet over the city (2026-12-12)** (Zoe: "when someone says hi in mini city and their profile
info shows up, show their pfp and make the view profile an icon in the top right, replace the d pad and button and
add the chat nav from messages so chats are implemented into messages on tria", then "bring up their profile info
from the profile page as well as the chat direct message ui on a card on the phone like a standard menu"). In Tria,
`sayHi` on another Mini (a tap, or the action button) still waves both ways, then sends `{cd: person, act: hi}`
and draws no card of its own; app.js answers with `openNeighbourSheet`: THE STANDARD SHEET in the thread sheet's
shape (`sheet-scrim--thread sheet-scrim--neighbour`, `thread-live`, 74dvh), headed since 2026-12-25 by **their Mini
waving and their name** (Zoe: "lets use minis and names with a wave animation like a pokemon greet sticky name
instead of profile info"; it was the profile page's head: photo, handle, stats, bio). The city sends the Mini with
the hi (`hi`, `hiStrip`: five frames side by side in one PNG, `HI_FRAMES`, whose order app.css's `nb-idle` and
`nb-wave` read, kept equal by hand). It rises from behind the head's line, waves once,
then blinks; a tap waves again. `.nb-head` stands outside the scroller, so the name holds still over the messages,
and shrinks as the keys come up. The same day (Zoe: "make the mini smaller and maybe include the profile info so the
header is a better size") it went from three times its size, cut at the hips, to twice, whole, and the profile's info
came back small beside it (`.nb-who`): name, @handle and pronouns, the stat line, the bio in one line. `--nb-air` (10px) is
the room under it all, over the line (Zoe: "fix up bottom header padding"), and the Mini has 10px more on each side
(`.nb-mini`, Zoe: "give the minis more side padding"). No faces beside the messages.
**Two tabs under that head since 2027-01-01, their posts and your messages** (Zoe: "when tapping a mini, lets use
the same header but fill it with a persons profile feed with the tab filters", then "use the tab filters differently,
all posts and the other tab should be messages so a user can swipe between when on mini city instead of icons", then
"icons for the tabs pls"). The profile's own strip (`.nb-tabs`, `wireProfileTabs` with its `sheet` argument), the All
mark and the Chats mark, tapped or swiped; it opens on Posts. **Posts** is their profile's own set (`profilePosts`,
so the private and blocked rules are the profile's), full cards, `NEIGHBOUR_MAX` (30) then See all. **Messages** is the
DM below, and only there is it marked read and the message bar up; words half written wait out a swipe to Posts. A
drag to the right that starts on a bubble goes back to Posts, one to the left replies (`leftOnly`). Each tab keeps
where you were. The name and what is under it are the way to their profile, with a chevron; the corner icon
(`.nb-profile`) is gone. Signed out there are posts and no strip. **Menus open over the city's sheets** (`holds` on
`openSheet`): until then a card's •••, its repost and a held message did nothing in here, since a second sheet was
refused. The DM is as the chat page draws it (`threadHtml`,
`patchThread`, `wireMessages`, its `.chat-head` hidden; their bubbles `--surface-2`, since a bubble's
`--surface` is the sheet's own panel, Zoe 2026-12-12: "the other persons chats on mini menus are falling into the
background", "use normal tokens"), and the chat page's message bar (`mountPostBar` in chat
mode) at the foot, over the pad and button. A send goes into your DM in Messages; with no DM yet the first send
calls `start_direct_chat`, so saying hi, or reading their posts, makes no empty chat. The sheet takes `chatLive` while open and
gives it back. The bar only where `canMessage` allows; a pending request shows Open the request. Outside Tria, and
on your own Mini, `showResident`'s card stays as below.

**WATCH, the city in Discover's card (2026-12-12)** (Zoe: "have it follow a persons mini as it auto explores the
city", "zoom out the view a bit"): `?watch` (`WATCH`, `html.watch`) is the city with nothing on it: no bar, pad,
cards, toasts, prompt, maker or loading wordmark, and the canvas takes no touches (Tria's card link is the tap).
**THE AUTOPILOT** (`stepAuto`, in `stepPlayer`): your own Mini (guessed if you have none) leaves your door and walks
the walkers' graph (`NODES`, `EDGES`) at `WALK`, at each corner taking the way it has been down least (`been`), never
straight back unless at a door, stopping a few seconds about one corner in six and fidgeting as anyone does; under
Reduce Motion it stands at home. Residents still greet it. The camera rests it at 42% down (`camTarget`, 58% on a
visit) so it walks above the card's pill, at 1.25 art px a point (`layout`). **It writes nothing a visit keeps**:
not where you stood (`keepPos`, `placePlayer`), not who you've seen move in (`SEEN_KEY`), not your home on
`pagehide`. It says only `ready` and `live` (after start, so Tria fades it up), never a haptic. `{tria: watch, on}`
parks the loop (`watchOff`, `watchParked`) and starts it again. It builds three sprite jobs a frame, not seven, and
the sprites it keeps are the same kept sprites a visit uses. **Lighter since the load audit (2026-12-12)**: it draws at most 30
times a second while moving (`frame.tick`; a visit still draws every frame), bakes only the ground it shows (after
the first screen its tile jobs are dropped and `drawCity` bakes a tile a frame as it comes into view: tiles aren't
kept, so that queue was all of a warm card's work after it went live), and keeps THE STILL (`keepWatch`, every 6s
while live, as it's parked, on `pagehide`; `placePlayer` resumes from it), see discover.md.

**My Space is gone, and the bar is three matched pieces (2026-12-12)** (Zoe: "do a uxui audit and fix the header and
any other oddidies in mini city", then mid-audit "remove my space"). **No way into My Space** remains: the dock is
My Mini alone, Mini Heights' card and its action button said Look (no Go home; **Go in** since 2026-12-31, see the top), the Furniture Store has no door
("Opening soon"), and a first Move in stays in the city. Your window and its heart bubble stay. The room's code
(`roomModel`, `goHome`, `drawRoomView`, `roomMini`, the lot, pick up and drop) is still in the file, unreachable;
delete it if My Space isn't coming back. **THE BAR over the city**: the line under the title ran wider than its
capsule (residents, your room, season, weather) and spilled under the back disc, the capsule stood taller than
the disc, and the right was empty. Now the back disc, the title capsule and **THE SKY** (`#sky`, `skyGlyph`,
`SKY_GLYPH`: the weather's glyph and temperature, a tap its card) are one panel glass at one height, 44 (the city's CARDS, `.card`, the menus over the town, are NOT glass since
2026-12-12: solid `--surface`, Tria's menu surface, Zoe: "lets make mini city menus the normal darker bg and use
normal tokens"); the line
is the residents alone. **The season is never written** (Zoe: "the season doesnt need to be stated visually");
the trees, snow and light show it, and the readout's "Early winter · Overcast 43°" below is history. The city's first-run toast no longer sits
over the maker (`openMaker` hides it). Everything below about My Space is history. **The same day, THE CRUMB** (Zoe: "combine the center and
left header and make it left, pretty it up"): the back and the title are ONE capsule on the left (`.crumb`,
`.crumb-back`, a soft round inset), the name in the serif's italic over the residents, the sky on the right, both
52 tall. **The foot's right hand** (Zoe: "make my mini and the action button to be right aligned like half width of
**Flipped 2026-12-15** (Zoe: "flip the d pad and the buttons on mini city"): the button and My Mini on the
left, the pad on the right (`.pad`'s columns and areas mirrored, nothing else moved). **A disc again
2026-12-20** (Zoe: "make the wave/action mini city button a circle the same size as the d pad"): `.act` is
128 round like `.dpad` (116 at 360 and under), its column `auto`; `--half` is gone. **Flipped back 2026-12-25**
(Zoe: "flip d pad and action button on mini city"): the pad on the left, the button on the right (`.pad`'s areas).
the current my mini button"): the action button (a 60px pill now, not a disc) over My Mini in one column `--half`
wide (half the old full-width My Mini, at most 170), the pad on the left; the first-run tip sits just over it.

**The maker, laid out after the Wii's Mii creator (2026-12-03)** (Zoe: "UX and design audit the mini creator page.
It needs to be friendlier, smoother, and easier to navigate. study wii mii creation. Scrolling is busted on mobile with
all the horizontal scrolling"). The bug: every group was a sideways row with `touch-action: pan-x`, so on iOS a vertical
swipe that began on one (most of the page) was thrown away. Now the page never scrolls: your Mini is pinned at the top
(drawn 3x on a phone, 2x under 720px tall, 4x wide; `#mkPeek` is gone), then the six tabs, then THE PARTS (`PARTS`,
`paintParts`, `.mk-parts`, a chip a part, the one sideways strip, over no scroll; each tab remembers its part,
`partOf`), then THE PANE (`#mkOpts`, `.mk-pane`, `pan-y`), the only scroll: the part's sections (its colour first as
wrapped swatches at the profile colour sheet's size, 56px with its two ring pick and none of its fade, Zoe: "make
color swatches the same size as profile color option menu"; then its shapes as a wrapping grid, the pick on a soft wash
of your band). Sections keep GROUPS'
labels and rules (`GROUP_OF`, `sectionsOf`). From 760px wide you stand on the left and the controls are on the right,
chips wrapped. **Sideways option rows came back on 2026-12-20** (Zoe: "make all customizer options single rows
that slide"): every group in both makers (pictures, swatches, Fits, Kin's Family and name Ideas) is one row that
slides, its far edge faded (`MK_ROWS`). What broke them in 2026-12-03 was the rows' `touch-action: pan-x`, so neither
the rows nor the pane name one axis now (`pan-x pan-y`) and iOS locks a swipe to the way it goes. A redraw after a
pick keeps each row where it was slid (`rowsAt`, `rowsBack`, a row known by its first option); a fresh part, a new
row, or a pick moved off its row (Shuffle, Undo) slides to the pick.

**A pride pin wears every stripe of its flag (2026-12-16)** (Zoe: "make sure the trans flag mini city pin has the
right colors need pink"): the pin (`PRIDE`, in `miniPixels`) was three rows picked out of the flag, so Trans's five
stripes drew blue, white, blue, and Lesbian, Nonbinary and Ace each lost a colour too. Now it is each colour once, a
row each in the order they first appear (Zoe, the same day: "just one of each"), up to five, two pixels wide from row
19: Trans blue, pink, white. Only the six-colour Rainbow keeps three (red, green, purple).
**The Minis' little life, after the Mii Channel (2026-12-03)** (Zoe picked five from a study of the Wii's Mii
Channel: "two residents stop to chat, pick up and drop, maker reactions, idle fidgets, Moving in", then "make
sparkles match user color pref"). New poses in `miniPixels`: bases `stretch`, `dangle0`/`dangle1` (both arms up
in a V clear of the hair, `reach`; a left arm with a cane, crutch, limb difference or prosthetic stays down) and
mods `+talk`, `+yawn`, `+up`, `+down`, `+happy`, `+squash`. **IDLE FIDGETS** (`FIDGETS`, `fidgetPose`, in
`stepAct`, which returns a fidget's length so a walker holds still for it): yawn, stretch, foot tap (never in a
wheelchair, `act.chair`), a look at the sky, 18s or more apart. **CHATS** (`stepChats`, `endChat`): two walkers
9 to 16 apart may stop, face, talk in turns, wave and part; four at once at most; you coming by ends it.
**WAVES AND CHATS, refined (2026-12-15)** (Zoe: "audit and refine/design more and better microanimations like
waving and convos for mini city"). The audit: a wave was one still frame (the arm up a second, snapped up and
down); a crowd waved on the same frame; your Mini never waved back; a bubble's pop played only for 2.4s bubbles
(`drawBubble` read its age as 2.4 less what was left) and every bubble vanished in a frame; a chat was a mouth on
a 7 Hz metronome beside a frozen listener, its bubbles random, and the pair could "face" each other both looking
at the camera; and a resident walked the rest of its way still facing whoever it had waved at. Now: **A WAVE**
(`waveOf`, `armOf`) is `+lift` (the hand at the chin, elbow out, new in `miniPixels`), then `+hi` and
`+hi+sway` (the hand a pixel in and tipped) about three wags a second, then `+lift` again; `glad` smiles
(`+happy`) through it; `+hi` lays the arm on any base, so a Mini waves walking; `after` holds it a beat (`waveQ`).
**A GREETING**: residents turn to you at once and wave each after their own beat (0.12 to 0.52s, by `k`); your
Mini waves back, at most one in six seconds (`backCd`). **A BUBBLE** keeps its length (`emote`, `d`, and `in` to
hold it back) and grows from a dot to a small blank bubble to the whole one a pixel high, and leaves small then a
dot. **A CHAT** (`stepChats`, `endChat`, `CHAT_TOPICS`): a pair forms only side by side on the screen and faces
left and right; hello waves, the second 0.22s after; the first talker's bubble is the `topic`; the talker's mouth
in syllables (open on odd beats where `hash` passes, 8 a second); a hand up on some turns (`gest`, `+lift`);
the listener nods (`+down+breathe`, about once a second); once a chat at most a shared laugh (`laugh`, `+happy`
with `+talk` every other beat and a pixel hop, `hopOf`); answers are a heart or the topic again; goodbye waves,
then whoever's way runs toward the other turns round. Walkers face their way while they walk. **SAY HI** is you
first, they answer 0.28s later with "hi", held facing you while Tria's sheet is up (`hiHold`, 30s at most), and
`{tria: bye}` from the sheet's close (`openNeighbourSheet`'s `closed`) has them wave goodbye and you too. The
maker's wave wags and smiles. Reduce Motion: the arm up and still, bubbles whole, no chats, nods or laughs.
**MOVING IN** (`SEEN_KEY` `triacity.seen`, ids only): a resident this phone hasn't seen walks out of Mini
Heights' portal (`w.intro`) ahead of the 24; the first visit ever counts everyone seen. Your own first Move in
walks in through My Space's teal door (`roomMini.arrive`). **Sparkles wear the person's colour**
(`drawSparkles(…, ink)`, the resident's `ink`, `inkOfId`). **PICK UP AND DROP** in My Space (`liftMini`,
`carryMini`, `grab`, `LIFT`): hold 260ms or drag 8px on your Mini; let go and it falls, squashes, puffs dust and
shakes off. **TRYING THINGS ON, redone (2026-12-15)** (Zoe: "audit and refine work and make sure clean animations
are applied wholly. the animation when someone tries stuff on needs work too"). The audit: a pick showed the new
look at once under a CSS hop of 8 screen pixels (not whole Mini pixels at 2x or 3x, on its own clock), new hair
flipped the whole Mini between its two three quarter turns 8 times a second, a colour swatch restarted the
reaction every tap (flicking colours was endless shaking), an eye pick opened on a blink, Done's wave was cut off
by its 640ms save, and the maker's and My Space's waves were still the old still frame. Now the maker runs on one
clock (`mkLoop` on requestAnimationFrame, `mkTick(dt)`, redrawn only when the frame changes, `mkShown`), the
canvas wears a margin of Mini pixels for the hop and sparkles (`MK_PAD`, taken back off the layout by negative
margins, `pointer-events: none`). A pick (`tryOn`) is THE POP (`MK_POP`: `+squash`, up 2, 3, 2 pixels, `+squash`;
no hop in a wheelchair) with sparkles in your colour round the part that changed (`burstAt` on `cropOf`'s crops via
`cropKey`, `drawBurst`, no white), then THE LOOK (`MK_REACT` by `MK_KIND`): hair a turn to each side through the
front, headwear a look up and a nod, eyes a double blink and a glance each way, shoes or socks a look down and a
foot tap, bottoms a step in place, a top or layer a twirl, a fit (and Shuffle) a spin in the air, the body a
stretch, else a grin; then a smile. A colour (`sw`) is the sparkles alone unless nothing is playing. Undo pops.
Done is a twirl and the city's wave and saves when it ends (`seqLen`). A tap on you is the city's wave (`waveOf`
on `mkAct`), as is My Space's Mini's (`roomMini.act`). Under Reduce Motion nothing fidgets, chats or spins; a pick up still lifts and drops, without the kick or the dust.
**THE BASE, CyberDefense's, in the south east (2026-12-03, history: it is the game's own look, in the Void, since 2027-01-01, above)** (Zoe: "add the base from cyberdefense to the tria map,
bottom right, replace some of the fields. this will be where users can play the game", "redesign the base as needed
to fit the mini city vibe", "put the walkway all the way around and make the building on it 1 story"). A place
(`PLACE.base`, `baseModel`) where the south east farm's east half was (the farm keeps u 640 to `BASEW.u0 - 14`): the
game's Base laid out as `baseModel` in CyberDefense lays it, `BASE_S` (4.25) city units to one of the game's, but
built in the town's hand (pearl, aero glass, living roofs, teal; the purple `lupin` only on the mast's
beacon; where the game's bunker sits stands its REFINERY, Zoe: "replace the purple green building thing with a cyberdefense refinery") and at the CITY'S heights, not the game's scaled up: the ops block one storey
(`LOBBY`), a door 52, a gate a Mini walks under; the game's gatehouse is left out. A walk all the way round,
`BASE_M` in: Park South, `BASEW`, `BASERD`, `BASEWALK`, the gate's pavers `BASEGATE`. Its card's Play is `{cd: go,
to: 'cyberdefense'}`, which Tria answers by opening the game (`goKept`, no card since 2026-12-27), its back stepping
back to the city. It never mixes with CyberDefense's own code: this is the city's copy of a look.
**Compact since 2026-12-03** (Zoe: "make the overall map size of mini city smaller while keeping building
and mini and object size the same ... remove the farms on the sides of the map. the park has a lot of dead space below
the pond"): the world is 1260 by 1534 (was 1840 by 1848), nothing resized. The farms down both sides are gone (farms
stay in the north east corner and south east past the apron, `FARMS`); the frame's walks stop `EDGE` (40) in; the
Commons is 600 by 620 (was 800 by 874) with the pond, loop and great lawn tied to `PC` so the lawn sits right under
the lake; the airport's v's are written as before plus `AY`; the walkers' `ROUTES` are built from the plan's
constants (`AVE_W`, `AVE_E`), no bare numbers. Older notes' coordinates are history.
**The walks, redrawn with no dead ends (2026-12-03)** (Zoe: "cleanup and redesign the walkways on mini city to be
consistent and pretty. there are a lot of dead ends that need to be solved"): ONE width, `WALK_W` (40), for the avenues,
Park South, the OUTER WALKS (`OUTW`, `OUTE`) down both edges, each frame building's walk (outer walk to avenue, so the
frame is blocks and the buildings stand in the middle of theirs, `BLOCK_W`, `BLOCK_E`), Airport Road and the
`FORECOURT` (hangar apron to Airport Road). The terminal is not in `FRAME` any more (it gave it a walk to nowhere and
sent walkers over the grass). THE LANE between Mini Heights and the Town Hall joins the square to THE MOWN WAY (`MOWN`,
a `wayOf` curve), which now runs up from Main Street round the turbines and down the lane. Pearl `CROSSINGS` over
Main Street's setts at the gate and the avenues; a kerb is never drawn against a walk, the street or the square
(`joinsWalk`). The wild trails start AT their walks (across the grass margin, the hedge open for them), the south one
out of Park South's west end (`TRAIL_S`); the Commons' spurs stop at the loop and its hedge opens at the gates. The
walkers' graph follows: every walk meets another at both ends, the doors the only stops. `wayOf` files its segments
in 24 unit cells, so a curve costs a few segments a pixel.
**Load time, audited 2026-12-03** (Zoe: "audit mini city for load times ... uberquick"). Measured
headless at iPhone size, splash to city: 2.2s every open in desktop WebKit before, **1.6s the first
time and 0.3s after** now. Tracing the sprites was 85% of a boot, so **THE KEPT SPRITES** (`KEEP`)
keep each one in IndexedDB (`triacity`, store `sprites`) as it's made: pixels, anchor, glow list, the
jet's shadow, keyed by the job's `ck` under a hash of the page's own script, so **any code change
re-traces everything by itself**; nothing to bump. A sprite must stay a pure function of the code
(and a tower's storeys, in its `ck`): never bake the hour, the weather, a person or a colour into a
model, lay it over as the windows are, or a kept sprite will show yesterday's. Both paths build
through `spriteOf`, so a kept sprite is pixel for pixel a traced one (checked noon and night).
Behind the splash only the tiles the FIRST SCREEN shows are baked (`onFirstScreen`), not the ring
NEAR you. `hyp` replaces `Math.hypot` (several times slower, millions of calls), colours parse once
(`hexInt`), glow is one putImageData. **A live game re-routed onto its own address keeps its frame**
(route()'s first line, `gameAt`): the world landing behind the page re-routed it and remounted the
game every open, throwing the load away (and in two, it would have said you left).
**The frame, audited 2026-12-12** (Zoe: "audit mini city and the discover card for mini city's load times"): a
draw looked up a sprite for EVERY plant in the wilds and the town (`treeSpr`, 2,500 a frame, each asking
`seasonNow` twice) and only then asked if it was on screen. Now `near` (in `drawCity`, off `PLANT_REACH`, the
furthest any plant's box reaches: 2r sideways, r + z up, r down, from `PLANTS_O`) skips what can't reach the view
with plain arithmetic first, walkers too. Pixel for pixel the same (checked at 21 spots, card and visit, winter
and summer). Headless WebKit, a visit: walking 109 to 60ms of work a second, standing 98 to 52; the card (with
its 30 a second and its ground on demand): 150 to 220 down to 65 to 86, and the five seconds after it goes live
421 to 635 down to 77. **A new list of things standing must be culled the same way before its sprite is asked
for.**

**THE SEASONS (2026-12-04)** (Zoe: "add seasons and transitional seasons to match weather and day night cycles on
Mini City", then "dont. make winter depressing"): Utah's year off `utahNow` (so `?day=` looks at another), ten
seasons named in the readout ("Early winter · Overcast 43°", `SEASON_NAMES`, `wxRead`), eased KEYFRAMES
(`SEASON_KEYS`: leaf, turn, bloom, fresh, dormant, dry, flowers, litter, mtn, ice), each broadleaf on its own
calendar (`DECID`). All laid OVER the art, never in a model: a tree is recoloured from its kept sprite
(`seasonal`, `seasonSprite`, kept on the sprite per state). **Never a dreary winter, and a cute one** (Zoe,
2026-12-12: "the tight mix of black and white pixels isnt very pleasant. make something cuter", "evergreens are
ok"): a broadleaf's crown keeps its shape and its own shading, each leaf pixel taken to its own lit step,
never a random fleck; buds in spring, the last autumn leaves clinging in two pixel patches. **THE WINTER
CROWN (2026-12-20)** (Zoe: "give the park trees the dusted snowy look like the forest or not instead of the ice
cream cones if its cold out. redesign more thoughfully"): from 12-12 to 12-20 that step was `SRAMP.frost`, white
with lilac shade, so every winter broadleaf stood as a white scoop on a brown cone, even on a green lawn at 52°.
Now a winter crown is the forest's own deep green (`SRAMP.winter`, which is `RAMP.fir`, step for step), so the
snow pass treats it as needles: dusted on the lit tops while it's cold (`treeSnow`), a light rime on a hard frost
with no snow lying (below 31°F, `rime`, up to 0.3), plain green on a mild day. Bare twig crowns in each kind's
winter colour (muted red maple, silver aspen, gold willow, opened in clumps so the ground showed through) were
tried the same day: "ew they look dead!" **Never a bare crown.** Everywhere a broadleaf stands (park, plots, wilds), not just the Commons. Before
12-12 a winter tree was its own bare sprite of one pixel twigs (`bareModel`, `queueBare`, `vBare`) under a
scatter of frost outlined again in black; those sprites are gone, so a winter no longer traces anything.
Evergreens are untouched. The town's lawns
stay green (watered; `greenOf` turns the wilds a soft sage gold, the town barely), winter's light is crisp and
clear (`SEASON_TINT`), never grey; only the weather brings grey. The weather call asks `snow_depth` too
(`wxGoal.depth`, 5cm covers it): snow lies on grass, earth and sand, never the heated walks, the wilds hold the
mountains' (`mtn`) further out, branches take snow only while it's cold, still water freezes from its shallows in
(never the sea; the ducks leave). Ground tiles re-bake a tile a frame when `groundKey` moves (`tile.sk`).
`?snow=0..1` lays snow for a look.
**THE ORCAS BY MINI HEIGHTS, NOTHING SURFACING BEHIND IT (2026-12-20)** (Zoe: "I still have yet to actually see the
whale...", "make sure no sealife is getting stuck behind min heights", then "orcas top left side of mini heights and
keep the whale and dolphins as is"). From where you start no sea shows at all; it's there from the beach, the
humpback's line (v -268) only along the top under the bar. Mini Heights stands on the waterfront and, on the screen,
in front of a long stretch of the sea at roof height (its two wings and the arch between them). `seaUp` asks the
tower's own pixels (`inkAt` on `SPR.towers`) whether a surfacing would be covered, over a window just above the water
sized to what shows (a breath low, a spyhop or a breach tall, the window set sideways on the screen the way it's
going), and if so moves it along the coast to the nearest clear water, once for the whole surfacing (it moved
underwater, so nobody sees it). The dolphins and the humpback keep their lanes; THE ORCAS now keep to the water off
the top left of Mini Heights (`ORCAS` u -100 to 20 at v -175: to the left of the left wing's rooftop cylinder, in
view from the beach west of the tower). The gull that circled behind it circles west of it. Checked over forty
simulated minutes against the tower's pixels: no orca and no gull covered; a dolphin or the humpback brushes the
tower's edge for a moment in about one surfacing in two hundred.
**THE WHALES TRUE TO SHAPE, THE FOX POLISHED, THE ANIMALS' SMALL MOTIONS (2026-12-20)** (Zoe: "Redesign orcas and
whales for better accuracy in shape. then, I want and audit and polish of all microanimations", then "fox needs polish
too"). A whale's flukes lie flat, so side on they are a low wide wedge, tips swept back past a notch (`flukes`), never
a fish's upright fork (dolphins too). `swimPixels` takes a `bend` (the spine's curvature): rolls and leaps arch, a
spyhop or a breach is straight, the humpback's last dive humps high (`SWIM.arch`). THE ORCA (`orcaOf`, a cow 46, the
bull 54, the calf 30): a round beakless head, deepest at the flippers, round paddle flippers, the eye patch sloping up
and back, the white flank lobe behind the fin, the bull's fin a tall straight-edged triangle. THE HUMPBACK: stockier,
a flat head with its knobs painted on (not spikes on the outline), knuckles behind a small fin on a hump, broad white
flippers a third its length with a scalloped edge; its raised flukes a broad span with pointed tips and a ragged
trailing edge. A breath now comes head up first with the blow, then the back and fin. THE FOX (`foxPixels`) redrawn
slight and long legged: a deep chest and tucked belly, black stockings (a near leg's top of a piece with the body, so
no seams), a fine muzzle, white jaw, throat and bib, the brush dark over the top. The animations, audited:
the trot's stride lengthens with speed (no flicker when it flees); the pounce goes up nose first (`j`) and comes down
nose first (`p`); asleep it breathes (`c`, `c2`); sitting, an ear flicks back (`se`) or the brush tip lifts (`tl`) now
and then; gulls flap in short bursts between glides; the heron's beat slowed to 2.4 a second; a shadow narrows as its
animal leaves the ground; a ripple breathes, with a fainter one beyond. Under Reduce Motion none of it moves.
**EVERY ANIMAL REDRAWN; ORCAS, A HUMPBACK, FOXES AND THREE BIRDS (2026-12-20)** (Zoe: "redesign the other animals, add
orcas and a humpback whale, add 2-4 bird species", then "add foxes too"). Every animal is now drawn as the reindeer and
the Minis are, through one `painter` (regions, the Minis' light, `soft` regions that never darken a neighbour, `keep`
colours never lit) and `pixCanvas`'s outline; `spriteSet` crops an animal's poses to one box so its anchor never jumps,
`spriteOne` crops one round its middle. `pixSpr` is gone. One scale against a Mini (about 44 high): a reindeer bull's
antlers at its head, a fox about a third, a rabbit's ears a quarter. **On the ground** (`faunaItems`, all `critter`
items, a tap `startle`s any of them): red foxes (`foxPixels`: poses as above), three, each its own ground at the woods' edge away from the herds, sitting up to watch
you within 120 and trotting off within 64; cottontails (`rabbitPixels`: `s`, `h` hop, `a` sitting up while you're
within 100); BLACK-BILLED MAGPIES (`magpiePixels`), two pairs on open ground nearer town, hopping, pecking, fluttering
off (`magGo`, `magFly`); mallards (`duckPixels`, floating `f` and bottoms up `u` now and then, drake and hen); a GREAT
BLUE HERON (`heronPixels`: `st`, `hu` hunched, `rc` stalking, `sk` the strike; `heronFlyPixels`) wading `HERON_AT`,
spots just into the tarn on its town side (the only side the view reaches, and only zoomed out), flying off low
over the water when you come within 90; it and the ducks are away while the tarn is frozen. **At sea**
(`drawPodsGulls`, ground layer) every swimmer is `swimPixels`, a body along its spine (`prof`, `paint`, fins behind,
of or over the body) tilted by its angle, built once on first look out to sea (`swimSprites`, `SWIM_A`), and drawn by
`drawSwim` against the sea's face: above it drawn, under it a faint shadow fading with depth, foam where it breaks.
The dolphins now roll (back and fin up and over) and leap; THE ORCAS (`ORCAS`, `orcaOf`: a bull, two cows, a calf) roll in turn with a puff of a blow, now and then a spyhop (straight up, head out) or a breach;
THE HUMPBACK (`HUMP`, `HUMPBACK`, `flukePixels`), alone and furthest out on a 96 second round: three breaths (a tall
misty `drawBlow`, the back with its little fin rolling over), an arch, the flukes up and down; in about a third of
rounds it breaches first (`drawSplash`). **In the air** (`skyBird`: drawn for eight headings, `headOf`): the gulls
(California gulls) glide and flap, the FLOCK are starlings, the hawk a red-tail, and a V of CANADA GEESE (`GEESE`)
goes over every few minutes. Checked by staging them beside a Mini (the wilds are mostly off the edge of the view).
**THE REINDEER (2026-12-20)** (Zoe: "make mini city's deer reindeer", then "make them a touch more detailed. next to
minis they look like a different thing"): the wilds' mule deer are reindeer, drawn as the Minis are, the first of the
animals to be (`reindeerPixels`): parts as regions, each lit (top up a step, underside and far side down), a part behind
another darkened where they meet, the 1px K outline round the whole through `pixCanvas`. A dark barrel with a hump
over the shoulders, a pale thick neck with a ragged mane off the throat, a white rump, short legs in white socks over
broad hooves, a long dark face. Both sexes wear antlers (`buck` 1 the big rack with the shovel over the face, 0 a
smaller one); a bull's antler tips stand about level with a Mini's head. Every pose is cropped alike so the anchor (the
barrel's middle) never jumps. In code the herd is still `FAUNA.deer` and `FAUNA_SPR.deer<buck><pose>`. All year,
not only in December.
**THE WILDS' ANIMALS (2026-12-04)** (Zoe: "add dolphins, deer, birds, etc to the wilderness around mini city.
subltle"): hand drawn pixel sprites (`FAUNA_SPR`; flat `pixSpr` rows until 2026-12-20, `painter` since), never voxel models, never in WILD (so never kept, never in the shade mask) and never solids. `FAUNA` (found once off
`faunaOk`: open wild ground, off water and trails, clear of trunks) holds reindeer in herds of two or three
(graze, look, walk; heads up at you within 130 of the hedge), cottontails in the foothills (sit, hop, run off) and
mallards circling the tarn, each a `critter` item sorted with the trees (`faunaItems`); a tap on a deer or rabbit
`startle`s it. On the ground layer (the sea is behind everything) `drawPodsGulls`: two `PODS` swimming up and down
the coast, rolling up to breathe (a fin gliding, until 2026-12-20) and now and then a leap with its splash, and `GULLS` wheeling over the shore. Over the
items `drawSkyBirds`: `FLOCKS` crossing the woods now and then and a hawk over the foothills. Birds only while
`flying(L)` (day, no rain, storm or heavy snow); Reduce Motion stills the deer and rabbits and draws no birds or
dolphins. **Name trap:** My Space already has a `drawSea`; a second one silently replaced it.
**The foliage, grown again, and THE WILDS (2026-12-03)** (Zoe: "redesign all foliage in mini city to be prettier
and more organic looking. Add forestry and natural anvironments outside mini city", then "redesign the park willows").
THE FOLIAGE in the game: every tree is `broadleaf` (a leaning, tapering trunk out of a root flare, forking into limbs
and twigs, leaves as lumpy clumps on the crown's shell via `vnoise3`, holes in the outer leaves, flecks of new growth,
a second colour turning in patches) or `conifer` (drooping star shaped whorls, ragged tips, a leader), the willows
`weeping`, redrawn the same day (Zoe: "an odd flatness below an odd bulb"): LOBES, a crown and a ring of lower
cascades, each a dome whose sides run straight on down as its curtain, so the outline never steps; leaves are
streaked by column (x, y), a ragged hem well off the ground, a trunk and limbs in the cave under them. New ramps `leaf`, `lime`, `fir`, `olive`, `juni`. `TREE_KINDS` holds each kind's seeds: a kind has VARIANTS
`kind_1`, `kind_2` (`vary` picks one per spot), each its own kept sprite; **only a kind's first variant is traced
behind the splash**, the rest stand in with it until made (`kindOf`), which is what kept the first screen level with
before (1.8s against 1.74s headless). Each builder declares its own box (`.r`, `.z`); never scan a model for one at
load. Rooftop trees (`puffTree`) are clumps too, and My Space's lot grows the city's trees at half size (`PLANTS`'
`lot`, read by vPlant). **THE WILDS** (`WILD`, its own list beside DECOR, never solids, so never in `blocked`'s
loop): past the hedge out to `WILD_OUT` (640, what the camera's clamp can show), laid from a jittered grid once:
west montane conifers and aspen groves with THE CREEK (`creekAt`) into the sea, east aspen and maple round THE TARN
(`tarnAt`), south foothills (oak, juniper, boulders, conifers higher), clearings (`woodsWild`), understory (ferns,
berries, logs, stumps, boulders, wildflowers `bloomO`), willows and reeds at the water, and THE TRAILS
(`trailWild`) out of Main Street's ends and Park South's west end. Its ground is `wildGround` (needles, litter or dry
grass by `regionOf`, the shore running on past the town), darker under each crown from `wildShade`, an alpha mask
baked once at half resolution. The town keeps NO FLOURISH; the wilds' flowers and shrubs are nature, outside it.

**Your weather, or a town's (2026-12-12)** (Zoe: "set mini city's weather to the users location (ask to use), set
to slc default", "or set manually so we dont need permssion always", "if tap weather"). Salt Lake City stays the
default. The weather chip's card (`wxCard`) offers **Use my weather** (in Tria: app.js `cityWhere` asks
`TriaPlaces.here`, a NEW BINARY: `CLLocationManager` at reduced accuracy, the town's name from `CLGeocoder`,
`NSLocationWhenInUseUsageDescription` in Info.plist; an older binary answers `old` and the city toasts "Update
Tria to use your weather, or pick a town."; on the web, the browser's own ask), **Pick a town** (`wxPicker`: a
16px field, Open-Meteo's geocoding API, five towns, no permission at all), and **Salt Lake City** once you've
chosen. The point is rounded to two decimals (about a km) and kept only on the phone, `triacity.wxWhere`
({lat, lng, name, gps}); the kept weather records its point so a change refetches. A point from Use my weather
(`gps`) is looked at again on each open in Tria without asking, so the sky follows you, and location turned off
puts it back to Salt Lake City; a picked town stays put. Once per device, 4s after the town is up (not while the
maker is open, not in the Discover card's `?watch`), the card offers itself (`triacity.wxAsked`). The sun, moon
and hour are still Provo's. This is the ONLY place Tria asks for location.

**The weather is Salt Lake City's by default, live (2026-12-03; Provo's until 2026-12-12, Zoe: "set the weather to SLC instead of Provo")** (Zoe: "integrate live weather cycles (rain, overcast,
storm, snow, etc) and other environmentals into the day/night cycle flow", "it should be accurate to utah
county weather"): THE WEATHER in the game, after `lightNow`. Open-Meteo's `current` for 40.76, -111.89 (the sun and the hour are still worked out over Provo)
(keyless, CORS `*`, only the town's point is sent), every 15 minutes and on a foreground when stale, kept in
`triacity.wx` (3 hours) and `triacity.wxWet` (when it last fell, for the rainbow). `wxOfCode` reads WMO's
code; `wxShown` eases after `wxGoal` (`wxStep`, invalidating the light twice a second while it moves).
`lightNow` greys and darkens the bands, tints the wash (the cloud's grey sinks to the night's blue after
dark, never a pale slate film over the town, 2026-12-20), and raises `night` by the gloom (so a storm lights
the windows early) while `dark` keeps the sun's own night for stars, the moon's earthshine and the
rainbow; `starsA`, `bodyA` hide what cloud covers. Over the scene, `drawWeather` (rain, splashes, snow, fog
banks off `noiseTile`, the storm's flash, none under Reduce Motion), `drawBolt` and `drawRainbow` in My Space's sky (opposite the sun, licence: looking south it would
really be behind you). No cloud shadows drift over the town (`drawCloudShade` taken out 2026-12-12, Zoe:
"remove the cloud shadows from mini city"). Wind is `windT` (turbines, clouds) and the trees' lean. `?wx=` sets one for a look.
The readout under the title names it ("Rain 52°", `wxRead`).

**Isometric since 2026-12-03** (Zoe: "use a smart, detailed isometric view of Tria city similar to
the other games ... keep the ability to zoom in and out and the camera following the mini"). The
suite's 2:1: `x = u - v`, `y = (u + v) / 2 - z` (`scr`, `unscr`, `isoX`, `isoY`), north at the
diamond's top corner; a building shows its top, its SOUTH face (lower left, the doors) and its EAST
face (lower right, one ramp step darker, never cast-shadowed). **`renderISteps`** is the head-on
tracer made iso, lazy the same way (rays down (-1,-1,-1) clipped to a model's `boxes`, cells asked
only along rays, a slice a frame); the head-on `renderOSteps` is deleted, and every model, box and
anchor (`ax`, `ay` = the model's origin) carried over unchanged. **The ground** is `GT` 200 pixel
tiles in screen space (`GX0`, `GY0`, `bakeTile` reads `groundAt` at each pixel's ground point,
`tileNeeded` skips the far ones), the town in a `MARGIN` of countryside: the sea past the north shore
(`v < 0`), meadow everywhere else settling to one green, a hedge at the town's edge. No sky in the
city (My Space keeps it). Shadows are still baked on the ground plan and laid down through the iso
transform; art on a south face (windows, the film, the record, turbine blades, the clock's hands,
the flag) is sheared a pixel down per two across (`drawFace`, `onFace`), art on the ground through
`drawFlat` (the jet's shadow). **Depth** (`drawCity`, `drawItem`): every standing thing has a
footprint; small things draw by `u + v`, a building (`big`) after its far corner, and whatever is in
front of it (`before`) but drew first is drawn again over it. Glow after dark is its own layer
(`glowCv`), each sprite erasing what shines behind it. A building between you and the camera still
goes see-through (`FADE`). **The city's bar has no band** (Zoe, 2026-12-03: "fix the black bar issue
above Tria city"; 60% of a dark paper over an edge to edge city read as a black bar): the back disc floats
and the title and its line ride a glass capsule (`.app > .bar`); the maker's bar keeps its band. **The
real black bar was past the tiles**: a view up over the sea reached beyond the top row of baked tiles
(`GY0`), where nothing was drawn and the paper showed. **The ground goes on as far as the view does**
(Zoe: "extend the textures properly"): `groundTiles` is a Map keyed `tx,ty`, and `drawCity` bakes any tile in
view that the jobs won't (past the grid, or one `tileNeeded` skipped), one a frame, with `groundAt`'s own
sea and meadow; the far sea's half plane (v < 0, `GC.deep`) and the meadow's green stand in under it until it lands. **The pad is the screen's**: up is up the screen and its diagonals run
along the streets (`D45` turn, `faceFor`: from behind going up, turned going across, front coming
down), the speed evened across the screen. **A teal mat lies before every door** (`DOORS`, THE
DOORSTEPS in `groundAt`). **The airport is across the SOUTH and the Wind Meadow NORTH WEST**
(Zoe, 2026-12-03: "swap locations of the airport and the wind turbines"; that morning the airport
had been north west, "put the airport with the hangar on the top left"). The world is 1848 deep
(`WORLD_H`) to fit it: the terminal (400, 1612) and THE HANGAR (`hangarO`, `HANGAR`) face south onto
the apron (`APRON`, `HANGAR_APRON`, the stand `PLANE_AT`), then the taxiway (`TAXI`) and the
runway along the town's foot (`RUNWAY` u 40 to 1100, `PLANE_LANE`), the control tower (`CTRL`) west
of the hangar; Airport Road (`AIRRD`) comes down from Park South to the forecourt. The jet taxis
south to the runway and north back to its stand, climbing out east over the farms (`AIR_DX` -847).
The turbines (`WIND`) stand in the meadow west of the square and north of the tower (`WINDF`,
`inWindF`, its mown way `MOWN`). Farms: north east past the Town Hall, down both sides, and
east of the runway. **No flourish** (Zoe: "remove all benches and flowers and lights
and other uneeded flourish"): DECOR keeps only trees, the orchard and the farms' solar glass
(the filter at its foot; the farms' glass domes went the same day, Zoe: "remove all the domes from the farms"); no wildflowers in the ground, no butterflies, leaves or fireflies, no lamp
pools. My Space's own lot is untouched.
**Every building has an east face now** (Zoe, 2026-12-03: "facelift and polish each building, detail
the side views now that things are isometric. the gallery's dome is wack and it looks like the back is
missing"). The models were made for a view that never showed a side, so every east face was a blank
slab. A side is read off the shell's own distance in (`s` from `rrIn` < 3.6, behind the front), along
`a = -y`, and glass sits 1.3 in (`rec`, a null at the skin). **A pod** (THE SIDE in `podModel`) carries
its front round: the canopy's band, glass between piers on the ground floor (some lit within), the
upstairs ribbon of glass, fins over it, a living wall at the back and a teal LED line under the roof's lip.
(**The sky lifts**, 2026-12-27, Zoe: "the rounded edges of the front look wack. polish those up and make them solarpunk
elevators": the two garden turrets are glass elevator shafts, standing out of the front (`LIFT_Y`), the glass coloured by
where it is round the curve (`liftAt`, `liftGlass`) in FLAT materials (a `=` on the end of a material: no face step, no
shadow), so a curve runs smooth instead of streaking. A landing with a clipped hedge at each storey, a lit door on the
square, a head of eight solar petals. A car rides in each, resting 4s and gliding 6s (`liftZ`, `drawLifts`, off the clock,
parked under Reduce Motion), laid over the sprite and cut by the landings, never baked in.)
(Mini Heights is TWO HOMES DEEP since 2026-12-27, Zoe: "make mini heights 2x depth instead of 1 apt": `HOME_D` 72
each, `D` 144, grown back toward the sea with its front where it was; more trees on the west roof and in the gap, the back garden's trees drawn in to the beach. Still ten homes a
storey, every window on the front, where the view shows it.)
(**The east end is the front carried round**, 2026-12-27, Zoe: "make the mini heights side windows match the front
better": the same waving slab, planter, shrubs and vines, at the front's bays (`sideBay`, `SIDE_BAYS`, two a home deep,
three showing past the lift), the glass set as deep. The windows are the front's own art laid on mirrored (`drawSide`,
`sidePaneAt`): the nearest is the corner home's, so it shows what their front window does, the two behind are nobody
yet's. Before it they were narrow baked panes, some lit at random, with a living wall seam.)
**Tria Tower**: the west wing's face onto the gap is a green wall storey by storey, the east wing's end
(behind its turret) has the front's windows carried round, and the podium's glass goes round its east end.
**The Town Hall, the Library (stacks, then timber fins, then a living wall, tier by tier) and the
terminal** carry their facades round; the terminal's doors were drawn behind its wall and now show.
**The Gallery's rotunda was cut at −D** (the wing's depth, 72, while the rotunda reaches 107 back): its
model now runs to the rotunda's back. Each band has a ribbon of glass set into its face (lit after dark),
the rim is a slim parapet with a teal line and a ring of planting, and a ribbed glass dome stands on a
little drum with an oculus lantern (it was a squashed lens); the green strands are gone. (All redrawn 2027-01-01, above.)
**THE LAYER AUDIT (2026-12-03)** (Zoe: "lights that are on are on top of minis ... same for
some buildings"): things are drawn ONCE each in `depthOrder`, a topological sort over every pair whose pictures
meet (one footprint wholly past the other along u or v is in front, else u + v through their middles; a Mini on
the sundial or fountain is over it; a jet in the air over all). The old sort plus "draw it again over the
building" repainted whole sprites over whatever stood in front of them. A see-through building cuts its light
off the Minis it shows (`cutGlow`), a bubble is drawn at its Mini's depth, and the jet's lights and the
turbines' beacons are on the glow layer, so what stands in front hides them. Everything below about the head-on view, the sky band over
the city and the backdrop sea behind it is history.

**The town rebuilt 2026-12-03: eco futurism, a park in the middle, a smart city** (Zoe:
"redesign Tria tower and other buildings from scratch. Make them all look more futurustic.
buildings can be a bit smaller but keep minis the same size. ecofriendly overgrown futurism",
"Each building should have a clear user friendly icon above it ... tapping it will bring up
the menu", "put the town hall next to Tria tower, make the park the center like NYCs central
park, then the buildings can frame the map", "Make Tria tower wider and less tall ... maybe
even two bridged buildings", "Make the gallery a contemporary museum like the frank lloyd
wright one", "Mini City is a Smart city ... put the wind turbines in a field or meadow
elsewhere not on tria tower; and have friendly nonhumanoid robots do the farming off to the
sides", then "no cars only futuristic public transit"; that morning, uncommitted until
7848d86: "everyone lives in one single Tria tower", the Sunbird jet). **Tria Tower**
(`towerModel`) is the ONLY home: two wings of five homes a storey (`WING`, `per` 10, so
~80 people is 8 storeys), a round garden turret ringed in planters at each end, an arched
portal between the wings, garden sky bridges across the gap every third storey, and a white
arch from turret to turret lit teal underneath with Tria's triad at its crown; the slabs wave
(`slabY`), vines hang at the piers, clear of the panes (`bayAt`, `bayX0`, `paneAt`). No
turbines on it. (History since 2027-01-01, the buildings were redrawn, top of this file:) **Every shop is one hand, the pod** (`podModel`, `LOOKS`): a soft shell, glass
ground floor and teal framed doors, a planted canopy trailing strands (`strand`), a ribbon
window and a living wall (`livingAt`), the name raised, a green, solar or deck roof, and its
landmark (`own`: the cinema's screen playing a film, `paintFilm`, and CINEMA blade; the
record on the roof; the hanger; the armchair; the café's cup with steam; the newsstand's
ticker). The **Town Hall** is a long white pavilion, columns under a waving planted canopy,
a drum with the clock (`hallClock`) under a glass dome and the flag (`hallFlag`); the
**Library** three terraces stepped back, book spines lit; the **Gallery** a white rotunda of
four bands each wider than the last (`galR`), ribbons of glass, a garden rim and skylight,
beside a low wing. **The plan** (THE TOWN PLAN in the code, the world now 1840 by 1720): Tria
Tower and the Town Hall side by side on THE SQUARE (`PLAZA`) round the sundial, Café and
Newsstand on its front corners; MAIN STREET (`HIGH`) the whole width; THE COMMONS
(`COMMONS`) in the middle as Central Park, a north gate (`GATE`), the fountain's terrace, the
lake with a jetty and a rowboat (`BOAT`), woods, the great lawn (`LAWN`), the loop trail;
framing it on avenues (`PARKW`, `PARKE`, `PARKS`, `FRAME`) the Library, Thrift and Furniture
up the west, the Gallery, Cinema and Records up the east; the airport north east (moved
`AIR_DX` east); robot farms (`FARMS`, `farmAt`) at the north west and down both sides; the
Wind Meadow across the south (`WIND`, `turbineO`, blades by `rotorSpr`). **No cars and no
roads, and no tram since 2026-12-03** (Zoe: "remove the tram from mini city"; it ran on rails down Main Street
with glass shelters, `shuttleO`, `SHUTTLE`, in git before this date). **The farmbots** (`BOTS`, `stepBots`) are friendly machines with an eye and no
face: rovers watering and picking, drones misting from above, harvesters in the wheat, half as many as were laid out (every other of each kind, Zoe, 2026-12-03: "halve the
amount of farm robots"). (Gone 2027-01-01, top of this file:) **The
signs** (`badgesNow`, `badgeArt`, `BADGE_ICONS`, `drawBadges`) float over every place, the
tower's in the gap over its portal: a disc in the place's `ink` ringed white with a white
pixel icon and a point, bobbing, drawn after the wash so they read by night; the one A
reaches lifts with a breathing teal ring (findTarget's `key`); a tap is the card. They
replaced the plates by the doors. Turbines and bots have small cards
(`MEADOW_AT`, `BOT_AT`) with no buttons. **Everything below about the High
Street, the civic row, the plates, the tower's six a storey and its roof turbines, Sunstack
and Bloom House is history.**

**Redesigned 2026-12-02: a town seen head on, walked with a pad** (Zoe: "Redesign Mini City
for cleaner, simpler hierarchy. It should essentially be like poptropica for mobile in our
style built to interact with Tria", two top-down town boards for the view and four solarpunk
boards for the hand; "Make ALL buildings larger and more detailed, make minis same as
apartment size", "add a d pad and buttons", "Push the buildings back, made the sundial
larger", "group them architecturally more sensicle. perform an audit", "remove blue dotted
lines", "make the surrounding sea (minus background) land instead and swap the peir for an
airport. Remove all the air turbine things"; then a Mini sprite board, "we need
microanimations"). **The view** is head on (`renderO`, `renderOSteps`): u across, v down the
screen, z up it, only tops and fronts show, and every door faces south. It is a lazy voxel
tracer: a model is asked only along rays, may declare `boxes` (outside them is air), and
yields, so sprites are made a slice a frame (`jobs`, `workJobs`, nearest you first; the
first screen behind the splash took about 1s in desktop Chromium and WebKit). The ground is
200px tiles (`groundAt`, `bakeTile`). The 2:1 renderer (`render`) is My Space's alone now.
**The scale**: the city's Mini IS My Space's (49 units, `miniSpr(…, false)`; the chibi isn't
drawn in the city): a door 52, a storey 48 (a home's window a Mini tall), a lobby or shop
floor 64 (`STOREY`, `LOBBY`). **The plan** (its audit is written at THE TOWN PLAN in the
code): one spine down the middle, Tria Tower, the Plaza and its great sundial (`SUN_R` 64),
the High Street, the Town Hall, the Commons. Homes at the back against the sky (`LOTS`:
Tria Tower 6 homes a storey, Sunstack and Bloom House 5, up to 8 storeys, risen a storey at
a time, staked until a first resident). Shops on the High Street, fronts to the sun: Thrift
and Furniture west, Cinema and Records east, the Café and the Newsstand on the plaza's
corners. The civic row faces the Commons: Library, Town Hall, Gallery. The airport is north
east (`terminalModel`, a control tower, the Sunbird solar plane on the wall clock,
`planeAt`). Farms west on what was sea (crops, solar glass over them, greenhouses, an
orchard), meadows, and a beach on the north shore under the far sea, the backdrop's, the
one water left. The world is 1600 by 1400 (`WORLD_W`, `WORLD_H`). `PLACES` holds every place.
**Gone**: the island and its sea, the ferry and the pier, every turbine and rotor (the halo
keeps its ring and beacon), the teal path dashes, the plaza's string lights and masts.
Names are raised 5 by 7 pixel letters (`FONT`, `lettering`). A home's window is laid over
its tower's pane (`windowArt`, `paneAt`), so a light changing never rebuilds a tower. What
moves is drawn over the sprites (`drawAnim`: the marquee's and blade sign's bulbs, the
record's label, the halo's running light and beacon, Sunstack's glint, the Town Hall's clock
on Utah's time and its flag), plus the fountain's phases and each tree's one pixel lean. A
building or big tree in front of your Mini goes see-through (`FADE`). **THE PAD is back since 2026-12-12 with ONE action button** (Zoe: "add a d pad an singl
action button for mini city"; a D-pad with A and B lived 2026-12-02 to 2026-12-03, removed on "remove the d pad
and a b buttons"): `#dpad` on the left (on the right 2026-12-15 to 2026-12-25) walks eight ways, pushed past `RUN_AT` (0.86 of its radius) it runs (B's
job, so no second button); `#act` on the right says what it will do (`setAct`: the target's verb, Open over a card
with a go, else Wave) and wears the band's wash when something is near; My Mini and My Space are a row of two
under them (`.pad`, `#mid`), all hidden but the dock before a Mini is made (`.pad.one`). The toast sits at 236px
over the foot again, the first-run hint is `triacity.hint.pad2`. A card sits over the pad, never on it ("all info
above buttons"). A tap on a thing is its card, a tap on the ground walks you
there, a drag looks about, a pinch or the wheel zooms in whole device pixels (`zoomN`,
`triacity.zoom`; at rest two thirds of My Space's size, pinch in for its own). On a
keyboard arrow keys or WASD walk (`input`), Shift runs, Space or Enter is `pressA` (go into
what's near, else wave), Escape closes a card; the prompt (`#prompt`) floats over your head
naming what's near. The first-run toast is "Walk with the pad, push to its edge to run. The button does what it says."
(`triacity.hint.pad2`). **The Minis' microanimations** (`poseOf`, `stepAct`): from behind walking north
(`+back`), turned three quarters walking east or west (`+turn`, flipped for west), glances
(`+look`, `+lookL`), blinks, breaths, a bob each step; residents stop, turn and wave as you
come by, step round you, and now and then show a bubble (`EMOTES`, `drawBubble`). The poses
are a post-process at the foot of `miniPixels` (TURNED AND FROM BEHIND). Where you stand is
kept for the session (`triacity.pos`), so coming back from a place in Tria lands you at its
door. Tria's `CITY_LISTS.places` is titled Airport. **Everything below about the island, the
2:1 city, the ferry, the pier, turbines, the shore high streets, string lights, teal inlays,
the horizon's reach, `SH`/`ROADS`/tiles and the chibi in the city is history.**

**Renamed Mini City on 2026-11-29** (Zoe: "rename Tria City to Mini City"). Every word on
screen says Mini City; code keeps `triacity` (the slug, `#/games/triacity`, `TC`, the
`triacity.*` keys, `city_homes`, `tria-city.sql`) so saved homes and links carry over. Its
buildings keep their names, but **Tria Tower is Mini Heights since 2026-12-03** (Zoe: "Tria Tower desperately
needs a rename", picked from ten plays on mini; `LOTS`' name and its raised sign `MINI HEIGHTS`, code keeps `tower`,
`towerModel`, so homes and rooms carry over; older notes say Tria Tower). Older notes below say Tria City.

**Zoe: "create a new 'mini game' that is actually a city. Tria City is a
solarpunk futuristic mini city housing all the residents of Tria. Users can
'play' by creating a mini version of themselves and an apartment ... for now
build the structure of the Tria city solarpunk thing on the mini game map,
and the mini character and apartment skeleton"**, then "incorporate tria teal
too". **A THIRD SEPARATE GAME** (`games/triacity/`, slug `triacity`), Tria's
own (no draft, edited in place), sharing only the suite's pixel hand: it
carries a copy of the voxel renderer (voxelize, trace, paint) and Triassic
Park's solarpunk helpers (bubble, solar, rotor, turbine, puffTree), not
imported. **Tria teal is its livery**: `tria` and `mint` ramps up to the
brand's #00c9ce and #00cc9e, your window, your marker, the halo, the path
inlays, the commits. **The city**: 21 tiles of 16 units since 2026-11-29 (13, then 19 the same day;
Zoe: "3 rows/columns bigger on each side so everyone has breathing room", then "Expand the
map as needed"): water, a pearl promenade, then a belt of lawn planted in drifts, the town
three tiles in (`SH`): paths in a cross and a ring (`ROADS`), Tria Tower (halo crown),
Sunstack (solar), Bloom House (dome, a community garden's beds), the plaza at the middle with
string lights between four masts on its sides and THE SUNDIAL (its gnomon's shadow thrown off
the real sun, `drawGnomonShadow`), turbines on the back shores, two HIGH STREETS of warm stone
on the front shores (`HIGH`, 'h' tiles, with lanes 'p' between the shops), and a solar ferry
at a ferry's size (Zoe: "Redesign the ferry at a proper scale"; `ferryModel`, 44 units, four
headings) going round the island on the wall clock (`FERRY_T0`), slowing into THE PIER, tied
up a while, a V wake behind it (`ferryAt`).
**The places** (Zoe, 2026-11-29: "lets make locations on Tria city for features of Tria.
Tapping the park for example, will show a card and allow you to view all activity posts. can
just use discover filters ... a movie theater for movie takes, record store for music takes,
a thrift store for editing my mini, a furniture store for furnishing the room. any other
ideas based on post types??"): `SHOPS` along the high streets, doors to the sea, each its
`shopShell` and its `LOOKS` (the Cinema's marquee and blade sign, the Record Store's rooftop
record, the Gallery's gold frame, the Newsstand, the Thrift Store's hanger, the Furniture
Store's armchair, the Library's portico, the Café's parasols), `HALL` (the Town Hall on the
back shore, its clock telling Utah's time, `drawHands`), `PIER`, `SUNDIAL` and `COMMONS_AT`
(the park's signpost). Each wears a sign plate in its colour with a pixel icon
(`PLATE_ICONS`, `drawPlate`, lit after dark), and a tap on it or the building is a card
(`showPlace`) whose buttons are its `go`: a key Tria opens (`{cd: 'go', to}`; app.js's
`cityRoute`: `#/city/<key>` is Discover narrowed by `CITY_LISTS`, titled the place, its back
to the city, the city's view kept in sessionStorage `triacity.cam`; `daily` is today's daily,
`circles` Explore circles), or 'mini' (the maker) and 'room' (your room). Cinema film and show
takes, Record Store music and podcast takes, Gallery frames, Newsstand finds, Library book
takes, Café notes, Town Hall polls and circles, Pier place takes, the park activities, the
sundial the daily. Played standalone a Tria button toasts. Told once a phone
(`triacity.hint.places`). **The horizon** (Zoe: "Separate the ocean and sky on the backdrop
more a more natural scroll horizon effect"): open sea always between the island and the
horizon (`SEA_GAP`), two ranges of mountains on it sliding a little as you pan
(`drawRanges`), the open sea in rows each sliding by how near it is (`drawSea`; the island's
own water fades out past 30 units into it), a bright line and haze on it (`drawHaze`).
**The Commons is a natural park filling the whole front corner** ('k' tiles 11 to 18,
`PC`, `parkGround`; Zoe: "make the front half globe glass thing a park instead", "make it
a park like a natural park not a fountain"; a glass greenhouse dome, then a lawn round a
plaza with a supertree, both gone the same day, the supertree on "get rid of whatever this
is"): THE FOUNTAIN in a flagstone clearing just inside its gate from the plaza (Zoe,
2026-11-29: "put the fountain in the park"; `FOUNTAIN`, `CLEARING`), benches facing it, a
wandering gravel trail (`trailAt`, `loopR`) with two ways in, a pond with lily pads,
reeds, willows and a timber jetty, a meadow, groves where `woodsAt` says woods, boulders, a
pergola, benches, warm bollards. **The flora is the Uintas'** (Zoe: "less trees more
variety of uintah flora"; `PLANTS`): aspen groves that shimmer, Engelmann spruce, Utah
juniper, Gambel oak, bigtooth maple, a cottonwood or two, willows at the water,
sagebrush, rabbitbrush, lupine and Indian paintbrush, and the ground's `WILDFLOWERS`
(paintbrush, lupine, balsamroot, columbine, globemallow, fireweed, yarrow). Trees lean in a
breeze (`SWAYS`, four frames each on its own beat); leaves fall off aspens and maples,
butterflies by day, gulls in the sky, ripples on the pond. **Residents fill the towers in
account order** (`Store.users()`'s, blocks left out), four homes a floor on
the two faces the camera sees, Tria Tower first; **a home's number is its
resident's signup number** (Zoe, 2026-11-29: "the user's number in the order of people who
signed up", "room number not home #": `cityInit` sorts by `joined` and stamps `n` before
blocks are dropped, so a number is the same to everyone, shown "Room 1" by `aptName`;
**numbered TOP DOWN** since 2026-12-03, Zoe: "number the apartments top down not bottom up": Room 1 is
the top storey's first home, a new storey goes on top and everyone steps down one, `settle`, `lightOf`);
a tower rises a floor at a time and a lot with nobody yet is staked out. **No
skybridges** (built and taken out the same day, Zoe: "get rid of the bridges"; a Zaha
Hadid redesign and a Namba Parks style terraced hill in a Utah valley were tried and
dropped the same day too: "go back to the original towers design").
**Day and night on Utah's clock** (Zoe, 2026-11-29: "a night day cycle that matches the utah
time zone"): `sunAt` works out the sun's height and bearing over Provo from the moment
itself, so it keeps Mountain time and daylight saving; `lightNow` blends five skies by it
(`SKIES`: night, blue hour, sunset, golden hour, day) and a wash laid over the land and sea
(the city draws onto `off`, washed by `washLayer`, then over the sky). **The wash multiplies**
(2026-12-20, Zoe: "night and overcast on mini city need more contrast or something it looks washed out"):
`WASH_MUL` of it multiplies through a mask in the layer's shape (`washCv`, so the sky is never painted),
and only `WASH_VEIL` (a quarter) lies over it as a flat veil; when it was all a flat `source-atop` veil it
lifted every black to navy at night. **People and Kin keep some of their own light** (2026-12-27, the
2.6.1 audit: a deep skinned face went to black and lost its eyes): `FIGURE_LIGHT` of every Mini and Kin,
all alike and never by skin, is laid back over the wash by as much as it is night, through `relCv`, their
shape cut by whatever stands in front (`markFigure`). The town itself is as dark as before. Stars and a moon after
dark; a material key ending in `!` shines after dark (`paint` keeps it on the sprite's
`glow` canvas, drawn at the night's strength, `EMIT` its colour by ramp): lived-in windows
warm, yours teal, the lobbies, lamps, the halo and turbine beacons, the ferry's cabin.
**The sun and the moon are real** (Zoe: "redesign the moon and sun to be pretty and make
the moon cycles accurate to life"): `moonAt` places the moon from its orbit's main terms and
gives its phase off its elongation from the sun (checked: full on 2026-11-24, new about
2026-12-09), so it rises, sets and shows by day as Utah's does; `sunSpr` and `moonSpr` draw
them pixel by pixel (the moon lit on the side toward the sun, earthshine on its dark limb).
**The sky looks south and is the screen's, not the board's** (Zoe: "dont squish the sky it
shouldnt move with the board"): `skyLine` is the top 30%, `skyXY` puts east on the left,
and the island never covers it. **Its reach is the screen's** (Zoe, 2026-11-29: "give me
more scrollable room on tria city", "the bottom half is unviewable"): the island is WORLD
(336) board pixels tall, more than a phone, so a horizon pinned still hid its whole front
half. Now a pan toward the front slides the horizon up with the island, the sky whole and
unsquished (`horizonNow`, `drawSky` translating `paintSky`), SEA_GAP kept, until the front
corner sits at `REACH_FRONT` (80%) of the screen, over the dock; a side corner comes
`REACH_SEA` (32) in from its edge; the far one sinks `REACH_BACK` (12%) below the gap. At
rest the sky is the top 30% as before. **After dark the town is
lit** (Zoe: "more nightime ambient lighting around town"): the ground draws as its own
layer, then the teal inlays glow (`groundGlow`), light pools fall under every lamp,
bollard, lobby, shop door, the pergola and the plaza (`poolsNow`, `poolSpr`, `lighter`), the moon's
and the low sun's light breaks on the sea (`glitter`, `waterMask`), the plaza's bulbs
twinkle and fireflies drift in the park. `?at=HH:MM` sets Utah's clock for a look, with
`?day=YYYY-MM-DD` for another day. The dock says **My Mini** and **My Space** (Zoe; My Room until
2026-11-29), and the room's title is My Space. **Every game opens on Tria's REGULAR splash**
(Zoe, 2026-11-29: "use the regular splash load for everything, no separate one for games"; a
games splash with an isometric tile over the wordmark lived a few hours that day and is gone with
its `tile.svg` and `gen-game-tile.mjs`): the boot splash's `.splash-t` turning wordmark on your
paper, laid over the frame while it loads (`gameSplash`, `.gsplash`) and gone as the game fades
up; Mini City draws the same wordmark at the same size in its `#loading` while it builds
(`.ld-word`, kept equal by hand). CyberDefense's line is "Hold the base against waves of bots." A home is a window: dark empty,
Tria teal yours. **Its lights say whether its resident is really around** (Zoe, 2026-11-29: "use
people's apartment lights on or off as indicators of actually being active or not on the app"): on
(warm, a curtain and a hung bulb, `lit()` 1) if they opened Tria today or yesterday, off (a beige
blind half down, nothing shining, 3) if not. `supabase/city-lights.sql`'s `city_lights()` reads the
open ping's `user_days` and hands out only WHO, never when (**confirmed run** 2026-12-03: anon `rpc/city_lights` answers 42501 "permission denied", not PGRST202); until it
answers, `Store.cityLightsSeen` lights anyone with a post, comment or like the reader can see from the
last 36 hours. `r.on` rides `init`, `{tria: lights}` if it lands later; the cards say Lights on or off, and, until 2027-01-01, Mini Heights' own card said how they work, as a fun fact under its description (`factHtml`, `.card-fact`: an i in `--heart`, extra room over it and no line; `showLot`, Zoe, 2026-12-27: "add some copy bout how the lights work"). **A lit window wears its resident's colour** (Zoe, 2026-12-03: "every window light signaling a users activity on mini heights to be the users' color preference"): `cityInk` in app.js hands each resident's heart as a hex (`ink`: a pick's hex, a photo's `heartsFrom(...).dk`, `#00c9ce` for Tria's own, a white light for None; a photo not yet sampled follows as `{tria: inks}`), and `windowArt(k, ink)` paints the lit room's wall, curtain, bulb and glow in it, and your own glass too (the heart bubble still says which is yours).
**Your window wears a heart bubble** (`drawHomeMark`, `HOME_MARK`; Zoe: "redesign the indicator above
my space to be cuter"; it was a teal pin): a white speech bubble with a teal heart, floating on a soft
bob, the heart beating every 3.2s and a sparkle winking at its shoulder, still under Reduce Motion. Every resident who has made a Mini (2026-12-31), and guessed ones up to 24, walk the
paths. Drag pans, a tap opens a card. **The Mini** is v3 since 2026-11-29 (Zoe: "audit and redesign
Tria Minis ... MODERN designs despite the 8bit design", "create cool gen z
starter outfits", a favourite board (a skull tee, a belt and wallet chain,
ripped cuffed jeans, chunky boots: the Alt fit), "silver jewelry, more
options ... 2026 gen z trendy", "difference in ability, physical or mental,
in race or whatever should be represented fairly", "gender and culture and
everything too"): forty-five small numbers (`MINI_KEYS`, `LISTS`), kept by
NAME across versions (`namesV1`, `namesV2`, `fromNames`), so a v1 or v2 Mini
carries over. Drawn big at 24 x 46 (legs long as the favourite's), shaded by
region with a selective outline, and as a 10 x 13 chibi in the city.
**Fairness is built in** (after CHI 2025's inclusive avatar guidelines, Toca
Boca, Bitmoji and Meta): Body is the FIRST tab (fourteen skins deep to light
with undertones, build (Slim, Medium, Broad, Curvy, Plus; no "Regular",
and no Chest since 2026-11-29, Zoe: no visible difference), height, and ability: a
wheelchair that rolls the city and the room, a cane, a white cane, crutches,
a prosthetic arm or leg, a running blade, a limb difference, hearing aids or
a cochlear implant in colours, a CGM, an insulin pump, the sunflower lanyard,
ear defenders); faces and hair across heritage (monolid and hooded eyes,
four noses, fuller lips, vitiligo, a birthmark; coils, locs, box braids,
cornrows, bantu knots, an afro; a hijab, turban, headwrap, kippah, durag, a
bindi); nothing gendered, pride flags are pins. **The crown is a dome**
(2026-12-16, Zoe: "shag butterfly and some other mini hairstyles have odd
corners on the top of the head... Buzz looks like an arrowhead"): `HM`, the
hair mass most styles are cut from, is an ellipse below the eyes and a cubic
dome above (8, 12, 12, 14 wide), not the plain ellipse that stepped a pixel a
row to a peak; Buzz never runs wider than the face, and no style puts a lone
tuft above the dome (Wolf, Afro). **A fit never takes off what
is someone's own** (`PROTECTED`: faith and culture's headwear, ear defenders,
a comfort item) and **a guessed Mini never guesses a disability or a faith**
(`seededMini`). Jewelry is silver by default (`metal`: Silver, Gold, Mixed).
**The starter fits** (`FITS`, thirty, Alt first) set clothes and what goes
with them, never the body, face, hair or piercings. **The maker** (audited
the same day): no cards; your Mini breathes, blinks, hops on a change and
waves when tapped, and a copy rides the bar once scrolled away (`#mkPeek`);
every shape option is a thumbnail of YOUR Mini cropped to the part
(`cropOf`, `drawThumb`), colours are swatches, a label names the pick; six
tabs (Body first for a new Mini, then where you left off); groups only
where they mean something; the foot is Shuffle (this tab only, then Undo for
five seconds) and Done or Move in; the X asks Keep editing or Discard over
changes. `city_homes.mini`'s check is 2000 bytes now (it was 600, before the
SQL ever ran). **The home**
is `roomModel`: a cutaway room, 80 units a side and 64 tall, a 10 x 10 cell
floor for furniture (`room.items`, empty; Furnish says Soon). **It floats on the city's
own backdrop, ONE background for everyone** (Zoe, 2026-11-29: "just use the
space as the main board and use the same background as the city.
simpliffffyyyyyyy!!!!! only one background basically go back to the first
draft with refinements"): `drawRoomView` is the city's sky at its resting
horizon (`skyLine`), its moving sea, haze and the sun's or moon's path on
the water, washed by the hour. **It stands on a piece of the city** (Zoe:
"add land, like a touch of the sidewalk and landscaping and stuff of the city
around the space"): `bakeLot`/`lotTop`, the town's paving with a teal inlay
that glows after dark, a kerb, a planted lawn border and a hedge's edge, the
island's pearl wall into the sea with surf at its foot, and `LOT_ITEMS` (the
city's trees, lamps, a bench, a planter, flowers as 3x models, `vPlant`, in
front of the room drawn over it). Nothing goes right behind the round window
(it is open, a maple there read as a blob). Tried and
taken out the same day: the live map behind the room, three scenes built
round it (park, city, pier, picked by a `viewKind` ray; their city scene drew
five towers where the city has three), and an overlook down from your tower.
Don't bring scenes back. The Mini is
never scaled: the room scene's PX is a size down (2 on a phone, was 3) and the
room grew in units instead. **Kept** per account on the phone
(`triacity.home.<id>`) and on the account in `city_homes`
(`supabase/tria-city.sql`, folded into schema.sql, **NOT run** as of
2026-11-28; until it runs `Store.cityReady` is false and others' Minis are
guessed). **The bridge**: on `ready` Tria posts `{tria: init, city: {me,
residents, home}}` (`cityInit`: at once when the phone keeps a home, `{tria: homes}`
behind it carrying yours if the account's is newer; with none it waits up to 1s for
`cityHomes`, so a home made elsewhere isn't met by the maker); the game posts `{cd: home}` on every save
(`Store.saveHome`), `haptic` and `exit`. It was the sidebar's Mini City row
from 2026-12-02 to 2026-12-20 (now the Moments rail's place) (its menu plot went with the Mini Games page; `TC.plotFrames`
under `?dev` is left over from it). `?demo` on the game adds 41 sample residents.
**Its interface is TRIA'S, not the suite's** (Zoe, the same day: "use Tria
styles, not CyberDefense styles. Same idea and function and placement"): it
links `css/tokens.css` and copies Tria's root custom properties (your band,
heart, paper) off the parent frame before first paint; the bar is Tria's
blur and hairline with a glass back disc and a centred title over a stat line,
the dock is THE BUTTON (`.pill`, `.pill.go` washed in `--pill-band`), the card
is solid `--surface` (not glass since 2026-12-12; 3307592 put the glass back by
accident on 2026-12-20, undone in the 2.6.1 audit, 2026-12-27) with an italic Instrument Serif name, the toast is Tria's ink
pill, the maker is laid out as Edit profile (round swatches, quiet pills).
The art keeps Tria teal; the chrome wears the reader's colour.
