# The tab bar, the header, the sidebar and swipes

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## No sidebar (2026-12-31)

Zoe: "get rid of the menu, the circles icon goes to circles page". The three circles
on My Circle's bar are a link to `#/circles` (`circlesBtnEl`, `.toolbar-circles`), and
the sidebar is gone with everything it was: the drawer, its left edge swipe, the
Duo's standing copy (`syncSideDock`, `data-dock`), its lists of Favorites, circles and
People, and the feed narrowed to one of them. Every section below that speaks of it is
history; the code is in git. `sideEdge` in TriaViewController.swift still claims My
Circle's left edge and calls `window.triaOpenSide`, which no longer exists, so the
swipe does nothing (and never goes back, as on any tab). The **side** tip is titled
Circles now, and going to `#/circles` spends it.

## An iPhone Duo, open and closed (2026-12-29)

Zoe: "make sure duo support is fully uxui hig designed and up to standard. the
sidebarmenu should appear on horizontal tablet mode and the nav needs to be
audited and corrected for open and closed models". Needs a new binary for the
native half; on an older one the web half still works.

- **Three shapes.** Closed: 466x678, the page 382 beside the strip. Open
  upright: 669x951, the phone's layout with the bar at the foot. Open on its
  side: 951x669, the page 867 beside the strip, so it crosses the 681px
  breakpoint and used to get the website's empty nav column and no header.
- **Open on its side, the sidebar stands** (`syncSideDock`, `.side-dock`,
  `html[data-dock]`): the same rows as the drawer (`feedSideHtml`,
  `wireFeedSide`), 272px, on every page but the games, welcome and signed out.
  Friends, the circle or the person you are on is lit. While it stands there is
  no hamburger, no drawer (`triaOpenSide` returns) and no swipe between tabs.
- **The sidebar is the screen's shape** (Zoe: "should match the edges of the
  duo"): 8px off the top, the side and the foot (`--dock-in`), its corner the
  open Duo's 55 less that, its rows capsules.
- **What comes over a page stands over that page**, not half over the sidebar:
  sheets, menus and the toast take the column's middle. The native comment and
  message bar does too (`shift` in `postBarSpec`, `centerConstraint`; an older
  binary centres it on the page). In a sheet the bar is 504px at most, 8px
  inside the sheet's 520. A Moment stays in the middle of the screen.
- **The header is the phone's there too**, native, over the page's column.
- **A change of shape measures again** (`reshape`, NativeChrome): the header and
  the post bar at once and once more after 500ms. The tab swipe's pictures are
  dropped (`pager.forget()`), and Explore circles watches its own box, since the
  sidebar takes its column after the window's `resize`.
- **A keyboard that goes without saying so** (`healKeyboard`, `TriaKeyboard`):
  the tab bar was once left hidden on every page after signing in and folding.
  A missed `keyboardWillHide` is the likely cause, not a proven one. The bar is
  meant to be down while a field is focused, and comes back as it is let go.
- **What runs off the side fades** over 26px at the strip: the Moments rail, the
  circles' field, Discover's tag chips.
- **Mini City is the one page that runs under the strip** ([mini-city.md](mini-city.md)).

## The bar on its side, on an iPhone Duo (2026-12-24)

**Closed, an iPhone Duo stands the tab bar in a strip down the right**, with the
clock and the camera (iOS 27.1, `UITraitCollection.verticalBarEdge`; open in
landscape does it too). Zoe: "the side navigation on a closed duo is fucked". The
page ran under the strip, a screenful was reserved under every page, no tab took
a tap, and the tint and the dot were the system's. Needs a new binary.

- **The page stops short of the strip.** `clearSides` (TriaViewController) hands
  the left and right safe area to `WKWebView.obscuredContentInsets`, so the
  layout viewport is what is left (382 of 466) and every fixed element, `vw` and
  `innerWidth` follows. No rule in app.css has to know. On any other phone in
  portrait both are 0 and nothing changes.
- **`TriaSideStrip` paints the strip in the paper**, over WebKit's own white fill
  and under the chrome. That is layer `zPosition` (strip 1, `chromeZ` 2), so a
  new native bar over the web view sets `chromeZ` too. When a sheet or the
  lightbox dims the page, `veilInk()` sends its colour as `setChrome`'s `veil`.
- **On its side the capsule is NOT inside the `UITabBar`**: the system draws it in
  a floating container beside it. So `TriaTabShell.hitTest`, the tint and
  `shrinkBadges` go by the whole controller, never `tabBar` alone.
- **`reservedBottom()` is the home indicator and the clearance** there, not a
  measure down from the bar's top. `setTabs` and `chromeMetrics` carry `side`
  beside `bottom`; `stampMetrics` puts it on `html[data-side]`, which app.css uses
  only to fade the washes out before the join.
- **To look at it**: a simulator on the iOS 27.3 runtime, `simctl io <udid>
  screenshot --display=1` for the closed screen. simctl can't fold or unfold it,
  Device Hub's buttons do.

## The tab you're on is solid, and no tab has a label (2026-11-05)

**Like Instagram** (Zoe; picked in https://claude.ai/artifact/7jHUB4GeuiKsUczsQqkytd).
Each tab's `<key>On` in ICONS is its outline grown solid: My Circle is now a
BUBBLE (the Moments mark's larger one alone, its shine cut through when solid;
the ring and dot is in git), Discover is a MAGNIFIER since 2026-12-31 (Zoe: "I
feel like discover should be a search icon no?"; `search`, and `searchOn` is the
same lens at a 3 stroke, never filled), Chats' two bubbles part on a seam, Profile fills.
Natively it is the item's `selectedImage` with no title (the label is its
`accessibilityLabel`); on the web capsule the solid svg sits before the outline
and shows only on `aria-current` or `--under`, and `.nav-label` is hidden there
(the desktop sidebar keeps its words). **Holes are plain SVG `<mask>` (cut only:
white keeps, black takes away) and `<clipPath>`**, which TriaSVG learned for
this, because the bar's images are templates and a hole painted in paper would
come out as ink. `svgIcon` suffixes ids per copy.

## Swipe between the tabs (2026-11-01)

**Drag sideways on any tab and the next one comes in beside it, like Instagram**
(Zoe: "smooth and on brand and pretty", `TriaPager` in TriaChromePlugin.swift, app
only). One to one with the finger, past 30% of the width or on a flick it goes, and
a critically damped spring settles it. **Only pictures move**: the web view never
does (its frame is reset on every layout, and the bars are its subviews), so a
finger picks up `scrollView.snapshotView` of the page and the neighbour is the last
picture of that tab, or paper and its glyph if unvisited this launch. **The route
goes across on the lift, under the pictures**, and the arriving one dissolves off
once `pagerPainted` says the page drew. **Nothing is drawn between the pages** (a
glow of the reader's band was tried and removed the same day, Zoe: "remove the color
glow keep it simple"); past My Circle and Profile the page rubber-bands onto paper.
The title, discs and material fade with the page, never travelling (`setPageFade`).
**`window.triaSwipeAt` decides at touch-down**: a tab, the bar up, no sheet, no
caret, and nothing under the finger that owns a sideways drag, read off the page
(a `touch-action` other than auto, or a box that really scrolls sideways), so a new
rail needs no list. Only My Circle and Discover are pictured scrolled down
(`TAB_SCROLL`, the others open at their top). The edge swipes keep their edges: back
and the sidebar win, the pan waits on them. No haptic: it changes only what you are
looking at. See [docs/navigation.md](docs/navigation.md).

## Swipe a message to reply (2026-11-01)

**Drag a bubble or photo sideways, either way, and past 60px it arms** (Zoe:
"like imessages", who asked for left; iMessage's own is rightward): it follows the
finger, stiffens, a LIGHT haptic and the arrow light up, and the lift springs it
home and calls `setChatReply` (`wireMessages`, `.msg-swipe-mark`, members only).
`touch-action: pan-y` is what lets it share a thread with the scroll.
**The row never leaves the screen** (2026-11-10, Zoe: "replies often go out of
bounds"): it travels only into the room it has (toward its open side up to the
arrow, which waits at that end of the row and holds still; toward the closed
side only into the gutter), and the FINGER's distance arms it, so either way
still replies. The reply chip is `.postbar-msgreply`: from 2026-10-29 it was
found by `.postbar-reply`, which the comment edit's hidden chip also wears, so
no chip ever showed. While a chip waits the thread's foot grows by it
(`syncAnswering`, `body.chat-answering`). Every chat page holds its header
(`holdsHeader`, `#/chat*`): none has a tab bar, so a read down the Chats list
took the only way out. `messageGist` is what a message said, for the list's
preview, a reply's quote and the chip, never a raw URL.

## The + is the tab bar's centre; Chats is a bar button (2026-11-05)

**The tab bar is My Circle, Discover, +, Updates, Profile** (Zoe). The + is an
ACTION, not a place (NAV's `action: true`, route `#/new`, `ICONS.newTab` at a
2.3 stroke to sit with the solid tab marks): a tap raises the New sheet and lights
nothing (`shouldSelect` returns false for it, app.js's tap handler calls
`openComposeDial`), and **a swipe between the tabs goes straight past it**
(`TriaPager.wear` keeps places only). On the web it is a button in the phone
capsule (`.nav-link--pill`, `.nav-new`); the desktop rail has New at its foot. No
top bar wears a + any more (`composeBtnEl` is gone).
**Updates is the tab and Chats is the button on the RIGHT of My Circle's and
Discover's bars** (Zoe, the same evening: "updates is MUCH more active than
messages and I dont want to have a mostly empty feed on the tab bar"; for a few
hours Chats was the tab and Updates the bell). `chatsBtnEl(from)`,
`.toolbar-chats`, the chats glyph with its dot `.toolbar-dot` kept by
`syncNavDot` and read natively by `dotInk`; the Updates tab's dot is
`setDots({ '#/updates' })`, solid `bellOn` where you are. The tab Chats was
opened from (`chatsFrom`) is where the Chats list's back chevron goes; the
filter and New chat share its right. **The tab bar is on the tabs and nowhere
else** (Zoe, 2026-11-06: "just having no nav and the back button above"): a
tab's own page and the pages the + opens (the composer, New circle; the
composer's way out is the bar) have it, and every other page, Chats, a chat, a
friend's profile, a circle, a post, a list, a setting, has none and goes back
by its top bar's chevron, as a pushed page does in any iOS app (`tabbedRoute`,
`body.nav-off`, read by the phone nav's CSS and `NativeChrome.sync`). It
replaced, a day later, lighting no tab on Chats and a friend's profile with the
folded bar wearing Chats' mark or the friend's face (5648550: `hereFor`,
`facePixels`, `calmLens` hiding private `_UITabBarPlatterView` layers), which
leaned on private view names. On desktop Chats is still a sidebar row (`rail:
true`, never a native tab, never swipeable) and the sidebar is always there.
**Both My Circle and Discover lead with the sidebar's mark** (`sideBtnEl`,
`.toolbar-side`); while Discover's search is open that mark is the back chevron
that empties it. **The filter leads on Updates** (Zoe: the tabs you own), and
stays on the right of Chats; a profile has none since 2026-11-07 (its type tabs). With five
tabs the controller ran 10pt past each side of the screen (`tabReach`); that went
when Updates first left the tab bar.

## My Circle's sidebar (2026-11-01)

**Explore circles is a row under Friends** (2026-12-31, Zoe: "make the circles under
friends on the sidemenu not a place card"), in the drawer and the Duo's dock, to
`#/circles`; no circles to explore, no row. The live card led the menu, untitled, for
an hour before it ("nvm just the regular button").

**A circle or a person is a way to their page, not a pick** (2026-12-20, Zoe:
"tapping a circle or user in the leftsidemnu should just go to that page instead
of filter the feed"): a circle row goes to `#/c/<slug>`, a person's to
`#/u/<username>`, through `goKept` (close's callback has no user activation).
Friends still picks the whole feed. The `c:`/`u:` filter machinery below
(`feedMatches`, `feedPool`) stays but nothing sets it now.

**The three circles on the bar's LEFT (Zoe, 2026-12-31: "make the sidebarmenu icon
the circles icon"; an uneven hamburger until then, still `ICONS.sidebar`) slide a tall panel in off the screen's
left edge**, on My Circle and Discover (the right, My Circle only, until
2026-11-05, when the bell took the bar back; a pick from Discover goes to My
Circle reading it, `pickFeed`) (Zoe: "like reddit almost", `openFeedSide`, `ICONS.sidebar`,
`.sheet-scrim--side`; a blur was tried and removed the same day, then came back
subtle on 2026-11-04: `--glass-blur-veil` (6px, 0 under Reduce Transparency)
under a lighter 22% dim, the radius fixed so only the scrim's opacity fades): Friends (the whole feed),
**Explore circles** (a way to `#/circles`, not a pick; Zoe, 2026-11-08), every
circle you're in by name, then People, friends and follows as one list (Zoe:
"friends can include following"), each alphabetical. Circles and People are
small Oxygen labels that fold (Instrument was tried and taken back the same day); People starts closed unless your pick is in it. It is `openSheet` with `side`, so its focus trap, the chrome
standing down and the swipe away (`dragToClose`'s `side`) are the sheet's. A pick
is an `activeFilter` key, `c:<id>` or `u:<username>` (`feedMatches`), so the
wordmark's place names it, not a control,, a tab re-tap clears it and the New posts capsule still works.
**A circle is the one pick wider than the feed**: `Store.feed` keeps a circle's
posts to you and your friends, the sidebar reads the whole room (`feedPool`),
strangers' posts too. A row stays listed with no posts in it.
**It starts at the foot of the status bar** (the clock used to straddle its
edge). **A swipe in from the left edge opens it on My Circle and Discover, never
back**, and a drag left closes it: native (`sideEdge` in
TriaViewController.swift, calling `window.triaOpenSide`), because
`allowsBackForwardNavigationGestures` gives WebKit that edge for back whenever
there is back history. WebKit's own swipes wait for it to fail; off `#/` and
`#/discover` it never begins.

## The header is the CSS band, the buttons native glass (2026-11-06)

**In the app the top bar's material is `.topbar::before`, the web's own**
(Zoe: "make it all our hairline css on iOS, but the buttons still glass ...
that way the glass isn't always so bubbly and prominent up top"): a blur, a
whisper of paper and ONE 0.5px `--rule` hairline under it, there only once
content passes under the bar and gone on a read down, as on the web. Native
draws only the discs, the title and the wordmark on it; `TriaToolbarMaterial`
(Liquid Glass in 1.4, `.systemChromeMaterial` from 1.8) is deleted. The band
and the native title agree because both read the same rule off the same scroll
(`HEADER_SLACK`, `TriaScrollWatch.slack`). **A profile holds its header**,
yours and everyone's (Zoe: "have headers be sticky on people profiles";
`holdsHeader`), like a chat and an open search.

## 2.0: the version, and the web's nav (2026-10-22)

**1.9 shipped as 2.0** (Zoe: circles earn it). `MARKETING_VERSION` is 2.0 and
every "1.9" release marker in code and docs now says 2.0.

**The web nav is zoeallgaier.com's**, in Tria's glass (`renderNav`, "The nav
(2.0)" in app.css). One DOM, two shapes. **Phone (web, Android, an installed
PWA):** a floating glass capsule with a 1px `--rule` hairline, four tabs, icon
over label, the current tab on a soft neutral capsule, and it **tucks on a read
down** with the header (`nav--tucked`, set in `syncToolbarReading`; back on a
scroll up and at a page's foot). **Desktop:** the inset glass sidebar, its
wordmark ruled off by a hairline (`.nav-head`), the same neutral capsule for
where you are, and **New** at the foot, ruled off (`.nav-foot`). **One
New per shell:** the sidebar's New opens the New sheet
(`openComposeDial`, the old "+ Post" linked straight to the composer), and My
Circle's compose mark is hidden at desktop width outside the native shell. The
native shell never draws the CSS nav, so none of this reaches the iOS build.

## 1.8 is the nav going all the way native (2026-10-21)

**The bottom bar is a real `UITabBar` now**, in a real `UITabBarController`
that is a CHILD of the bridge controller (`TriaChromeBar` in
TriaChromePlugin.swift). The four tabs are empty clear pages and the web view
is never moved into one; `TriaTabShell` passes every touch that isn't on the bar
through to the page. That buys the system's Liquid Glass capsule, the lens, the
labels, Dynamic Type, and `tabBarMinimizeBehavior = .onScrollDown` (the bar
folds while you read down), with the same `setTabs`/`selectTab`/`setDots`/
`setChrome` contract as 1.4. The reserve only grows (a folded bar must not move
the foot of a page mid-scroll).

**The + left the tab bar for My Circle's top bar** (and your own profile's, 2026-10-23; Discover's; Chats', 2026-11-01; Updates' while it was a tab), Instagram-style: the
compose mark (a sheet and pencil, `ICONS.compose`), until 2026-11-05, when the +
went to the tab bar's centre (see "The + is the tab bar's centre"). The compose mark raises the CREATE sheet (`openComposeDial`, titled New since 2026-10-24, Share before it: a circle is created, not shared): Note (the pencil), Activity (Frame left it 2026-10-23, Zoe; a photo is the composer's attach bar),
and Daily (a sun, straight to its composer, there only while you haven't
answered) (Zoe, 2026-10-22; it listed every type and Music,
which was the attach bar again). Activity presses the composer's calendar button on
mount (`pendingAttach`); a post's type is still inferred. **My
Circle lost its filter** (an Instagram style dial on the wordmark was tried and removed, 2026-11-01); profiles, Discover and Updates keep theirs. On the
web the phone nav simply drops its round +.

**Updates left the chat list.** The Chats tab's dot is chats only; Updates has
its own, on its own tab since 2026-11-01.

**Discover had no title; its search field WAS the header** (until 2026-11-06,
when the field moved into the page, see "Discover's bar is every tab's bar").
Discover's filter dial is gone too, so it is always the gallery with every type
(`discoverFilter`/`discoverView` are constants, a stored `tria:discoverView` is
ignored).

**The top bar, cleaned up (2026-10-22).** No painted header: the native header
was the system's bar material (`TriaToolbarMaterial`, `.systemChromeMaterial`,
clean bottom edge, nothing hand-shaped; the CSS band since 2026-11-06), and the CSS band is a blur with a
whisper of paper. A faded edge (a gradient mask) was tried and removed: a masked
blur reads as fog, not as iOS's progressive soft edge, which a Capacitor web
view cannot reach. Plain glyph buttons are BARE at the
top of a page (just icons) and wear their glass once content scrolls under
(`syncBare` natively, `.topbar--bare .toolbar-btn` in CSS); tinted commits keep
their fill. **My Circle has no nameplate**: the italic Instrument "tria"
wordmark is centred on its bar (`mountToolbar({ mark: true })`, `#toolbar-mark`,
drawn natively from `icons/wordmark.svg` via `markSpec`), in the page's ink,
leaving with the header on a read down.

**One header on every page** (Zoe: unify every page header). Under a bar, no
page draws a big serif nameplate (`mastheadEl` still emits it as the visually
hidden `<h1>`, phone width only, `.masthead--keep` for the daily's prompt,
which is content). The page's name is the bar's centred title, up from the
first frame (`syncToolbarTitle`'s `past` is always true; natively the title
follows the wordmark's rule, `atTop || headerUp`). A profile's bar says the
`@handle`, the card says the name. The header leaves on a read down and is back
on a scroll up on EVERY route, and **the bar's buttons go with it** (Zoe,
2026-10-22; `.topbar--reading` on the two control slots in CSS,
`TriaToolbar.syncAway` natively, each disc faded on its own): dailies no longer hold theirs (profiles
do again since 2026-11-06). My Circle wears the wordmark and Discover the
search field in that same centred slot.

**Every secondary menu is one sheet in iOS's share-sheet shape**: openSheet's
panel and openBarMenu's card alike sit 6px in from the sides and from the
bottom of the SCREEN (not above the home indicator; the panel's foot clears it
inside), rounded 32px up top with a foot concentric with the display's corner,
and are ONE SURFACE: solid `--surface` and one hairline, no blur since 2026-10-23 (it loaded late), with
the rows straight on it, no fill of their own, each row inset 8px from the
panel's sides with a 24px soft corner on its pressed or chosen fill (Zoe,
2026-10-23: "round and pad this"). A card inside the panel was tried and removed
(Zoe: padding in padding). **The block must stay BELOW the sheet's older rules
in app.css**: it once sat above them and their `.sheet-items` glass won by
source order. Grab handle, a centred italic Instrument Serif title (2026-10-23), NO
Cancel (a tap outside, Escape, or a pull down: `dragToClose`). A `dock`
("Done") is a soft pill at the panel's foot. A radio set shows a check, not a
fade. The Create picker is that sheet's list.

**The CSS glass is SIMPLIFIED** (tokens.css, the `--glass-*` block): a thin
fill, the blur, one hairline, and nothing else. No specular rim, no drop
shadows, no saturate(). **Keep the blur**: a fully flat pass was tried the same
day and Zoe asked for the blur back. The token names stayed so every rule
simplified untouched.

**Music is a sixth post type, `song`** (`supabase/add-song-posts.sql`, a
`posts.song` jsonb in the listening status's shape, minus `at`). **Posting a song
IS having it on repeat** (Zoe, 2026-10-22): the New sheet's Music row is its door
(Zoe, 2026-10-23), and Music is its OWN publish page, like the Daily's: the composer's `song` family (`fieldsFor('song')`), just the song search and Share, no headline, note, tags, attach bar or audience (always your circle), posting no longer auto-pins it, every way in (Discover's +, a profile's song pin) opens the composer's song
search (`goListening`), Share also sets the listening status (not for a
hand-picked audience), and Discover's On repeat rail is each person's newest
Music post (no week limit since 2.0), opening the post (`songPostsOnRepeat`).
`#/listening` survives only as the fallback without the column. The composer's speaker button opens a
song search (`lookUpSongs`, shared with `#/listening`), the card draws the track
as a row linking out (`songTileHtml`), and its hue is butter (`--type-song`).
Everything Music is hidden until `Store.songsReady` sees the column.

## 1.4 is the chrome going native

The nav — tab bar, compose **+**, the top bar's buttons — becomes real UIKit in
the system's Liquid Glass, around the webview that still draws every page. The
web keeps its CSS glass unchanged. Plan, contract and traps:
[docs/native-chrome.md](docs/native-chrome.md).

**All three stages have landed** (`ios/App/App/TriaChromePlugin.swift`,
`NativeChrome` in app.js, the gate at the end of app.css): the tab bar, the +,
and the top bar's controls. **The menus they drop are the web's own card again
since 1.8** (`openBarMenu`; controlSpec sends `menu: false`), and Edit profile's
music pick is its sheet in every shell: Zoe's call, so the secondary surfaces
aren't all the system's glass. The `UIMenu` path (`describeMenu`,
`presentMenu`, `attachMenu`) is still in the tree with no caller.
**The post card's •••, the repost circle beside it (2026-08-30) and the
profile's colour ring (2026-09-10) went back to the web sheet** in the app as
well (`openPostMenu`, `openRepostMenu`, `openAccentSheet` in app.js) — they no
longer try a native menu at all; the colour ring because the sheet shows the
colours off and a menu row can't. See "A menu the page asks for" in
[docs/native-chrome.md](docs/native-chrome.md).

The page's own primary acts were native too (`PAGE_SEL`, `TriaPageButton`),
one by one, until **2.0 painted every page button in CSS** (THE BUTTON, below)
and the whole bridge was deleted. Not native, ever: anything in a page.

**The band crosses as one of three things**, sorted off the stops themselves
(`bandFill`): a reader's accent is one colour and tints the glass, Tria's own
ramp is two (peach to rose) and stays a thinned gradient UNDER the material, "no colour" sends
nothing and the button is plain glass wearing the system's `.label`. Only a tint
carries its own ink; the other two take `.label`, which is how the same code is
black on paper and white on ink. **The round + is the one control that turns
Tria's ramp down** and takes it as no colour: four hues need a capsule to travel
across, and a 56pt disc is not one. Every capsule still wears it. **On "no
colour" the + and Add yours on the BAR wear the neutral** (`--mono-band` as a
tint, `--mono-ink`, see `monoWear` in app.js), the paper's opposite, rather than
plain glass; Share Tria and the gate's submit stay plain, and the two painted
commits wear the same neutral in CSS.

The PIECES THAT HOLD A CARET are native too, and they are the one place native is
more than a face: a field cannot be borrowed from a hidden element, so the
`UITextView` in a post page's COMMENT BAR, the `UITextField` in a circle's FIND
BAR and (until 1.8 made it a web bar) the one in DISCOVER'S SEARCH were real, and every keystroke is written
back into the web element that is still the model. All of them needed a way DOWN
off the keyboard built by hand (`TriaKeyboardDismisser`) — a tap on the page
reaches a page with no focus to lose — and the comment bar's leading avatar turns
into a discard mark while you type. The comment bar and the find bar are ONE
class doing two jobs (`kind` swaps the two ends and the field, nothing else); the
find bar was left web at first, on the argument that it had no growth and no send
to gain, and that looked at the wrong half of the bar — what makes the class
necessary is that the bar sits ON the keys. The mention picker stays web (a list
of friends is app vocabulary) and is the only thing that does.

**And the PAGE has to answer the keyboard too** (2026-09-18). The bar rode the
keys and the page under it did not, so the last screenful of a thread sat behind
them with no way to scroll to it. A keyboard raised for a NATIVE field is
invisible to the web view — `visualViewport` reports the same height either way
— so the plugin measures it (one observer, `keyboardInset`, the reach past the
safe area) and app.js does two different-sized things with it: a RESERVE on
`#view` on every route, which makes covered content reachable, and a SHIFT
clamped to what is actually covered, only while one of our own bars holds the
caret. See "What the keyboard stands on" in [docs/native-chrome.md](docs/native-chrome.md).

The top BAR's MATERIAL is native too, and it is real `UIGlassEffect`, not a
hand-painted copy of the CSS: the copy read as fog, and the system's own scroll
edge effect provably cannot be reached from a Capacitor webview (it draws in the
inset Capacitor pins to zero). One pane, three of its four specular rims pushed
off-screen, collapsing to the status strip when the bar tucks away. Its TITLE
had to follow it native — glass is a layer above every web pixel, so a web-drawn
title under it was blurred — which is why the app ships `oxygen-700-latin.ttf`
beside the woff2 and registers it with CoreText at runtime. **Replace the web
font and you must convert the TTF too.** Native is a RENDERER: app.js holds the
route, reads the bar off its own DOM, measures every control and the title and
sends the rects, and native puts glass and type there and hands taps back. The CSS chrome is the default and stays the fallback —
`html[data-chrome="native"]` goes up only after the plugin answers, so an old OS
or a plugin that failed to compile in navigates exactly as 1.3 did.
