# Likes, double taps and haptics

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## The heart rides over a sheet (2026-12-12)

**Zoe: "the double tap like animation on mini city places is hidden, make sure
its on top"**. A Mini City place's feed is THE STANDARD SHEET (z 300), and the
pop and the flight (z 90) went under it. `.sheet-scrim ~ .heart-fly-layer` and
`~ .heart-pop` lift them to 330 whenever a sheet is on the body (the scrim is
appended before the heart, so the sibling rule holds), over a thread's bar and
lightbox too. Anywhere else they stay at 90, under the bars.

## Double tap a post to like it (2026-11-13)

**Zoe: "since I can tap a post to open comments let me double tap to like
like moments, frames too"**, then "give it the animation where I tap like
moments". A card's words (the same targets whose tap raises the thread) and
its Frame (a photo, a carousel, a clip) take a second tap as a like, in every
feed and on the post's own page (`tapOrLike`): the Moments viewer's heart
springs up where the finger was (`popHeart`, `.heart-pop`, which the viewer
now shares; on the body at z 90, over the page and under the bar) and the
card's own heart is clicked, so the write, buzz and sparkles are `wireHeart`'s.
**Only ever adds**: on a liked post it pops and taps LIGHT, no write. **The
single tap waits `MOMENT_TAP_MS` (200ms)** for a second, and only on a card
you could like (`likeableHeart`: signed in, a friend's heart button, not the
author's); your own post, a guest's or one you can't react to answers at
once. **The words do it on touch only** (`nativeShell() || !finePointer()`): a
mouse's double click there is picking a word, and a desktop's click on them is
a link. A Frame's double click likes on a desktop too, as Instagram's does.

## A double tap's heart falls into place; likes have their own feel (2026-11-13)

**Zoe: "the bigger double tap falls into place where the normal like icon
is ... keep our sparkles", and "a new softer haptic almost like the refresh
pull along with a soft sparkle haptic like from posting".** No write up of
Instagram's own motion exists (searched; only recreations), so it is built to
her description. `flyHeart`: the heart pops where the finger was, tilted a
few degrees, with the like's stars left behind there (`.heart-fly-spark`),
holds `FLY_LIFT` (210ms), then falls `FLY_FALL` (290ms) to the card's heart:
three boxes on three curves (`.heart-fly` across on an ease, `.heart-fly-down`
down with a breath of lift then gravity, the svg shrinking and righting), so
it draws an arc, landing at `FLY_LAND` (1.16) of the glyph. Then the button's
own click with `_landing`: no ink rising, `landHeart`'s squash (`like-land`)
and its stars, the write still wireHeart's. A heart not on screen to land on
(`heartLandable`: off screen, under a bar, under native's tab bar or a post
page's native comment bar, `heartFloor`) or Reduce Motion gets the old pop
and the like at once. A double tap mid flight lands without a second write.
**The flight rides the page** (audited the same day): its layer
(`.heart-fly-layer`) is the screen at the tap laid IN the document, absolute,
so a scroll mid fall carries the heart with its card and it still lands on
the button; it ends inside the document and clips at the screen's sides, so
a tap at the edge never widens the page. It lands on the animation's own
last frame (`finished`, a timer behind it), on the live card's heart if a
repaint rebuilt it (`liveHeart`), and moves only transform and opacity: its
shadow is still, in the stylesheet, and it is stroked as a liked heart is,
so it lands with the button's own silhouette. **The tags row and the air between a card's blocks
are the words** (`wireComments`): one tap the thread, two a like.
**The feel** (`hapticFeel`, `feel` in TriaSettingsPlugin.swift, `TriaFeel`,
Core Haptics): `sparkle` on every like (a card's or comment's heart, a
Moment's double tap), a round soft landing then four taps fading and
brightening, the posting twinkle at about half; `fly` one call for the whole
flight, the refresh pull's hum (sharpness 0.1) rising under the fall, then
the sparkle on landing. **The pop is the flight's loudest beat and the
landing settles softly** (Zoe, the same day: "stronger on the initial like
and softer when it goes into place, but I like the rhythm"): the pop 0.8
(was 0.28), the hum cresting at 0.3 (was 0.5), the landing's sparkle at
`settle` (its landing 60%, its stars 70%); every beat's time unchanged. A
single tap's sparkle is as it was. An unlike stays a LIGHT tap.
**Faster, stronger, smoother** (Zoe, 2026-11-17: "make the swoop after
double tap on like faster, make haptics a bit stronger and smoother"): the
flight is `FLY_LIFT` 210 and `FLY_FALL` 290 (was 320 and 400). The pop is 1.0
with a 70ms low hum under it for body; the swoop's hum crests at 0.5 under an
intensity dial that reads 1 at both taps (**the old dial held 0.25 from the
start and was quietly turning the pop down**); the sparkle is about 20% up
on every like, its landing with a 50ms body hum, and `settle` is 80% and
88%. The first tap of a possible double tap wakes the engine (`feelWake`,
`feel` with `wake`, nothing on a binary without `feel`), Apple's touch-down
prewarm, so the pop isn't late.

## Every tap is Tria's own, prepared (2026-11-17)

**An audit of every haptic against Apple's guidance** (Zoe: "fix 1, polish 2,
fix 3, remove 4"). **A pick is the selection tick** (`hapticPick`): five
settings picks called `hapticEvent('SELECT')`, a type Capacitor doesn't know,
which falls to SUCCESS, so choosing a paper or wearing a charm played the
three beat "task completed" buzz. **The twinkle is one native pattern**
(`twinkle` in TriaFeel, on TWINKLE's same beats, a body under the first),
not six UIKit taps on page timers. **Plain taps go through kept, prepared
generators** (`TriaSettings.tap`, `TriaTaps`: LIGHT, MEDIUM, HEAVY, PICK, each
prepared again after it fires) and **every touch-down prepares them**
(`primeTaps`, `prime`, at most once a second), Apple's advice so a tap isn't
a beat late; both are `CAPPluginReturnNone`, so a tap no longer pays the
bridge's evaluateJavaScript toll either (`nativeHas` checks the binary). The
ripple's `ping` is gone (see Explore circles' feel). **Needs a new binary**;
an older one keeps Capacitor's taps, the six beat twinkle, and the selection
trio for a pick.
**Needs a new binary**; an older one (no `feel` in PluginHeaders) and the
web get the LIGHT tap a like always had. The Swift and the first JS half
landed inside 2951cc8 (a parallel session's commit).

## Moving round Explore circles has a feel (2026-11-13)

**Zoe: "add soft tria-esque haptics for navigating the circles page".** The
field is the one place a buzz says only that what you're LOOKING at moved
(the rule and its reason are in docs/ios-shell.md). `hapticNav(kind, or)` in
app.js, `navFeel` in TriaSettingsPlugin.swift, patterns in `TriaFeel`
beside the like's: **rise** (a circle lifts, a double tap zooms in: a round
pop, the refresh pull's hum swelling with the glide's spring, a tiny tick as
it lands), **settle** (put back, a double tap zooms out: the hum, a soft
landing), **catch** (the sheet's pull up arms Open), **stop** (a pinch past
either end of the zoom, once until it comes back in), **fold** / **unfold**
(a quiet tick as a circle folds to its face under a pinch, at most one a
frame, `PATTER_MS` 60 apart), and **wake** (the engine up as a finger lands).
**pass** (a drag or its coast brings a new circle into the band's middle: a
soft detent, `PASS_MS` 90 apart; Zoe, the same day: "maybe when swiping to
navigate around too"). **A ripple has no tap**: `ping` (a round drop as a
lively circle's ripple left its ring) was built the same day and removed on
2026-11-17 (Zoe: "remove"), since a buzz nobody caused breaks Apple's
causality rule and teaches the hand to ignore the ones that matter.
**`navFeel` never resolves** (`CAPPluginReturnNone`), so no
`evaluateJavaScript` comes back on the main thread mid gesture. A put-away's
settle waits a `setTimeout` 0 so tapping another circle round the sheet is one
rise; Join, Invite and the roster close the sheet quietly (`hush`); leaving the
page (`gone`) never settles. **Needs a new binary**; an older one and the web
keep the LIGHT tap on the lift and the catch, and nothing else.

## A filled mark wears your colour's gradient (2026-11-13)

**Zoe: "since we have a gradient for all the color styles can we use that on
the filled like icon and stuff?"** Every filled mark in `--heart` paints
`--heart-ink` (`url(#tria-heart-ink) var(--heart)`): a liked heart (card,
comment, Moment's rail, the double tap's `.heart-pop`, the like's ink
overlay as `--heart-ramp`), a Take's stars (`--star-ink`, unset where they
are white over a picture) and the composer's rating, a favourite's bookmark,
a pinned post's pin, and an Updates mark's disc (`--heart-ramp`). Three stops
per scheme, `--user-heart-{a,b,c}-{lt,dk}`, stamped by paintBrandBand beside
the hearts: `stopsAround` of each heart at `HEART_ARC` (the wash's 18
degrees; the band's 11 was one colour at 28px), so each weight and contrast
is the flat heart's. Tria's own is the ramp, deepened on paper to
`--brand-ink`'s weight (#007578 to #00735c); None is three of `--mono-heart`,
flat. The gradient is ONE `<linearGradient>` laid at the body's foot
(`heartInkDefs`), in ICONS' 24 unit box at 115 degrees, where CSS lays the
ramp on that box, so the overlay hands over to the fill without a shift.
**Not on it:** the native tab bar's lit tab (UIKit tints one colour; the web
nav's lit tab is left to match), charms (the wearer's heart, `#charm-inks`),
words in the colour (mentions, Going), the dot.

## Holding the heart (2026-09-25, removed 2026-10-22)

Holding a friend's heart used to fan out four more marks (thumbs up, thumbs
down, ha ha, whoa). Zoe took them out in 2.0: a like is a heart. The history
of the fan's tuning is in git (`Fan`, `react_*` before commit 3f713d4's
successor) if it is ever re-argued.
