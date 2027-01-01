# Profiles, charms, colour and first run

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## A home from Mini Heights, as a pin (2027-01-01)

`{k:'home'}` in `users.pinned`: a window on `city_homes`, never a copy, and no SQL. It spends one of the four pins. Made
at your own door in Mini Heights ([mini-city.md](mini-city.md)), moved and taken off as any pin is. With four up, the
same "Swap one out?" sheet (`pinEntry`).

- `homePinEl` and `wireHomePin`: always the whole row, one row tall, the live view edge to edge through `liveFrame`, as
  My Circle's cards are. The other pins pair up around it (`grid-auto-flow: dense`).
- **Who sees it**: anyone signed in who can see the profile. Not signed out (homes aren't readable), not a stranger on
  a private profile. Whether the lights are really on is for friends; to anyone else they are in.
- No home on the account: no card. No answer: the last still if there is one, else no card.
- A version of the app from before this doesn't draw it, and drops it the next time it saves your pins.

## Edit profile is a pill beside Share profile, with its gear (2026-12-31)

**Zoe: "make edit profile a button next to share again but keep the icon".**
`#profile-edit` is back in the row under the identity, before Share profile,
the gear (`ICONS.gear`) ahead of its words as the QR mark is ahead of Share's.
The ••• is top right again (Zoe, the same day: "glyph back on top right for my
profile"). A circle's host keeps the gear in the bar ([circles.md](circles.md)).

**A friend's profile has the same row: Message and Share profile** (Zoe, the
same day: "put share and message on friends profiles"). `#profile-message` is
there only when `canMessage` says so. Both are still in the friends tie's menu.
Someone who isn't a friend yet keeps the one button, Add friend and its states.

## Edit profile is a gear in the top corner (2026-12-30, history)

**Zoe: "make edit profile a settings gear in the top corner", "add a qr code
icon to share profile".** The gear (`editBadge`, `#profile-edit`,
`ICONS.gear`) is the bar's top right corner and **the ••• is top left** (Zoe,
the same day: "put glyph top left"). When a link pushed your profile the back
chevron has the left, so the ••• sits just before the gear.
It was a pill beside Share profile from 2026-10-23. Share profile has the row
under the identity to itself, with a QR mark before its words (`ICONS.qr`),
and the Share profile rows in a friend's and a visitor's menu wear the same
mark, since all of them open the QR sheet. Both glyphs are plain line drawings
the native bar renders from the markup, so no new binary is needed.

## The CyberDefense charm (2026-12-30)

**Zoe: "add a cyberdefense high score charm that automatically shows the users
high score".** Your best, in waves held, in block digits on a solid plate with
the game's cut corners, in the wearer's heart colour with the charms' four trims
(`cyberArt`; drawn inline, not in the sprite, since each has its own number).
**The key carries the score** (`cd:34` in `users.charms`, `isScoreCharm`): a face
is seen by people who can't read your runs (`game_runs` is you and your friends).
**It follows your best by itself** (`syncCyberCharm`): after each run, and at the
first look of a launch for a run on another phone. It never goes down. The best
(`cyberBest`) is the highest of this phone's (what the game itself shows, so two
accounts on one phone share it), the account's solo runs (`Store.bestRun`) and
what is worn; the game's own Best is handed the same number. Earned by the first
wave held, its unlock once a device whatever the score (`charmSeenKey`, 'cd');
until then a locked tile with a 0, "Hold a wave in CyberDefense." On screen it is
named **High score** (CyberDefense is wider than a tile). Lines: "You held 34 waves in
CyberDefense.", "Ava held 34 waves in CyberDefense." **It needs
`supabase/cyber-charm.sql`** (`Store.cyberCharmReady`, asking
`charms_valid(['cd:1'], <zero uuid>)`; checked false on 2026-12-30): until then it
is hidden. That file holds the animal charms' keys too, so it turns them on, and
**animal-charms.sql must not be run after it**.

## A Mini or Kin charm is alive on the held up face (2026-12-30)

**Zoe: "on the larger pfp view, if someone uses their mini or kin as a charm
make the charm interactive and reactive to taps like they are on the actual
mini city".** Half a second after the face lands (`openFaceView`), each sticker
charm that is that person's Mini or Kin is swapped for a living one
(`liveCharm`): a see-through `games/triacity/index.html?live` frame over the
charm, the same pixels in the same place. **It is the city's own life, nothing
new**: a Mini blinks, glances, breathes and fidgets, and a tap waves (yours with
a heart, anyone else's with a Hi); a Kin sits, flourishes and dozes off, and a
tap pets it, three quick ones a belly rub. A tap while it is still waking is
kept and answered (`early`). It is a sticker again for the flight home. Reduce
Motion is the city's.

**A tap never closes the face** (the same day, Zoe: "tapping shouldnt make it go
away"): only the x does, or Escape. **Sooner than the city** ("the kin and mini
charms should have the same idle microanimations as they do in mini city"): the
same moves, but the first fidget or flourish comes within a few seconds and the
rest close behind (`livelier`; the city leaves 18 seconds or more between a
Mini's), and a Kin doesn't turn in early because it's dark out.

**Which charms.** A sticker is only a PNG, so nothing says it is a Mini. Your
own is known by what this phone kept (`tria:mini-charm`, `tria:kin-charm`).
Anyone else's must be drawn on the city's 12px grid (`cityDrawn`), then the city
lays it over their Mini and each Kin on their account as drawn today and takes
the closest, if 80% of it is the same (`LIVE_SAME`; 40 sample Minis never came
nearer each other than 68%, Kin species 49%). One on the grid that matches none
(someone else's Mini saved to your charms, a Kin let go, or a charm drawn before
a big change of look or of the art) gets **a little life of its own picture**
(`live.art`, `stepArt`): a breath, a sway, a small hop, and a hop with a heart
when tapped. It can't blink, as nothing says where its eyes are. A sticker off
the grid, a photo's, stays still. **A friend's Kin needs `kin.sql`**: checked
2026-12-30 it isn't run, so no Kin is on any account and theirs get the picture's
little life; your own is known on the phone that made it. The frame's proportions are kept
equal by hand in app.css (`.fv-live iframe`) and the city (`drawLive`).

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

## No Santa hat charm (2026-12-30)

Zoe: "remove the santa hat charm". A free charm like the bat from 2026-12-20,
key `santa`. Gone from `CHARMS` and the store's `CHARM_KEYS`, with its probe, so
a face still wearing it shows without it, and the wearer's next save of their
charms drops it. **The database still allows the key** (`charms_valid`, in
santa-charm.sql, animal-charms.sql and cyber-charm.sql), on purpose: an account
still holding it, or an older build, can go on saving. Never reuse the key.

## Your Mini as a charm (2026-12-19)

**Zoe: "make it so I can make my mini a charm".** It is a **sticker charm**: Mini
City draws it (`charmShot`, the head and shoulders on nothing, through
`cityCharm(mini)`, a frame out of sight), and it is uploaded with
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
a Mini saved in the city (`refreshMiniCharm`) checks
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

## Your Mini as your photo, taken out (2026-12-15 to 2026-12-30)

**Zoe, 2026-12-30: "remove the option for your mini as pfp".** Edit profile's
Photo and the face go straight to your photos again (`openPicker`), and Mini
City's Share sheet has no Make it my photo. The face sheet, `useMiniAsFace`,
`refreshMiniFace`, the city's `faceShot` and `{tria: face}` are gone. **A Mini
is a charm now, not a photo.** Someone who already wears one keeps it, as an
ordinary photo that no longer follows their Mini, until they pick another; it
is the only avatar kept as a PNG, so app.css still draws
`img[src*="/avatar-"][src$=".png"]` `pixelated`. The out of sight `?face` frame
stays, for drawing charms (`cityCharm`).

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
charm is **60% of the face** (30px since 2026-12-30, Zoe: "lets make charms a bit bigger over pfps"; 27px until then; at a profile's share it was 18px of
specks), on the same rim points, with a smaller halo. **Everywhere else a
worn charm is 50%** (since 2026-12-30; 44% until then, 40% before 2026-11-12, Zoe: "scale charms up a touch on
moments and profile pages too. pfp size as is"), offsets -10.4% and 60.4% (14.6% in from the box, less half the charm).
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

**All cleared and brought up to date 2026-12-31** (Zoe: "clear and update all
tutorials with the dotted lines for the new Ui with places and circles in the
menu and everything. add tutorials for creating a mini if they arent signed
in"). Every key carries `TIPS_V` (`tria:tip:v2:<key>:<me>`), so everyone meets
every tip once more; raise it to clear them again. The field's own two keys
(`CIRCLES_DRAGGED`, `CIRCLES_PINCHED`) are v2 with them. New: **places** (My
Circle's cards: swipe, tap, hold to take one off; going in or a hold spends
it) and **mini** (Make a Mini, `needsMini`: no home on this phone, nor on the
account once it answers). Signed out is the web only, since the app signed out
is the sign-in form: My Circle's pitch has the city's live card under it
(`renderGuestPitch`, `#guest-tip`), its button Make your Mini, and the city
keeps that Mini on the device (`triacity.home.local`; it does NOT follow them
into an account yet). `#home-tip` sits right under the cards, above the plans,
in the order mini, places, side. (A places tip was refused in 2.6.1, "no
places tutorial"; this asks for one.)

**2.6.1's and 2.6.2's, the same day** (Zoe: "need for fonts and other new 2.6.1
2.6.2 features"): **fonts** then **charms** under Edit profile's head buttons
(`pfTipKey`, one a page, so **paper** waits for both; opening either's sheet
spends it), **daily** under Discover's daily (`#daily-tip`; the suggestion box
spends it), and two in Mini City itself.
**Each by its own button** (Zoe, the same evening: "put tutorials in the correct
places like otfits in mini city"; Kin and Outfits were by My Circle's city card
for an hour): **kin** under the city's header, whose dog it means, and
**outfits** over the Mini maker's foot, by the hanger (`CITY_TIPS`, the card's
CSS copied there and kept equal by hand, the same keys, `TIPS_V` handed over as
`city.tips`), till you have one. **side** is at the top of My Circle, under the
menu button (`#side-tip`), no longer under the cards.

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
(`tria:tip:v2:<key>:<me>`, `tipSeen`, `spendTip`), spent by its x (a LIGHT
tap) or quietly by doing the thing it teaches, and **a page shows one at a
time** (`firstTip`, `paintTipHost`). `TIPS` holds them: **moments** (under
the rail, while friends have faces; a like spends it), **mini** and
**places** (above), **side** (My Circle's `#home-tip`, "Circles and people",
the menu and its Explore circles row, not on a brand-new empty circle, nor
while the Moments tip shows, nor beside a docked sidebar; opening the sidebar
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
