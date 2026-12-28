# Profiles, charms, colour and first run

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## Mini City's animal charms, and the Mini charm earned (2026-12-20)

Zoe: "make cute charms for all of the animals on mini city and tapping them
earns you the charms. kind of like the mini charm. also make the mini charm
earnable when you customize your character". **Thirteen animal charms** in
`CHARMS` (`CITY_ANIMALS`: fox, rabbit, reindeer, mallard, magpie, heron,
dolphin, orca, humpback, gull, hawk, goose, starling; keys never move). They
are **pixel art in the Mini charm's way**: hand drawn portraits (`PIX_ART`, a
palette letter a pixel, `h` a mirrored half for the faces) in the city's own
palettes with the city's dark outline (`PIX_K`, pixCanvas's rule), never a
heart's colour. `pixArt` turns one into a path a colour, so it is drawn ONCE
into the charm sprite as any line charm is and worn as a `<use>`
(`.charm--pix`: no ink, no halo, as a sticker); a locked tile wears its
silhouette (`-sil`, the muted locked ink). Fixed keys, not stickers: no
upload, not in the fifty. **Earned by a tap on the animal** in the city:
`{cd: found, kind}` (the city's `spot`), kept on the device as Mutuals is
(`tria:found:<id>`, `foundAnimal`), and its unlock rises over the city at once
the first time (else the next look, `noticeCharms`). Lines: "You spotted a fox
in Mini City.", "Ava spotted a fox in Mini City.", "Spot a fox in Mini City."
on a locked tile. The picker shows them as their own group under yours,
**Spotted in Mini City** (`.charm-grid--city`). There a locked tile says only
"Spot a rabbit." (the heading has the place; 2026-12-27), and a worn tile's check
sits in the corner, clear of the art. **They need
`supabase/animal-charms.sql`** (`Store.animalCharmsReady`, asking
`charms_valid(['fox'], <zero uuid>)`; checked false on 2026-12-20): until it
runs they are hidden and a tap earns nothing.

**The Mini charm is earned** (`earnMiniCharm`): the first Mini saved in the
maker (a Move in, or a Done with changes: the city's `{cd: home}`) raises the
same unlock, your Mini drawn as the hero, My Mini, "You made your Mini.", Add
to my photo (or Wear it instead of …) and Not now. Once a device
(`tria:mini-earned:<id>`); a Mini charm you already have earns nothing. With no
Mini the picker's My Mini tile is a locked one, "Make your Mini in Mini City.",
and still goes there.

## The Santa hat charm (2026-12-20)

Zoe: "add a santa hat tria charm like our bat". A line charm in `CHARMS`, key
`santa`, named Santa hat, `free` as the bat is: held by everyone, so it never
raises an unlock or joins the welcome, and its lines are "Merry Christmas." (the
face held up, a share). Drawn in the charms' solid style in the same 48 box with
the same four trims, in three solid parts as the sprout is (Zoe, same day:
"redesign and simplify make it on brand"): a leaning cone whose tip hooks over
onto a pom-pom, and the fur band a bar under it. The first drawing, a hollow
band and a heavier cap, didn't sit with the set. **It needs `supabase/santa-charm.sql`**: the database's `charms_valid`
allows only fixed keys, so until it runs the picker leaves the hat out
(`ready` on the charm, `charmOffered`, `Store.santaCharmReady`, which asks
`charms_valid(['santa'], <zero uuid>)`: false before the file, true after;
checked false on 2026-12-20, then **confirmed run** the same day: anon `rpc/charms_valid` with
`['santa']` answered true). Stays all year, as the bat does.

## Your Mini as a charm (2026-12-19)

**Zoe: "make it so I can make my mini a charm".** It is a **sticker charm**: Mini
City draws it (`charmShot`, the head and shoulders on nothing, through
`miniFace(mini, null, 'charm')`, the face's own frame), and it is uploaded with
`Store.uploadSticker`, so it is worn, held to delete, counted in the fifty and
seen by everyone as any sticker is. No SQL. `makeMiniCharm(mini, have)` draws
and uploads it, or hands back the one you have if your Mini hasn't changed.
**The charms picker** has a **My Mini** tile (`.charm-tile--mini`) just before
New charm: your Mini drawn as the charm while the sheet opens (breathing until
then), a tap uploads and wears it. Hidden while you hold it (`syncMini`), back
when you delete it. With no Mini it says Make your Mini, In Mini City, and goes
there. Your Mini charm's tile is named My Mini; to everyone else it is a
sticker. **Mini City's Share sheet** has **Make it a charm** (`useMiniAsCharm`,
worn at once, "Your Mini is a charm now."; with two on, a sheet asks which one it
replaces, `wearMadeCharm`, 2026-12-27). **It follows your Mini** on this
phone: `tria:mini-charm:<id>` keeps the sticker key and what it was drawn from;
a Mini saved in the city (`refreshMiniCharm`, next to `refreshMiniFace`) checks
Storage still has it, draws the new one, uploads it, swaps it where worn and
deletes the old file. Deleting the sticker ends it. What it was drawn from
includes how (`MINI_CHARM_DRAWN`, 'bust'). The whole Mini was tried on
2026-12-20 (Zoe: "the full mini") and put back the same day ("ok fine use the
bust"): at a byline's 27px its face was lost. A whole Mini charm made that day
is redrawn as the bust at the next Mini saved.

## Edit profile's head, and a smaller face (2026-12-24)

**Zoe: "make pfp smaller on prfiles and the edit page", then "the buttons just
need to be redesigned to fit better".** Photo, Theme, Fonts and Charms sit two
by two beside the face (`.pf-head`), a mark and one word each, the block exactly
the face's height; the four stacked pills had stood twice as tall as it. The
Charms button no longer repeats the two you wear, they are on the face beside
it. (The words beside the face and the buttons below was tried first and taken
back the same hour.) **The face is one size on both pages and a circle's**,
`--face-size` in tokens.css (106px on a phone, about 135 before). A circle's own
form keeps its bigger photo and stacked rows.

## Fonts (2026-12-24)

**Zoe: "add fonts as another option under theme in edit profile", "micro and
crimson are body options the rest replace instrument".** A **Fonts** pill under
Theme (its mark an Aa in your title font; not on the first run) opens the fonts
sheet (`openFontSheet`), the Theme sheet's swatches four across in two groups.
**Titles**: Instrument, Handjet, Unifraktur, Glass. **Body**: Oxygen, Micro 5,
Crimson, Playpen. One row of four each. (**Zoe, 2026-12-27, took out** Fraunces,
Jacquard, Datatype and Baumans from the titles, and Figtree, Instrument Sans,
Zilla and Plex from the bodies, files and all. A phone still holding one falls
back to Tria's own.) A tap lands at once on the page
behind and the sheet stays until Done, so a pair can be tried together.

**Per device** (`tria:fonts`), as Background color is: it is how you read Tria,
and nobody else sees it. `paintFonts` stamps `--font-title` and `--font-body`
on `<html>`, and index.html stamps them again before the first paint
(`tria:fonts-css`). **Every font rule names one of those two tokens, never a
family.** Mini City copies them off the root as it does your colours. The
wordmark, the share cards, the two games and the admin keep Tria's own type.

The faces are Google's subsets in `css/fonts`, declared in tokens.css and
fetched only when worn. `size-adjust` (iOS 17 on) brings each x-height near the
face it replaces, so no size in app.css changes. The titles have no
italic, so the upright answers for it. Unifraktur has no accented extras; those fall back to
Instrument. **Native** (needs a new binary; an older one stays in Oxygen): the
bar's title, pills and message fields take the body through `TriaFace`, off the
toolbar spec's `face`, from ttf copies whose `scale` is the same `size-adjust`,
kept equal by hand.

## Your Mini as your photo (2026-12-15)

**Zoe: "build an option to use my mini as my profile image on my profile
since this changes the photo picker make a tria style menu for this".** Edit
profile's New photo row and its face open **THE FACE SHEET** (`openFaceSheet`):
the Theme sheet's swatches two across at 96px (`.swatches--faces`), titled
Profile photo. **Photo** wears your photo if a photo is what you wear, else a
camera, and opens the file input INSIDE the tap (a file input only opens for a
gesture). **My Mini** breathes (`.is-drawing`) while its face is drawn, then
wears it; with no Mini it says Make your Mini and goes to `#/games/triacity`.
The ring is on the one you wear. Edit profile holds a Mini face for Save as it
holds a crop (`pfMini`, `pfShot`); the first run saves it at once, and with no
Mini on the phone (a new account has none) goes straight to photos as before.

**The face is drawn by Mini City**, since the Mini lives only in its code:
`miniFace` makes a frame at `games/triacity/index.html?face` out of sight
(`.mini-face-frame`, 1px in the page: WebKit may starve a frame off screen),
posts `{tria: face, mini, id, bg}` on `ready` and takes `{cd: face, src}`.
`faceShot` is the big Mini standing, 32 of its pixels square at 16 a pixel
(512, a face's size), topped two pixels over its first inked row so a hat or
an afro is never cut, over a fall of `miniFaceBg`: your accent lit 30% at the
top, Tria's ramp for Tria or a photo theme, a pale grey for None. **All of it
in the Mini's pixels** (Zoe, the same day: "that dont look sharp enough"; the
first cut was a JPEG over a smooth gradient, which smeared the outline): the
fall is sixteen bands two pixels deep, and it is a **PNG**, the one face that
is. `Store.updateAvatar` uploads a PNG face as `avatar-<time>.png`, and app.css
draws `img[src*="/avatar-"][src$=".png"]` (and its data URL in the moment
before) `image-rendering: pixelated`, so it keeps hard pixels at every size,
for everyone. About 11KB, 40ms a face in WebKit. `?face` starts no city, weather or loop and says
`ready` without waiting for a frame. Your Mini is `myMini`: the newer of this
phone's `triacity.home.<id>` and the account's `city_homes` row.

**It follows you, on this phone.** `tria:mini-face:<id>` keeps the avatar URL a
Mini face became and what it was drawn from; while your avatar is still that
URL, a Mini saved in the city (renderGame's `home`) or a new Theme
(`applyAccent`, and `onOwnAccent` repaints Edit profile's held face) draws and
uploads it again (`refreshMiniFace`). A photo picked after ends it. To everyone
else it is an ordinary photo. `useMiniAsFace(mini)` does the whole of it in
one call (draw, upload, keep, toast, true or false), for Mini City's Share.

## A profile's face is held up on a tap (2026-12-12)

**Zoe: "add tapping a charm or pfp to expand it prettily on someone profile
page".** `wireFaceView` makes a profile head's face box (`.charm-face`, or the
bare `.account-photo`) a button, a charm on it too; a tap opens
`openFaceView`: the box FLIPs off the page (charms riding the rim) onto a
`.face-view` of SOLID paper (z 260, locks the page so native chrome stands
down), photo at `sizedSrc(…, 640)` swapped in once decoded, the name in the
italic serif, and a `.fv-charm` row per worn charm. **One line a charm**
(2026-12-15, Zoe: "your sticker their sticker all of it is slop I want one
line for each and it should be correct based on whos pfp im looking at"): no
charm name over it, one sentence from `faceCharmLine`, said of whoever's face
it is: yours in the unlock's words (`got`, "Your sticker."), anyone else's by
their name (`FACE_CHARM_LINE`: "Ava posted for the first time.", "Ava's
sticker."). Save and Share were reworded with it: the Send sheet is "Send your
charm" or "Send your sticker", the message says the charm in your voice
(`CHARM_SENT_LINE`, "I answered the daily."; a sticker goes with no words),
a full stack is "Your charms are full. Delete one to make room." **Simplified the same day** (Zoe: "no opacity and sparkles,
simpllify it all"): no fades, no blur, no lit charm, no stars, no pull down;
a tap or Escape flies it home, route() drops it (`dismissFaceView`). No photo
and no charms: no tap. **Save** (Zoe: "allow for saving charms to your own
charms stack"): someone else's STICKER charm has a Save pill (`saveCharm`):
its PNG is fetched and uploaded as a sticker of yours (`Store.uploadSticker`),
so it joins your picker's stack on every device, not worn until picked; the
line charms are earned and have none. Fifty is still the cap. Never on your
own face (Zoe: "I dont need to save my own"). **Share** (Zoe: "I want to be
able to share them when I tap my own", then "share via tria messages"): on
your own face every charm has Share (`shareCharm`), the circle invite's
sheet: friends ticked, then Send, each a DM holding the charm as a photo
(`charmCard`: drawn on your paper as a JPEG, since a message photo's small
copy loses transparency) with its name. Its row **More ways to share**
(`shareCharmOut`) is the system sheet: a sticker's PNG, or a line charm drawn
alone at 512px in its worn ink (`charmPng`), with your profile link, through
TriaShare's `shareLink`, which takes an `image` since this date (**needs a
new binary**; an older one shares the link alone); the web shares the file
or saves it. A sheet's close lets go of the page, so the Send sheet's
`onClose` locks it again while the face is up. **Share and Save are THE
BUTTON's quiet pill and BOLD** (Zoe: "most others are bold"): `.fv-act` sets
geometry only; a `font` shorthand there had turned them regular.
**The audit, same day** (Zoe: "do a uxui design audit and make sure its on
brand"): the person's wash (`.ambient`, the body's `--wash-band`) shows
behind the face as on their page; the name is `.account-name`'s upright
serif, not italic; a bare x (`.fv-close`, the Moments viewer's) is the
visible way out and takes focus; the flight is the lightbox's 480 and 260
with no haptic; rows on the 14px gutter; your own charms read in the
unlock's `got` words; a busy button is `aria-disabled`, never `disabled`
(a disabled button hands its tap to the backdrop in WebKit and closed it).

## Charms: solid, in a heart's colour, on every byline (2026-11-12)

**Zoe: "make pfp in feeds a bit bigger, and add everyone's charms. keep
syntax clean for loading"**, then "bit bigger for both, then make charms
bigger to compensate". `bylineEl`'s face is `.byline-avatar`, 50px (40
before; `AVATAR_PX` and the warm-up read it), and wears its author's
`charmsOnFace` in a `.byline-face` box only when they wear some. There a
charm is **54% of the face** (27px, Zoe: "27"; 24px for an afternoon; at a profile's share it was 18px of
specks), on the same rim points, with a smaller halo. **Everywhere else a
worn charm is 44%** (40% until the same day, Zoe: "scale charms up a touch on
moments and profile pages too. pfp size as is"), offsets -7.4% and 63.4%.
**Tria's charms are SOLID** (Zoe: "make our tria charms filled, round the
star a bit more"): each shape its outline grown solid as a tab's mark is
(`cb`, fill plus the 1.8 line), the triad interlaced like the Discover tab
(`tria-charm-weave`, a mask), Sunny a rounder star, the trims' ring a dot;
the spiral, stems, ground and the note's flag stay lines. **And in a HEART'S
colour** ("match users color themes the way like buttons filled do"): a
charm on a face wears the WEARER's heart, the colour their filled like is
(`heartOf`: a pick's hex or its paper `ink`, a photo's `heartsFrom` off the
kept sample `keptTone`, `--mono-heart` for None, `--brand-ink` for Tria's
own); one with no face (picker, unlock, welcome, Edit profile's row) wears
yours, `--heart`. It was plain `--text` from 2026-10-24. **The colour is not
in the markup**: a worn charm carries `data-ink="<user id>"` (`charmInk`) and
ONE stylesheet, `#charm-inks`, holds a rule per person setting
`--charm-lt`/`--charm-dk`, picked by scheme as tokens.css picks `--heart`;
a photo still sampling wears Tria's until it lands, and no card rebuilds.
**A charm is drawn ONCE**: `drawCharmSprite` writes every CHARMS art into a
hidden `.charm-sprite` at the body's foot (`#tria-charm-<key>`) the first
time one is drawn, and `charmSvg` emits a `<use>` of it, about 100 bytes a
charm in a card where the paths were 1.3KB. Rules can't reach into a `<use>`
copy, so the sprite's paint is attributes in currentColor (`CHARM_INK`) and
`.charm` sets `color: var(--charm-ink)`; `CHARMS` keeps its art in the
cl/cb/cf classes as authored. Sticker charms are still an inline `<image>`,
worn as they are.

## 2.0's charms (2026-10-24)

**Six little firsts**, worn on the rim of your photo (Zoe's sketch): First
word (a post, a cute spiral since 2026-10-25, Zoe: "instead of quotes", then
"deeper tighter", three even turns; it was an outlined round quote read as "66"),
Mutuals (Tria shared off the app, a completed share sheet or a copied link,
`noteShared`; it was a first friend until Zoe: "we need more new users", and
kept its name and two stars, a touch bigger since 2026-10-25), In the ring (join a circle), Founder (start
one), Sunny (the daily), On repeat (a song). `CHARMS` in app.js. **Since 2026-11-12 they are SOLID and in a heart's colour, the wearer's on a face (see "Charms: solid, in a heart's colour" above); what follows was true until then.** **Outlined, in the icon set's line** (the circle triad,
daily and music are ICONS'; the spiral, stars and sprout are drawn to match)
with the SAME four trims, a sparkle with a dot and a speck with a star, in
opposite corners and close in (on Sunny's diagonal, top-right and
bottom-left), each pair nudged in per charm (a `translate` on the
trim): two units in on most, one on Mutuals, whose bigger stars need the room. Sunny is a five point star and On repeat a single eighth note (Zoe,
2026-10-24). In plain ink, `--text` via `--charm-ink`, the device's
opposite: black on paper, white on ink, never `--heart`. This is 523aa77's art, restored on 2026-10-24 (Zoe: "go back to
the second outline tria style icons") after a solid pass in plain ink, a
simpler one with fewer trims, and Susan Kare style pixel art (all in git:
dee25a8, 9615480, d9727e0). **Earned is never stored**, it is read off the cache
(`charmsEarned`). **Sticker charms** (2026-10-25, Zoe: iMessage photo stickers): no app can read the sticker library, so in the app the picker's **New charm** tile ("Add an emoji or sticker.") opens a NATIVE sheet (`TriaStickerPlugin.swift`, `TriaSticker.pick`) that raises the emoji keys (a `textInputMode` override), takes the first sticker tapped (an `NSAdaptiveImageGlyph` on 18, an attachment on 17) or emoji (drawn big and trimmed to its ink, `emojiImage`, then the same PNG path), pops it into a well and closes itself; its From a photo button cuts a picture out with Vision's foreground mask (iOS 17). The web takes a picture file (a hidden rich field raised the letter keyboard over the picker). The PNG is uploaded (`Store.uploadSticker`) and worn as `'i:'` plus its path in the wearer's OWN media folder, never a URL (`isSticker` in store.js, `charms_valid(charms, id)` in `supabase/sticker-charms.sql`, **confirmed run** 2026-10-25: anon `rpc/charms_valid` answered PGRST202 before it and `true` after, and a sticker is worn live; were it ever missing again, the live check refuses a sticker with "Couldn't save your charms."). **Up to fifty are held** (Zoe, 2026-11-11, `STICKER_MAX`; ten from 2026-10-25): your sticker charms ARE the sticker files in your own media folder (`Store.myStickers`, a Storage list), so they follow you to every device with no column; the device keeps the last list (`tria:stickers:<id>`) only to paint at once. At fifty, New charm says "You have fifty. Hold one to delete it." A new one is worn like any charm (a third replaces the oldest). The sheet says "Added!" as one lands. **No charm the sheet makes wears a white edge** (Zoe, 2026-10-25: "remove the white outline"; every one had the photo cut-out's, `edged`, that morning, so stickers added before then keep it baked into their PNG), and a worn sticker charm drops the paper halo the line charms keep (`.charm--sticker`). **Holding one deletes it** (Zoe, 2026-10-25), in place since sheets don't stack: a red x takes its check's corner (no wiggle, Zoe), the x takes it off your photo and deletes its file (`Store.dropSticker`), a tap anywhere else puts it back; a right click is the hold on a desktop. The sheet's title is the italic Instrument Serif from `css/fonts/instrument-serif-400i-latin.ttf`, converted from the woff2: **replace the web font and convert this TTF too**. The ghost left for it, the bat stays. Only what you WEAR is a column, `users.charms` (at most two,
`supabase/add-charms.sql`, **confirmed run** 2026-10-25: anon
`GET /rest/v1/users?select=charms` answers rows, some wearing `["bat"]`, where it
answered 42703 on 2026-10-24; were the column ever missing again,
`Store.charmsReady` is false and nothing of charms shows). Celebrated unlocks
live on the device (`tria:charms-seen:<user>`). **An existing account gets ONE
welcome sheet** ("you've already earned these"), never an unlock per old
post: the first look on a device baselines, and only after the real world has
landed (`charmsLive`, off `whenFresh`). An unlock is `openSheet` with the charm
big, `celebrateFace`'s stars and twinkle, and Add to my photo or Not now (with
two on, "Wear it instead of …"). **Edit profile was photo left, three quiet
pills right until 2026-12-24 (two by two now, above)** (New photo, Theme, Charms; Color until Zoe renamed it Theme, 2026-10-27); the camera and colour badges left
the rim. The design canvas: https://claude.ai/artifact/12LLXUDDJ6UjcaErigtTDf

**A profile's wash blooms from the TOP-RIGHT corner** (Zoe, 2026-10-24, so the
photo and its charms sit on clear paper; `--wash-at`, both the accent and the
house-ramp copies) and an accent's wash is its SPECTRUM, three stops 18 degrees
of hue apart (`stopsAround`, `WASH_ARC`, `--wash-a/b/c`, each tinted on its
own), like a daily tag's band but wider.

## Your own profile has a back when you were pushed there (2026-11-09)

**Zoe: "ensure 'my profile' always has a back button when needed (if tapped
on feed, etc)".** The Profile TAB (`#/profile`) has no chevron, but most of
your own name's links (a byline, a comment, a mention, likes, a circle's
members) go to `#/u/<you>`, which is no tab (no bar) and had no chevron
either: a dead end but for the edge swipe. Now **`#/u/<you>` always has
one**, and **`#/profile` has one when a LINK pushed it** (a repost line, a
Moment's face, a circle's host, a list row): a capture click on
`a[href="#/profile"]` outside `#nav` and not a `.toolbar-back` stamps the
entry `selfPushed` in its history.state (`stampSelfPush`, expiring 1s after
the click), so a back onto it or a reload keeps it and a tab tap never has
one. A chevron's return to `#/profile` never counts, or a post's back and the
profile's would point at each other. **Both POP** (`#self-back`,
`history.back()`, labelled by `trailLabel(navTrail[1])`), so back is wherever
you were; `backTarget()` would have sent a post page's or Updates' profile to
Discover. A cold `#/u/<you>` with nothing under it falls back to
`backTarget()`. A pushed `#/profile` keeps the tab bar, Profile lit.

## A profile's types are tabs you swipe (2026-11-07)

**The bar's filter disc and dial are gone from every profile; the types are a
strip of tabs between the pins and the posts** (Zoe: "like a swipable
instagram filter for profiles post types"): **four at most, All, Frames,
Takes, Reposts** (Zoe, the same day: "far too many options"), each only if
they've posted it, in even columns (`.profile-tabs`), the one you're on in
ink with a short line under it that slides. A tab earns its place by changing
what the page IS (the wall, the shelf, another axis); Notes, Finds, Polls and
Activities only narrowed the same feed, so they live in All. Notes was the
one pushback (writing is Tria's heart): bring it back first if a photo
poster's words get hard to find. No strip when nothing narrows (one type
only, unless it is a wall, Frames or Takes). **Takes is a wall too since
2026-11-12** (Zoe: "give takes the compacted view like frames with the star
rating in the corner", "top right corner", "no circles icons";
`takeWallTileHtml`, `WALL_TILE` picks the tile by tab key): the Frames
wall's 3:4 tile on its grid, the poster, cover or podcast art filling it,
the stars white with the lock's shadow in the TOP RIGHT and a private
take's lock after them, never the circle trio. A place wears its map drawn
at the tile's height (`PLACE_TILE_PX`, `data-size` on `fillPlaceArt`) with
its name over a shade at the foot. The words (serif title, what it is) are
always laid under the picture, so no picture, a broken one, or a place on
the web shows them at the foot with the stars in `--heart`. **A sideways
drag on the posts goes to the next type** (`wireProfileTabs`): the pane and
the line follow the finger one to one (a quarter past either end), past 28% or
a flick it goes; the next pane is not built under the finger, so the old one
slides on out and the new one is painted and slides in from that side. A drag
starting on anything with a sideways drag of its own, or the left 24px (back),
is left alone. The posts are `touch-action: pan-y`, which is also what makes
`swipeAt` stand the tab pager down over them, so on your own profile a swipe
on the posts changes type, not tab. The strip swipes too. **Once it scrolls up
to the header it JOINS it** (Zoe: "add it to the header when it scrolls far
enough ... I don't like that the blur is separated"): it sticks at the bar's
foot and the bar's OWN band (`.topbar::before`) lets its bottom down by
`--profile-tabs-h` behind it, so it is one blur and one hairline
(`body.tabs-stuck`, `body.tabs-live` for the band's transition; a separate
band on the strip showed a seam). The strip is z 101 over the bar's 100,
which works only because nothing between it and the root makes a stacking
context; keep it that way. **On a desktop the strip is a small glass
segmented control** centred on the column (the sidebar's material, glyphs
only with their names on hover), where you are the sidebar's soft neutral
capsule sliding; the desktop bar has no band to join, so it looks the same
stuck or not, docking in the bar's row level with the back disc at every
desktop width (2026-11-10, Zoe: "make sure the profiles post type filter is in
the right place on desktop"; it sat just under the row below 1100px, over the
posts). A type picked while stuck opens at its own top under the
strip, a tap on the tab you're on goes back there, and every switch holds the
pane a screen tall, so the strip never jumps. `profileTabsOff` drops the
scroll watch in route().
**A circle's page has the same strip** (2026-11-11, Zoe: "swipable filters in
circle feeds the way we do under pins on profiles"): `#circle-tabs` between
its head (and tip) and its posts, the same four on the same rule
(`typeTabsFor`, `typeTabsHtml`, `frameTileHtml`, shared with the profile),
Frames the wall. It is drawn by `paintTabs` inside the circle's repaint and
rebuilt only when the set of tabs changes; `wireProfileTabs` hangs every
listener on an AbortController so a rewire never doubles the drag. A pick is
kept per circle (`circleFilter`), and a post just shared there opens on All.
**A circle's page now holds its header** (`holdsHeader`, `#/c/<slug>`), as a
profile does, so the stuck strip has a header to join. The tabs tip shows
there too, after the circle tip.

## Pins are a grid (2026-11-04)

**A profile's pins are two columns with one row height** (Zoe: "implement a grid
system and clean things up"; they were a stack of 88px rows, and a note or a find
set its words under the ••• with uneven padding). A row is as tall as a column is
wide (`--pin-row`, capped at 220px), the gap is 10px, the pad inside every card is
14px, the page's gutter, all four on `.pin-grid`. An odd count puts the first pin
across both columns at the same height, its picture one `--pin-row` square on the
grid's line. A card is a PICTURE (photo, poster, sleeve, or the picture a link's
page names, `pinLinkPicture`, read on the phone like a tile) with its words in
white on a shade, or WORDS: a headline over the note's first lines, ending on a
whole line (`fitPinWords` measures the clamp), and a foot with the domain, date or
artist. **A wide pin that is ONLY its photo or clip** (no title, words, tag,
link, poll or plan) fills the whole wide card (`pin--bare`, Zoe: "all the way
wide"), and its clip plays muted and looping while on screen
(`wirePinClips`, the feed's attach and let go rule; reduced motion keeps the
poster). **Words cut short get a Read more in the foot** (`fitPinWords` adds
`.pin-readmore` and fits again; the card is the link). **No song pins** (Zoe, 2026-11-08: Moments and Music cover it): a pinned listening status draws nothing and `setPins` drops it; a real Music post pins like any post, a Moment never. **The ••• sits in your own card's top right**, no type glyph (Zoe). A
drag trades places with the card under the finger and the repaint glides every
card there (`settlePins`, a FLIP); the menu's rows stay Move up and Move down.
iOS 15 is the floor, so no container queries: the row reads `100vw`.

## A photo colour is pinned (2026-11-05)

**The first sample of a face is kept** (Zoe: "my pfp color keeps changing"):
`photoTone` is the one way to a photo's colour: the stored ORIGINAL drawn at
64px and averaged in JS (`sampleFace`), kept per device in `tria:tone:<hash of
the avatar URL>`. **Never write anything but a key, 'default', 'none' or null to
`users.accent`**: for one evening the pin lived there as `'p:<hex>:<hash>'`
and older binaries lit their nav in Tria's colours over it. `healPin` seeds
this device from any such value and writes null back; `PHOTO_PIN` and
`isPhotoAccent` still read one as Photo. The native lit tab
wears `--heart` for every colour, as the web's does (a photo sent its paler
band stop).

## The paper wears a colour (2026-11-08)

**`--bg`, `--surface`, `--surface-2` and `--rule` are a light or dark version
of a colour** (Zoe: "users feeds and everything should be a light/dark
version of their color choice"), the corner wash kept as it was. The maths
is ONE file, **`js/paper.js`** (`TriaPaper.papers`), loaded by the page and
required by `gen-alt-icons.js`: each neutral turned to the colour's OKLCH hue
at a small fixed chroma (`SURFACES`) **and solved to the neutral's own WCAG
luminance**, so every contrast measured on paper is unchanged. Chroma is even
across hues (cards at 0.010, all that red, blue and violet reach near white)
and reds and pinks give up to 12% back (`evenOut`), after an audit sheet of
all ten in both schemes. The ink stays neutral. **Whose:** yours on every
page; **someone else's profile, a circle's page (and its editor's live
theme, `previewPaper`) and a Moment's page wear THEIRS** (Zoe: "adopt THEIR
colors", "same for circles"; `paperSubject`; a Moment's page wears the tone
of its own wash through `.has-paper`, `wearPaper`). The four tokens are
`@property` colours on `:root, .has-paper`, so the page, cards and sheets
ease together (`--dur-move`). **Background color** in Edit profile sits with
App icon color at the top of the settings, both through `colourSheet` (the
Theme sheet's grid, see-through); per device, `tria:paper`, My theme by
default; None is the opt out and keeps every page neutral, others' included.
Your own paper is kept for index.html's first paint (`tria:paper-css`) and,
natively, in UserDefaults for the next launch (`TriaSettings.setPaper`,
`keep`; a friend's paper is laid live but never kept). **The alternate app
icons:** light is the colour itself as the ground (a 15 degree ramp) under a
WHITE wordmark and rings (Zoe: "the full color punch and the logo white on
top"), each colour deepened in OKLCH until white on it reaches 3:1
(`TriaPaper.forWhite`, also the App icon picker's discs); dark is the
colour's dark paper under the coloured wordmark (`fill-specializations`).
**Tria's own primary icon wears the same scheme since 2026-11-11** (Zoe:
"match the other colors, Tria teal bg"): the brand ramp, each end deepened by
`forWhite` (#07a5aa to #0ba983), under the white wordmark and rings on
light, Tria's dark paper under the brand's fills on dark. gen-alt-icons.js
writes TriaAppIcon.icon too, last, reading its brand fills back off the dark
specialization, so it reruns cleanly; the App icon sheet's Tria disc is that
deepened ramp.

## The app icon comes in every accent (2026-10-27)

**Edit profile's App icon color row** (Zoe, under Open songs in, the app only)
switches the home screen icon between Tria's own, the nine accents and None, picked
in the Theme sheet's swatches (`swatchHtml`): the source row is Tria, **My
theme** and **None**. My theme (its disc the early quartet, 1.3's lavender, blue, green and orange band, as four soft corner blooms over an oklch conic, `themeWheel`; a rainbow band was "nyancat") follows the profile's theme on this device
(`tria:icon-theme`, `themeIconKey`: a photo takes the nearest accent by hue),
re-iconing after a theme change saves (`applyAccent`). None is the black and
white icon, `--mono-band`'s ends, white on the dark icon (an appearance
specialization in its icon.json). Amber (gold), lime, jade and cyan are DEEPER on the icon than in the
palette, so they read on white (`DEEPER` in the script, `ICON_DEEPER` in
app.js, kept equal by hand). **My theme is the default until you pick another
(Zoe, 2026-11-01, `syncThemeIcon`, `'0'` in `tria:icon-theme` means a pick; an alternate icon already on with nothing stored counts as one).** iOS can
only switch to icons built into the binary, so each is an Icon Composer file,
`ios/App/TriaAppIcon-<key>.icon`, made by **`node gen-alt-icons.js`** from
TriaAppIcon.icon with its two fills swapped (the wordmark a 15 degree ramp
around the accent, the rings the accent). **Redraw the icon, rerun it.** The
project lists them in `ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES`;
`TriaSettings.appIcon`/`setAppIcon` do the switch. iOS shows its own "You have
changed the icon" alert on every switch, and no public API holds it back, so following by
default means that alert once when the icon first changes, and again after a theme changes elsewhere.

## A new friend gets the stars (2026-11-05)

**When a tie turns mutual, `celebrateFace`'s stars burst off their face, half
in YOUR colour and half in THEIRS, alternating** (Zoe: "a mix of each users
color preferences"; `celebrateFriend`, `friendInks`). Only becoming friends,
never a request or a follow (`madeFriends` compares the status before and
after). Whoever completes it sees it: a profile's button (via
`celebrateArrival`, the face waits on its decode), a list row or Discover's
person card, and Accept in Updates (measured before the row is repainted away,
so the stars burst where it was). Each colour is that person's heart rule
(`starInks`): a pick's hex (its `ink` on paper), a photo's sample through
`heartsFrom`, `--mono-heart` for None, Tria's two ends for the default. The
twinkle replaces the LIGHT tap on that path. The code landed inside 9db51b7
(a parallel session's commit).

## A new account has a first run (2026-10-28)

**Sign up, make it yours, find your circles, then home** (Zoe). `#/welcome`
is Edit profile's form in a welcome mode (`renderEditProfile({ welcome })`:
titled Create your profile: photo, Theme, name, pronouns, bio, a Next at its foot, no Charms while every one is locked, no lede; the settings and
account rows stay in the DOM, hidden) and `#/welcome/circles`
(`renderWelcomeCircles`) is Discover's circle cards with a Join that toggles to
Joined in place (`communityCardHtml`'s `pick`), then Done or Not now. The tab
bar is put away on both (`body.welcome-live`, also read by `NativeChrome.sync`).
**Who is new is read off the world** (`needsWelcome`): an account under three
days old (`users.created_at`, mapped as `joined`) with no friend, circle or
post, not yet marked `tria:welcomed:<user>` on this device, so every way in
reaches it with no flag at sign-up. `route()` sends `#/` there once a session,
and baselines charms empty so a first circle is an unlock.
**Signup asks for the @handle only** (Zoe, 2026-10-29: the name is step
one's), the handle and the email ONE combo box over the labelled password: `Store.signup` saves the handle as the name (`users.name` is not
null), and step one shows that as an empty Display name field, an empty one
keeping the handle. The Apple/Google claim screen is handle only too, a
provider's name kept as the display name.

## Tips are dotted cards in your colour (2026-11-08)

**The edge is dotted since 2026-12-27** (Zoe: "those should be dotted intead of
dashed lines methinks"): 2px round dots, an SVG mask on `.tip::before`, since
WebKit draws a thin `dotted` border as squares. It was 1.5px dashes.
2.6.1 adds no new tip: one for the rail's places was written and taken out the
same day (Zoe: "no places tutorial").

**A tip is `.tip` (`tipHtml`)** (Zoe: "a tutorial category of cards that
combines the users color preference (color itself not bg) and the dotted
line soft cta stuff ... small dismissable tutorials"): a dotted edge in
`--heart`, no fill (the paper shows through), the glyph in `--heart`, the
title in a note's H2 (italic Instrument Serif, Zoe: "italic instrument h2 to
the card titles") in `--mention-ink`, one short line in ink, and an x.
**A tip has no button and sits BY what it teaches** (Zoe: "tutorials should
never need a button because they should be by the feature already"; a
quiet pill, `TIP_ACTS`, went the same evening). **Voice: a title that names
the thing, one short line of how, never where to find it** (Zoe: "use as
little words to get the point across"). **A tip next to buttons keeps the
head's gap** (`--account-gap` over it; the feed or tabs under it bring their
own, the tabs 12px less since their glyphs stand in by that much).
**A dotted card means a tip and nothing else**: the empty circle's dashed
first post went the same day. Each is told once per device and reader
(`tria:tip:<key>:<me>`, `tipSeen`, `spendTip`), spent by its x (a LIGHT
tap) or quietly by doing the thing it teaches, and **a page shows one at a
time** (`firstTip`, `paintTipHost`). `TIPS` holds them: **moments** (under
the rail, while friends have faces; a like spends it; honours the old
`tria:song-hint-seen:v6` key), **side** (My Circle's `#home-tip` under the
bar's menu, "One at a time ... view one circle or friend", not on a
brand-new empty circle nor while the Moments tip shows; opening the sidebar
spends it), **takes** (the composer, under the note box whose star it
points at, plain posts only, not a daily or a Moment; Zoe: "put takes on
the publish page"; pressing the star spends it), **paper** (Edit profile,
over the Background color row; opening it spends it), **tabs** (over a
profile's tabs; changing tab spends it), **circle** (under a circle's head
and Join, signed in, only where you could join: not a member, not invite
only; joining spends it) and **field** (Explore circles, see below). Not
written: a composer tip for the poem quill; add one to `TIPS` if poets get
lost.

**Explore circles' hint is a tip now**, floating at the field's foot on the
sheet's paper (`.cx-tip`), titled Getting around (the bar already says
Explore circles): "Swipe to explore, pinch to zoom, tap a circle to peek."
(Zoe's words plus the tap; the sheet's own Open foot tells the pull up),
"Pinch to zoom." for someone who has only dragged, on the same rule as the
toast it replaced: every visit until a first drag (and pinch), gone at a
drag or a lift, and its x spends it for good.

**The CTA sweep** (same day, "change oddly placed cta links into cards or
buttons"): signed out, Discover's "You're looking around signed out. Make an
account" sentence is a card under Explore circles (`guestCard`, Make an
account and Log in as two even doors; `GUEST_ASKS` lets `#/signin` through);
the guest pitch's Log in and App Store lines are two quiet pills under
Create an account ("Look around Discover" went, the tab bar is the way
there); About's "See the plans →" and the business page's "Start an
organization account →" are pills (`.about-go`). `.about-more`,
`.guest-note` and `.guest-more` are gone. The auth forms keep their small
links (Forgot password, Log in under Sign up): that is the convention there.

**A circle's page, signed out, is a profile's** (Zoe: "make the circle page
the same as an empty users like the buttons"): no pill in its head (it was
Make an account to join), and an invite-only one's fence says its line
alone, as a private profile's does. **An empty circle you're in is an empty
profile**: a line, Share the first <type> as THE BUTTON with the + sheet's
walk through the types, and Invite friends as the quiet one.
