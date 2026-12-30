# Brand, light, refresh and the shared button

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## 2.0's brand: cyan to green (2026-10-22)

**Tria's colour is one ramp, `--brand-start` #00c9ce to `--brand-end`
#00cc9e** (Zoe: "these are the new ACTUAL tria brand colors", the app icon's
Icon Composer gradient; it was peach #ffac68 to rose #ff0049 that morning, and
the tokens were `--brand-peach`/`--brand-rose`). **Post types carry no
colour**: a glyph names a type. **`--danger` is its own red** (#d1003c /
#ff0049), never the brand. `--brand-ink` is the green deepened to #00735c for
words on paper and Tria's own heart there. **Tria's ramp is recognised by its
stops (`isBrand` in app.js), not by hue spread**: its ends are 15 degrees apart,
narrower than an accent. The logo SVGs, gen-icons.js, the
splash's `@property` values and the refresh glow (`TriaEdgeGlow`, as its
fallback) hold the two hexes by hand. See the top of [docs/design.md](docs/design.md).

## The light is one set of numbers (2026-10-31)

**Everything that falls on the page as colour is equally bright** (Zoe: the
refresh glow "about the same as the profile gradient", the gradients a touch up
now they're in the corner, "formalize and make cohesive"). **THE LIGHT** in
tokens.css holds them: `--wash-tint`, `--wash-keep`, `--wash-sat`, `--wash-amt`
(62%, was 56) and a `-tria` set for the house ramp (66%, was 60). A profile's
wash, a person card's wash and the refresh glow all read those, so turn the dial
there and never in a rule. The glow is native, so `glowLight` in app.js does the
wash's mix and its `saturate()` matrix to the reader's stops and sends them with
`peak` (the amt) on each pull. Measured in WebKit, paper plus that light lands on
the wash's own pixel within a point or two, all accents, both schemes. The crown
starts at `peak`; the strokes take no scale, because their halo is already about
half strength where it enters the glass.

**The hum starts with the pull's first point** (Zoe: "too subtle, can start
earlier"): app.js says `prime` as a finger lands at the top of a page that can
refresh, native follows the scroll view from then on, and it stands down after 3s
if nobody pulled. **`TriaPullSwell` is built on Apple's HapticPalette sample**: no
dial in the pattern (one at 0 silenced the hum, 2026-10-31), the event at the peak
and `sendParameters` only turning it down, and one engine left up under auto
shutdown. SwiftUI's `sensoryFeedback` is one tap at a time, so it can't swell.

## Background App Refresh (2026-12-29)

**"Just a tiny bit"** (Zoe, after "opening an app never actually opens on a fresh
refresh"). `TriaRefresh` (AppDelegate.swift) asks iOS for one `BGAppRefreshTask`
each time the app goes away, an hour out at the soonest; iOS picks the moment. It
calls `window.triaRefreshBehind`, which is the ordinary pull, the page repainted
with no ring or haptic, and `Store.keepNow()`, so a later cold launch opens on it
too. If iOS has let the web view go it does nothing. It never runs force-quit or
with the setting off, and `BGTaskScheduler` refuses the simulator, so only a phone
can prove it: background the app, pause in Xcode, and
`e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.triaonline.tria.refresh"]`.
Needs a new binary. **The open ping ignores a hidden page**, so a wake is never
counted as an open and never lights a window in Mini City.

**A foreground no longer waits on a dead pull.** `Store.refresh` shares one in
flight only for its first 10s (`SHARE_MS`): one suspended with the app could hang
for a minute while the open sat on it. Loads are numbered (`landedNo`), so a late
one can't land over a newer.

## Refresh, audited (2026-10-30)

**A notification opens its page at once and catches up behind it** (`arriveAt`,
universal links too; it used to await the whole world first, Zoe: "takes a while
and shows whatever the last page was on"). A post's thread comes on one round trip
(`Store.primePost`), a chat's with the chats, then the world. A page that misses
meanwhile draws nothing (`catchingUp`, `#page-wait`), never "isn't here", until the
world has actually said so. **`Store.refresh` shares one pull in flight.**
**A feed down the page gets the New posts capsule** (`offerNewPosts`, `.new-posts`,
`.pill-quiet` in floating glass, up to three faces, never a number): nothing moves until it's tapped, the
paint it holds is `owedPaint`, and at the top of a page posts simply arrive. Besides
a foreground, an open feed asks `Store.newerPosts` once a minute (one row; the world
is pulled only on a yes), so "nothing polls" is no longer true of feeds.
**Re-tapping any tab refreshes it**, Profile too, the edge lit for the whole pull
and a LIGHT haptic on the tap (`reclick`, Zoe's call); profiles can be pulled, repainting by re-routing, only when asked. **A
foreground re-pulls on every page**, so an open chat catches up. **The glow's top
runs down into the status bar and never past its foot, however hard the pull**
(`crown` in `TriaEdgeGlow`, Zoe, 2026-10-31). See [docs/views.md](docs/views.md).

## 2.0's refresh is the screen's edge (2026-10-22, trial)

In the app, pull to refresh glows the reader's own band in off the
display's rounded edge (the stroke sits past the glass; only its halo shows) instead of the dot ring (`TriaEdgeGlow`, `setGlow`,
`NativeChrome.glowLight`), with feathered tips that reach the foot of the status bar at
the threshold, and a haptic swell into a click there (Core Haptics, `TriaPullSwell`, Zoe: Instagram's vanish mode). The web keeps the ring. See the
top of [docs/views.md](docs/views.md).

## One gutter, and a carousel that sits like a photo (2026-10-25)

**Every page on a phone has the same 14px side inset** (Zoe: "all pages /feeds
should have the same padding"), one token, `--gutter` on `.view` in the phone
block; every break-out (`.feed`, the lists, the rails) and the padding that pays
it back reads it, and the top bar's `--toolbar-pad` and `.auth-topbar` are the
same 14px. Don't reintroduce a per-page gutter. **A carousel is centred like
any Frame**: the photos stand in a row a gap apart, clipped to the box's rounded
corners, and slide, with "1/4" in the photo's bottom left corner at the tags'
size, white on a small dark blurred pill, so the reaction bar stays clean (dots
were tried under the photo and on it the same day). It is a position, not a
tally, so the no-count rule doesn't reach it. The hand-of-cards peek is
gone. See docs/data.md under the carousel.

## 2.0's polish pass: one button, one share, a first run (2026-10-22)

**THE BUTTON.** Every button in a page is one material at two weights (Zoe:
"every button in every page should have this new style"), declared once early
in app.css: **`.publish-fill`** is a commit (glass fill, one hairline
`--pill-edge`, the reader's band washed under the words at `--pill-wash` 0.3,
page ink) and **`.pill-quiet`** is every other button (same glass and hairline,
no band; `.is-on` takes the wash for a chosen RSVP or card background).
Components own geometry only; page-wide pills are 52px; both weights press
through PRESS_TARGETS. `.is-solid`, the ring mode, the tinted-glass list, the
dead phone FAB and speed dial, the dead `.modal` system and the native
page-button bridge are deleted. The native bar's commits wear the same wash
(`washFill` → `spec.wash` in `TriaBand.apply`). See docs/design.md's top.

**Share profile is a QR sheet** (Zoe, 2026-10-24: "add QR sharing instead of
the apple share sheet"; it was the system sheet from 2.0's "remove all the qr
code bullshit", which took out the story-card profile card and its four
backgrounds). `shareProfile` opens one `openSheet`: the code with NO plate
behind it, in the page's ink (Zoe: "bright, without a second background"), so
dark on paper and light on ink, then the name and @handle, then Share link (the
system sheet, through `handOver`) and Copy link. Level M, a four-module quiet
zone inside the SVG, whole device pixels to a module (`qrSvg`,
`sizeProfileCode`), and no logo or tint: it was read back with Vision in both
themes. **The modules are GOOEY** (Zoe, 2026-10-24): a lone module is a dot, a
run a pill, inner corners filleted so neighbours melt, and the three eyes are
soft squares; read back with Vision again, versions 3 to 6, both themes. `js/vendor/qr.js` is back, untouched from its checked version. Own-POST
story cards stay, and are simpler (Zoe, 2026-10-24): **no colour options**,
the card is the device's light or dark (`StoryCard.deviceScheme`, pinned as
the sheet opens), the post set straight on the page's paper with **no card,
no hairline, no shadow**, the app's type (serif headline, Oxygen Light note),
the teal wordmark at the foot, and the photo full column width with a soft
corner. The sheet is titled Share post and is two rows, **Save image and Copy
link: Share to Instagram is gone** (its Swift methods, Info.plist scheme and
`metaAppId` are left with no caller). A Frame's card draws its poster, not
the clip, and a song goes out as a link (it had no words, so its card was
blank). **An essay is set as an essay**: the note crosses as its h1/h2/p
blocks (`cardBlocks`, `FLOW` in storycard.js), shrinks only to a readable
floor (`bodyMin`), and past it fades out under the feed's Read more curve and
ends on a whole line with an ellipsis. **In the app the system sheet is UIKit's** (`TriaShare.shareLink`, which
`shareOrCopy` tries first in the native shell): WKWebView's `navigator.share`
opened nothing from a menu row, so it is only the web's now.

**First run.** Signup's @handle fills itself from the display name until you
type in it, cleans what you type, and says "taken" as it settles
(`wireHandle`, `Store.usernameFree`), on the claim screen too. An empty My
Circle offers Find people and circles and Invite a friend (your own profile
link, "Add me on Tria"); an account with no friends and no songs gets no On
repeat rail; empty Chats offers Start a chat; your own empty profile offers
Write your first post and, while bare, Add a photo and bio.
