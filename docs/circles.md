# Circles

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## The host's Edit is a gear in the top corner (2026-12-30)

**Zoe, after the profile's gear: "same for circles".** On a circle you host the
bar is the ••• then the gear (`#community-edit`, `ICONS.gear`), last, so it is
the corner. The Edit pill and the menu's Edit circle row are gone, so a host's
pills are Post and Invite, like any member's. **The host's bookmark moved into
the •••** (Add to favorites, Remove from favorites): three discs leave a
390px phone's centred `c/slug` about 60px. Everyone else keeps the bookmark on
the bar. Share circle wears the QR mark (`ICONS.qr`), since it opens the QR
sheet.

## Explore circles from My Circle's card (2026-12-30)

The way to `#/circles` is the Circles card under the Moments rail
([docs/moments.md](moments.md)), the field in little. The rail's Circles place is gone.

## Favorite circles are a bookmark (2026-11-09)

**Any circle you can open can be a favorite** (Zoe: "Favorite circles for
the menu, circles view, etc use bookmark icon"), joined or not, signed in.
`ICONS.bookmark`/`bookmarkOn` (solid in `--heart` while on, as a pinned
post's pin). **Kept on the account so they sync across devices** (Zoe,
2026-11-09): `community_favorites`, readable and writable by its owner only
(`supabase/circle-favorites.sql`, **NOT run** as of 2026-11-09;
`Store.favCirclesReady`, `favCircleIds`, `setFavCircle`). Until it runs they
stay per device and reader (`tria:fav-circles:<me>`); the first time the table
answers, a device's list is carried up and the key dropped (`carryFavsUp`).
`favCircles`, `isFavCircle`, `toggleFavCircle` (toasts, taps LIGHT).
Where it shows: **the end of the circle page's bar, after the •••** (a row in
the ••• on one you host, since 2026-12-30) (Zoe:
"swap save icon and glyph placement"; `#community-fav`, swapped in place by
`syncFavBtn`, the bar's observer carries it native); **the end of every
circle's row in the sidebar** (Zoe: "put save icons on the menu itself";
`.feed-side-fav`, its own button beside the pick in a `.feed-side-line`, the
row staying in its list until the sidebar opens again); **the top right of
every card on a profile's circles page** (`#/in/<username>`, Zoe,
2026-11-11: "Allow favoriting circles from the page when I tap circles in my
profile"; `communityCardHtml`'s `fav`, `.community-card-fav`, over the
stretched link); the disc's size line
on Explore circles, the bookmark in place of the joined check (`subMark`);
and **the sidebar's Favorites section, over Circles**, which then leaves
them out (an invite-only one only while you're in it). **Not on the lifted
sheet on Explore circles** (Zoe: "save does not need to be on the circles
sheets"; it was there for an hour).

## The way in is the three circles on My Circle's bar (2026-12-31)

`#/circles` is the page the bar's circles icon opens (`circlesBtnEl`); the sidebar it
used to open is gone ([tab-bar-and-header.md](tab-bar-and-header.md)), and the
sidebar's Favorites list with it. A favorite still shows on the circle's bar, on a
profile's circles page and on its disc. Where the sections below say otherwise they
are history.

## The field in the rail's glass (2026-12-25)

Zoe: "I like the way the circles look on moments can you make them look like
that n circles page?" **Every circle on `#/circles` is the Moments rail's orb in
its own theme** (`.cx-node::after` and `::before` in app.css, `setGel` in app.js),
`.np-glass`'s recipe part for part: colour through to the foot, a light from below, a cap of light inside the top edge, a white rim, a
shade in the foot and a small coloured shadow. The rail's measures are for a 44px
orb, so each is its share of the radius here (`--r`), but for the cap's 1.5px
inset: scaled, it drew a hard band under the rim. **Change one, change the other.**
**The words are black on paper, white on ink** (Zoe, same day: "give enough
contrast for always white text", then "black text on light mode is ok"). In
light mode the glass is the rail's own strengths, a stop too dark for black
lifted to `GEL_LIT`. In dark mode a stop too light for white is deepened in its
own hue to `GEL_LUM`, with no paper mixed in and most of its grey taken out
(`GEL_PURE`; it went muddy with either), and the cap and the foot's light are
shorter (`--cap`, `--foot`) so neither reaches the words. Check it by the pixels
behind the words, 4.5 to 1 at least, before turning any of these. The
canvas hairline is gone but for a circle you're in (0.3 of `nd.edge`) and the
lifted or keyed one (the page's ink). The colours are the tone's own stops
(`inks.raw`), not THE LIGHT's, whose saturation ran Tria's circle to neon aqua. The
orbs are solid, not see-through like the rail's. The "soft mesh inside" and "a
hairline" in the 2026-11-07 section below are history.

The day before (2026-12-24) they were quieter: colour thinning to the foot, one
small reflection, no halo, after "too much blurry glow not frutiger enough" and,
of a big hard-edged gloss cap and a thick rim, "overdoing it".

## Explore circles on the rail, off Discover (2026-12-23)

The way to `#/circles` is the Moments rail's Circles place, back after
CyberDefense; Discover's Explore circles card is gone (Zoe: "remove the circles
card from discover"). Where the sections below say otherwise they are history.

## Explore circles back on Discover, off the rail (2026-12-20)

Zoe, later the same day: "remove circles from the bar, add the old circles card
baxck to discover". The Moments rail's Circles place is gone (and from Places on
Moments); the way to `#/circles` is Discover's Explore circles card again. The
section below is history where it speaks of either.

## Explore circles off Discover and the sidebar (2026-12-20)

Zoe: "remove mini city and circles from the discover page", then "remove circles
from sidebar menu too". Discover's Explore circles card and the sidebar's
Explore circles row (`.feed-side-explore`) are gone. The way to `#/circles` is
the Moments rail's Circles place (shown only while there are circles to
explore). The sidebar's Favorites and Circles sections, your circles as picks,
stay. Below, "Discover leads with the Explore circles card" is history.

## Explore circles is a field of discs (2026-11-07)

**Discover leads with the Explore circles card** (Zoe: "a new card akin to
daily", "at the very top of discover"), above the daily, `circlesCardHtml`:
words left aligned ("Explore circles" over "Find a circle for something
you're into, or start a new one.", Zoe's line), under **an eyebrow of every
circle's name** where the daily says which day (Zoe: "a list of the existing
names (as added), separated by commas and shifting like a song title would"):
as their hosts wrote them, newest first, one line that moves as a Moment's
song title does once it runs past the column (`rollCircleNames`, its own copy
of `runTune`'s hold and pace), and on the
right a small floating Venn: three discs in the circle mark's own geometry
(`CARD_VENN`), in FIXED colours, the palette's pink and ocean and Tria's teal
(Zoe: "use pink instead of orange"), blended so the overlaps mix
(`.cxm-node`, multiply on paper, screen on ink). Its foot is two even doors,
**Explore** and **New circle** (`.circles-card-acts`). **The
circle rails are gone from the square** (2026-11-08, Zoe: "On discover, Remove
circle carousels. People stay."; they stayed for a day after "Keep circle
carousels in the feed"), and the dashed Start a circle card that ended the last
one went with them: this card, the New sheet's Circle row and a circle's own
posts are the ways to circles from Discover.
`#/circles` (`renderExploreCircles`, signed out too) is the whole window,
fixed: **every circle a disc, its AREA its members, truly** (Zoe,
2026-11-08: "a bit more proportional to the member count"): the biggest at
`rMax`, every other at the square root of its share of it, floored where its
words still fit (`circleField`, 46px on a phone; it was `rMin` plus a share,
which drew 24 people at under 3x the area of 3), crisp at the edge with its theme's spectrum as a soft
mesh inside (`circleInks` through `personTone`, lit with THE LIGHT's numbers
and laid solid on the paper, `setInks`), a hairline, its face, name and size:
the face leads (Zoe: "make the titles smaller and image bigger"), and the
serif name's lines have room under the clamp, which had clipped every g.
Blurred bokeh blobs came first and went the same day (Zoe: "not modern or
clean enough"), and so did a Venn of real shared members ("drop the overlap
idea, space at all properly"). Packing them touching like bubbles was tried and
taken back within minutes (Zoe: "bad call"). **They float, spaced**
(`FIELD_GAP` 16px): a small physics (`stepField`), seeded by id so the field
is the same each visit. **The circles can't be moved** (Zoe): a drag anywhere
moves the view, which runs off the screen. **A pinch zooms, like a watch's
grid** (Zoe, 2026-11-08: "zoom out on the circles page like watchos"): in to
the circles' own size, out until the whole field fits the band (never past
`ZOOM_FLOOR` 0.3), a pinch past either end giving and springing back
(`cam.z`, screen = world times z plus the offset). A trackpad pinch
(ctrl+wheel, Safari's gesture events) and a double tap on the paper (all the
way out, or back in about the tap) do the same. **A circle drawn under
`FOLD_AT` of its size folds to its face** (lens and zoom together, opening
again over `UNFOLD_AT`, on its own `FOLD_MS` clock so none rests half way):
the words go first, then the face travels to the middle and grows to
`ICON_OF_R` of its radius (`--fold`, `--face-at`; drawn at that size and
shown smaller, so never scaled up). Zoomed out the field is a field of
faces, the lens folding the edges first. A lift glides up to z 1, and the
put-away back out to the zoom it came from (`zBack`); `circlesCam` keeps
both. The hint tells the pinch until a first zoom (`tria:circles-pinched`),
and not at all where the field already fits. **Where two meet mid drift, their
hairlines merge into one outline** (Zoe: "combine/disappear on overlap"): the
rings are a canvas over the discs, stroked then every disc cut out
(destination-out). **The lens** (2026-11-08, Zoe: "go crazy"): the middle of
the band is where a circle is whole, and out toward the edges each gives up to
30% (`LENS`), drawn in toward the middle by what it lost so its inner edge
holds and no gap closes (`place`); a drag brings circles up to size as they
come in. Arriving fresh they **rise in as a wave** out from the middle with a
little overshoot (`GROW_MS`); a circle **sinks under the finger** and pops on
its lift (a spring, `sv`); one with a sign of life in the last day
(`communityPulse`, `ALIVE_MS`) **sends a slow ripple** out from its ring in its
own colour, passing behind its neighbours (the same cut). A disc shows **the
faces of friends of yours in it** before its size, as many as it has room for
(Zoe: "make it easier to connect"). **A tap lifts a circle into the band above
THE STANDARD SHEET** (`openPeek`, Zoe: "the card should just be standard
secondary menu"; until 2026-11-08 it was Discover's card risen from the foot):
see-through, **its head the circle page's own** (`communityHeadHtml(c, true)`,
Zoe: "copy whats on the circle's page"), photo left and name, members, host
and about beside it, its sides paying back the sheet's 6px inset and 1px edge
so its column IS the page's (14px from the screen, the lines break alike),
**Join as THE BUTTON's commit**, and on a circle you're in the page's own pills, Post,
Invite and the host's Edit (Zoe, 2026-11-08; there were none that morning). **Going in carries the head up into its place on the page**
(`handHeadOver` in the let-go, `landHeadOver` once renderCommunity paints: a
fixed copy glides on `--ease`, the posts and a member's pills rise in behind;
a desktop's wider column only fades the copy). Drawn smaller in the sheet was
tried and dropped the same minute. The camera and the lens glide on a
critically damped spring (`GLIDE_W`), the put-away too. At its foot **the
Moments Reply foot**, a chevron over "Open c/slug" (Zoe: "the consistent swipe
up as before ... like replies to moments"; for an hour it was an Open row).
**Join is in place** (`joinHere`): the sheet goes and the disc bursts
with `celebrateFace`'s stars in its own colours and wears its check, so you
can join a few without leaving. Signed out the head has no pill (2026-11-08, a profile's rule); Discover's cards' Join goes to `#/join` (it toasted "You need to be signed in." and stopped). A tap round the sheet on the lifted circle goes in,
on another lifts that one, on the paper puts it away, as does a pull down;
**a pull up opens it, the Moments Reply pull** (Zoe: "take a note from
moments replies"): the panel rises at half pace and stiffens past `OPEN_AT`
(70px), where "Open c/slug" inks and its chevron rises with a LIGHT haptic,
and an armed let-go carries it on up and away. **The let-go navigates IN the
pointerup, never from a timer** (Zoe: "the swipe back gesture goes to
discover"): WebKit's back swipe skips a history entry script made outside a
gesture and the one before it, so a circle opened 200ms after the let-go
swiped back past Circles. Playwright's goBack doesn't apply that rule, so
only the phone shows it. **Even in the let-go it wasn't enough**: WebKit
marks an entry made with no user activation in the last 10s, and a drag is not
one, so every way in from the field goes through the app (`goKept`,
`TriaSettings.goTo`, a native `load` of the new hash, which the client asked
for and so is never marked). The foot is Reply's own (56px, its parts and its
10px drop) standing 12px under the safe-area inset measured from the
panel's floor (Zoe, 2026-11-08: "bump the position of the open circle down")
(Zoe: "match that of the reply to moment ... just slightly compensated with
the card"), the same with or without Join. The field and the sheet refuse
native drags (`dragstart`, `-webkit-user-drag`): one that began on a link or
the face's image was the browser's and took the pointer. A click on the scrim
within 450ms of a lift is the lifting tap's own (WebKit hit-tests a touch's
click after it) and is dropped (`firstClick`). **"Swipe to explore, pinch to zoom, tap a circle to peek." (Zoe's words and the tap; without the pinch once it is learnt or the field already fits) is
a tip card at the field's foot since 2026-11-08** (it was the app's toast; see "Tips are dotted cards" in profiles.md), after the rise, on every visit until a first drag on this
device (`tria:circles-dragged`), gone at a drag or a lift. **New circle is the bar's, always** (Zoe: "a perma button
like dailies top right"); the bar's band shows from the first frame here
(`body.circles-live`). `circlesOff` stops the frame loop in route(). **A circle opened from the field
goes back to it** (Zoe: "make sure back goes back to circles"):
`communityBackTarget` knows `#/circles`, and the view is kept (`circlesCam`)
only for a way back from a circle; arriving fresh starts on the biggest.
**Back from a circle opened from its sheet, the sheet is already up**
(Zoe, 2026-11-08: "keep the sheet open on swipe back so no flashing
happens"; `circlesCam.lifted`, `openPeek(i, kept)`): WebKit's back swipe
shows a picture of the field as you left it, sheet and all, so the page
under it is drawn the same, starting where a pull left the panel and
settling. A circle's back chevron steps back onto the field's own entry
(`backStepsTo`, the trail in `history.state.back`) rather than pushing a
copy, so a back swipe from the field reaches Discover; every hash replace
goes through `replaceHash` to keep that trail true.

## A circle has a theme, picked as a profile's is (2026-11-07)

**A circle's host picks its colour in the profile's own Theme sheet** (Zoe:
"the same way pfps are"): Tria, Photo, None and the nine, the same values as
`users.accent` (null is its photo's colour, else Tria's ramp), in
`communities.accent` via `set_community_accent` (`supabase/circle-accent.sql`,
**NOT run** as of 2026-11-07; until it runs `Store.communityAccentReady` is
false and the form has no Theme field). New circle and Edit circle are
**Edit profile's page** (Zoe: "match the design of profiles edit"): no
nameplate, the face left with New photo, Theme and Who can join as `.pf-row`
pills right, the name and about as one combo box with a count, the crop's
Use this photo; Edit circle commits with the bar's check (idle until
something changed, the chevron an X over changes) and has Delete circle at
its foot, New circle commits with Start circle. The page behind the form
wears the theme as
you pick (`syncTheme`, held until Save, like the photo). `openAccentSheet(of,
pick)` takes the circle and a callback; without them it is your own. **A
circle's page wears its wash as a profile's does** (`applyAmbient` on `#/c/`,
`paintWash` with the circle), so every circle washes from its photo or Tria's
ramp even before the SQL runs. **A host's circle page had a third pill, Edit** (Zoe), until it became
the bar's gear on 2026-12-30. **Its stat line is the profile's** (2026-11-08, Zoe:
"use icons ... like how we updated profiles friend count"): icons and counts,
no words or dots (`statIco`, one `.account-stats` rule for both heads), a
pencil for its posts (only where they can be read), the people mark for its
members (a button signed in) and the host's own small face and name. **An
invite-only circle's lock rides its c/slug** (Zoe: "in the c/ like in the
header"; on its name for an hour), after the words in their own ink, on the
bar's title and the head's handle, to everyone (`.title-lock`,
`mountToolbar`'s `lock`), and in the composer's Who can see this, after
its row's NAME (Zoe, 2026-11-12: "private circles need lock icon on audience
picker", then "put it in the name not the smaller text"; `roomBtn`) and on
the field's c/slug once it is picked (`audienceLockInner`).
Natively the title lays the same markup after its
text (`titleSpec`'s `lock`, `lockSize`, `lockGap`, TriaSVG in the title's
`apply`); an older binary shows the words alone. A change to the line alone
swaps the line, never the head, so the face doesn't blink (`wireStats`).

## 2.0's second pass: invite-only circles, the circle form, the profile (2026-10-23)

**A circle can be INVITE ONLY** (Zoe: "add privacy options like profile
settings ... invite only circles should be a thing"), `supabase/circle-privacy.sql`,
**confirmed run** 2026-10-23. `communities.invite_only`, a `community_invites` table, and the
rule as a BEFORE INSERT trigger on `community_members` (`community_invite_gate`),
so neither `join_community` nor `create_community` is restated and the two
unrun circle files can go either side of it. The host picks it on New circle
and Edit circle in a **Who can join** field shaped like the composer's audience
field (Public or Invite only, a sheet, `communityJoinInner`), above the handle; a new one is
created then switched (`Store.createCommunity`'s `inviteOnly`). Any member's
Invite records the invite (`invite_to_community`, friends only) before the DM;
the join uses it up. An invite-only circle is still on Discover with a padlock
on its handle ("Invited" or "Invite only" after it, no Join pill unless you
hold an invite), and a stranger's pill on its page says "Invite only" with no
tap. **A public circle's posts are readable by anyone** (Zoe: "if a circle is
public posts should be visible"), signed in or out, through
`supabase/circle-public-posts.sql` (**confirmed run** 2026-10-26: anon reads
`audience=eq.community` rows from public circles), which widens
`community_reads_post` and leaves `can_view_post` alone. An invite-only
circle's stay with its members. RSVPs are still for members (and the author's
friends); likes and comments opened to anyone on 2026-11-05 (`Store.canReact`).

**New circle is the composer's page**: the serif nameplate kept on the page,
the circle's face where the type mark sits (76px, the camera on its rim; with a
photo on, a tap asks Choose another or Remove photo), a full-width Start circle
(Save in the editor) at the foot, no bar check, no lede, no caret on arrival on
touch.

**Your own profile wears Edit profile and Share profile** as two quiet pills
under the identity; the ••• keeps Connect to calendar and About. **Pronouns
live in Edit profile's combo box** (`.combo-sub`), between name and bio.
**A plan needs a date** (the time stays optional), in the composer and the
editor. **Publishing twinkles** (`hapticTwinkle`, was one SUCCESS). Music's
page has no "Song" label and its pick wears the feed's 128px sleeve. Discover's
people cards have 80px faces, 1rem padding and are 216px wide to keep 4:5 (the
bio clamps to two lines), and its search rows 56px.

## 2.0 is circles (2026-10-22)

**A circle is a space for an interest** (in copy a circle is a circle, a place or a space, never a room: Zoe, 2026-11-08) that anyone can start and anyone can
join, at `#/c/<slug>` (clean link `/c/<slug>`, the way reddit has `/r/`). Zoe:
"use existing audience and group chat features", so it is NOT a third kind of
thing. Its posts are an **audience** (`posts.audience = 'community'` plus
`posts.community_id`; the composer's lock lists your circles under the people
picker, and a circle's Post button opens the composer aimed at it). **A circle
is just a feed: it has NO chat** (Zoe, 2026-10-23: "the chat is nice for
activities when people need to actually coordinate but I don't see a use here
when people can comment on posts"). It had a group chat (`chats.kind =
'community'`, its roster kept equal to the circle's by trigger); the client
drops those as it reads them (`Store.applyChats`), and
`supabase/drop-circle-chats.sql` (**NOT run** as of 2026-10-23) stops making
them and deletes the old ones with their messages. A member's two pills are
Post and **Invite**. Its head says the name, and its `c/<slug>` follows a profile's
@handle: hidden at phone width, where the bar's title says it
(`.account-handle--bare`), shown on a desktop. **Signed out, a circle still
shows its size** ("N members" on its page and its Discover card, no faces, no
roster sheet): rosters are `authenticated`-only, so anon reads a count-only
definer function, `community_sizes()` (`supabase/public-circle-counts.sql`,
`Store.communitySize`), never the names. A non-member's feed of an
INVITE-ONLY circle says "What's said here is for this circle."; a public one
is simply read.  **The host hears every join**: a
row in Updates (`circlejoin`) and a push (`supabase/circle-join-news.sql`).
The host can rename it, edit its about, give it a photo (cropped like a
profile face, `setCommunityPhoto`), take people out, and **delete it**
(`deleteCommunity`, which takes its posts with it); the slug never
changes. When the host leaves, the longest-standing member inherits; when the
last member leaves, the circle closes the same way a delete does. Ten circles
held per person. A circle post is reposted inside its circle and quoted
anywhere (see Repost inherits, quote chooses); it can be pinned to its author's
profile (2026-11-11, Zoe; a reader who can't read the circle doesn't get
that pin, `pinsFor`).
**Starting one is celebrated** (Zoe, 2026-10-23): the new circle's page opens
with the brand's stars bursting off its face (`celebrateFace`, cyan and green
alternating) and a twinkle haptic in step with them (`hapticTwinkle`, the app's
one multi-beat buzz), and **so does every new face** (Zoe, 2026-10-23): your
own photo from Edit profile and a circle's from its editor (`celebrateArrival`);
your own photo's stars are your `--heart`, a circle's stay the brand's.
**A song you share lands the same stars** on your On repeat square, in your
`--heart` (Zoe, 2026-10-24; `paintOnRepeat` takes `justPostedId`, stars only,
since publishing already twinkled).
The burst waits for the face to decode, and a face just uploaded keeps drawing
its own crop for the session (`Store.localFace`, read by `sizedSrc`), so it
never loads twice, and an empty circle offers its first post in Discover's
dashed card with a quiet pill (`.community-first`). It can take its photo
from the start: New circle carries the editor's photo and crop, sent behind the
navigation once the circle exists. Joining says "You've joined c/<slug>."
**An invite is a DM** (Zoe:
"without bloating the app"): the circle page's Invite pill
(`openCommunityInvite`, the chat roster's picker; since 2026-10-26 a tap only
ticks a friend and the dock turns from Done into Send invites, its words rolling
over and the band washing in, then sends them in one go), which sends
your friend "Join me in c/<slug> on Tria." with the link, and a thread draws any
circle link as the circle under the words (`circleInMessage`, `.msg-circle`).
No table and no new update kind; a friend whose DM already holds your link for
it shows as invited.
A plan posted in a circle can be answered by its members (`canJoin`), and only
the members who answered are reminded.

**NAMING: in code a circle is a `community`** (table `communities`,
`Store.communities()`, `post.communityId`, `renderCommunity`, `.community-*` in
CSS), because `circle` already means your mutual friends (the `'circle'`
audience, My Circle). Every word on screen says circle and `c/<slug>`. Do not
rename either side.

**Where a circle's posts are read:** its page, their own post page, **the
author's profile** (`Store.postsBy`) and **My Circle when you or a friend wrote
them** (`Store.feed`) (Zoe, 2026-10-23; a top-of-feed "new in your circles" card
was built and taken out the same day in favour of this). My Circle shows them
only for circles you share, said in `Store.feed` since public circles opened
their posts to RLS; a stranger's circle post stays in the circle. A card says which circle it was
said in above its byline in the repost line's style, "Posted in **c/slug**" with
the circle's mark (`communityTagHtml`, hidden on the circle's page).

**Discover IS circles** (Zoe: "remove the posts from the Discover feed. THIS is
the new way to discover."). It shows NO posts: today's daily, then **Circles**
(a dashed Start a circle card, gone for good on its fifth X and always also a Circle row in the New sheet, then yours, then the rest, by last sign of life,
`Store.communityPulse`), then Share Tria. **People, under the circles** (Zoe, 2026-10-23, `after` in `communitiesSectionHtml`; it sat over them that morning): a sideways rail
of 200px 4:5 cards (`peopleForRail`, `.person-card`), strangers only (no
friend, follow or request of yours; someone who added you first stays), most
friends in common first, then newest account; face, name, "Friends with Ana and
Ben" (names, never a number) or the @handle, their bio (Zoe: "not recent posts. just
bios"; none says "Private account" on a locked one), and the
row's own tie (`tieHtml`). A card answered this visit keeps its place
(`railKept`). Signed in only, gone while searching. Every circle is drawn as **the daily's
own card** (the same `.daily-card` classes, Zoe: "style circles like the daily
cards"): handle as kicker, name as the serif headline, about as the hint,
members' faces and count in the foot, the daily's pill as Join (which joins and
walks you in), and the circle's photo at 90px on the card's left with its handle and name on its right and the about full width below (2026-11-01; it was 52px in the top corner). No eyebrows: no
"Circles" caption, no kicker on the Start card. **Every card's pill is full
width and 52px tall** (`.daily-card .daily-answer`, Share Tria too, which is
painted CSS now and no longer a native page button), worn as hairline glass
with a thin wash of the band, the daily tag's look (Zoe), and the
page runs on ONE GAP, ~15px, from the search field down through every card
(Zoe: "even the spacing between search and cards"). No hairline over Share Tria
on Discover. Search runs **people, then circles, then posts** (Zoe, 2026-10-22, reversing
"never posts"; circles moved up to second on 2026-11-07): people as compact
rows, the best four and a More people under them (a person matches on name,
then on what they've said), then circles, then every post you can read that
says the words (never a repost, a circle's or a song). While the field holds the caret or a query, the bar's + is a back
chevron that empties it; the field has no focus ring. The masonry wall and the trending tags are gone from it. **On repeat
moved to My Circle** (Zoe: "add on repeat to circle feed"), over the feed and
the week-of cards (`paintOnRepeat`), with no "On repeat" eyebrow, and it is
your people's songs: you and your friends, never a circle's post
(`songPostsOnRepeat`). **It is a WEEK** (Zoe: "the on repeat section at the
top should be a weekly thing, posts for music aren't needed"): each person's
newest Music post from the last seven days. **A Music post is in no feed**
(`isSongPost` in store.js: not My Circle, not a profile, not a circle, and it
can't be reposted or aimed at a circle), so On repeat is the only place a song
is read. A square opens the song itself, and a friend's square carries the
post's own like, given by a double tap: no coloured corner heart and nothing
to tap there (Zoe, 2026-10-26: "no colored corner icon"), only the small white
heart a like glides into, so a double tap only adds. **A friend's cover is gestures** (Zoe, 2026-10-26: "double tap
to like a song and hold down to reply"; the speech bubble is gone): a tap plays
it once the 280ms double tap window passes, a double tap likes it (only adds)
with a big white heart springing up on the cover and the like's sparkles
bursting off it in white, then shrinking with the glide into the bottom right
corner overlapping it (separate `scale` and `translate` tracks, each eased),
staying there small (16px, white, `.np-liked`, worn as `is-liked` so a like
never rebuilds the rail mid-glide; `popSongHeart`), and a hold (380ms, the sleeve sinking as it charges; a finger still past 140ms is a hold, so its first wander is spent and nothing scrolls under it) opens your DM
with the song on the bar, a clear `.hold-shield` taking the finger until it
lifts so the thread inherits nothing (`wireSongGestures`, `replyToSong`; a
right click on a desktop). **The keys wait for the lift** (`songHoldLift`,
read by `setChatSong`): raised under the finger, the lift landed in the web
view as a tap and took them straight back down. **The gestures are told once** (Zoe: "a quiet
soft cta"): a week card under the rail, its title in the page's weight, gone
for good on its x or the first double tap or hold
(`tria:song-hint-seen:v4:<user>`, `.np-hint`, `dismissSongHint`). The anchor wears `data-taps`, which the outbound handler leaves alone
until the cover clicks itself with `data-go`. **The reply chip over a chat's bar
is the bar's own size** (full width, as tall, its corner and type). The
listening status (`freshSong`) still has no week, so a song
pin doesn't blank.

**Album art is rounder** (Zoe: "round the edges much more of all album art,
that'd be cuter", then "a bit less rounding"): `--radius-art` is 20% of the square (`--art-round`), on every
song sleeve (`.song-art`, `.np-art`, a song pin's `.pin-art`), and a music
post's sleeve is **128px in the feed** (was 76, Zoe: "1.5x2x bigger"), and the boxes that hold one
at a known size and pad (`.card-song`, `.song-now`, `.pin--song`) stay concentric
by reading `--art-round`. Photos keep `--radius-img`. **Every flat card in a
page wears the soft corner, `--radius-soft` (24px)** (Zoe: "unify everything
with the more rounded edges ... so everything has that cutesy roundedness"):
the daily and circle cards, a quoted post, the Updates push ask, a profile's
pins (their art concentric inside), the week-of cards, a chat request. Floating
glass (menus, sheets) keeps its own ladder.

**A like is a heart and nothing else** (Zoe: "remove the other types of
reactions other than liking"). The fan, its four marks, its tick and its CSS
are deleted; `likes.reaction` is left in the database, never read or written,
so an old thumbs up reads as a like. My Circle's tab was a house for an afternoon and went back to the ring with
a centre (Zoe). **The + sheet is titled
New** (was Create, then Share), and a song wears a music note (`ICONS.music`), not the
speaker, which is a video's sound again.

Every rule is in `supabase/add-circles.sql`, `supabase/circle-photo-delete.sql`
`supabase/circle-join-news.sql` (**NOT run** as of 2026-10-23: until it is,
the host gets no push, though Updates shows joins) and
`supabase/drop-circle-chats.sql` (**NOT run**, see above);
the reasoning is in
[docs/data.md](docs/data.md) under "Circles". **The push function changed too**
(a mention in a circle only reaches members, and circle plans remind only
members who answered; it can still name a circle's chat in a message push,
which is dead once drop-circle-chats.sql has run).
