# Moments

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## Circles is off the deck, in the menu (2026-12-31)

Zoe: "make the circles under friends on the sidemenu not a place card".
**The deck is Mini City and CyberDefense**; Explore
circles is a row in the sidebar ([tab-bar-and-header.md](tab-bar-and-header.md)). It is out of `HOME_CARDS`, so Cards on My Circle no longer lists it.
Where the section below counts three, it is history.

## The places are cards under the rail (2026-12-30)

Zoe: "circles cyberdef and mini city should be card on the top of the feed instead
of in the moments bar. bring back the card we made with the live view of someones
mini (update for kin and polish that draft), and give the other cards a similar
treatment". **The rail is you, then your people, and nothing else.** Under it, over
the posts, `#home-cards` (`HOME_CARDS`, `paintHomeCards`, `mountHomeDeck`). They were
above the rail for part of the day ("above moments por favor", then "ok moments on
top my b"), and a tall one beside two small ones until that evening.

**One size, the column's width, in the daily's carousel** (Zoe: "lets make all the
cards the same full width size and make all three in a carousel like the daily
answers for consistenty"). The box is `.deck`, the 1/3 in the daily's corner, and the
hand is the daily's own: `wireSwipeDeck` and `layDeck` serve both, so change it there.
It ends, it never loops, and it is where you left it (`homeCardAt`, for the session).

- **Each card is only the view of its place, live and edge to edge** (7:5, 2:1 on a
  desktop; Zoe: "the card should only be the view of the other place"), with its button
  on it at the foot: Visit Mini City, Play CyberDefense, Explore circles, in the
  reader's colour ("include the buttons below in the card and make it the users color
  like daily add yours"), so `.publish-fill` at Add yours' 52px, on solid paper, not glass, so
  the words read over a street or a night. A tap anywhere on the card goes there too. Tried and dropped the same day: the button
  under the deck, then under the view on a strip of the card's own paper.
- **Only the card in front runs** (`el._show(inView, front)`). The one behind is parked,
  or, with no still to show yet, boots four seconds later so a first swipe never lands
  on an empty card (`LIVE_AHEAD`).
- The two games are their own pages in a frame (`liveFrame`, `?watch`): the last
  still is laid first (`triacity.watch.<id>`, `cyberdefense.watch`), the frame is
  made after half a second with no touch or scroll, and it is parked off screen. A
  card's node is made once a page and never moved, since moving a frame reloads it.
- Circles is drawn here (`circlesWindow`): the field's own packing and glass, the
  nine biggest, drifting. No circles to explore, no card.
- **A hold raises Remove from My Circle**; Edit profile's Cards on My Circle puts it
  back (`cardsOff`, `tria:cards-off:<me>`, on the device). What was taken off the
  rail stays off, but CyberDefense starts on, since it was off there for everyone.
- Gone with it: `railPlacesHtml`, `railOff`, `RAIL_CIRCLES`, `RAIL_OFF_FIRST`,
  `.np-place`, `.np-glass`. `games/rail/` and `gen-rail-buildings.mjs` are unused.
  Every rail place below is history.

## Your face with the + on its bottom left (2026-12-30)

Zoe: "go back to the old version we had with the + in the corner," then "lets try
putting it on the left corner so the second charm is still visible." **With nothing
up, Your moments is your clear picture, both charms, and the small + on its bottom
left** (`.np-add`), in the grey ring, all one button. With one up it looks the same,
named You, and only the + adds. Until then the + sat bottom right over the second
charm. Tried on 2026-12-29 and taken out: a bare + on a disc, then
your picture blurred under a big + ("I really dont like the design"). The slot with
both charms and no + in the 2026-12-27 note below is history too.

## CyberDefense off by default (2026-12-29)

Zoe: "hide cyberdefense but still allow the option to add it," then "by default."
**The rail is Mini City and Circles until someone adds CyberDefense** in Edit
profile's Places on Moments, where it is listed unchecked; a hold still takes it
off again. Everyone starts with it off, whoever had it up included. Adding it is
kept as `+cyberdefense` in `tria:rail-off:<me>` (`RAIL_OFF_FIRST`, `railOff`). The
Base in Mini City still opens the game.

## The row larger again (2026-12-29)

Zoe: "make the moments bar larger." **The cell is 84 on every phone**, from 76
(`--np-cell`, `--np-k` 1): a face 74, the + 26, names 0.8rem. The gap stays 10,
so on a 402 phone the first friend still peeks in. The 76 below is history.

## The row a bit larger (2026-12-28)

Zoe: "make the moments row a bit larger." **The cell is 76 on every phone**, from
70 (`--np-cell`, `--np-k` 0.9048): a face 66, the gap still 10, the + still 24,
names still 0.74rem. On a 402 phone the first friend shows by about two thirds,
where at 70 they were whole. The 70 and 60 below are history.

## Your moments again, in a smaller row (2026-12-27)

Zoe: "add my moments add yours but make the row smaller so my friends' are
visible." **The rail is the places, then you, then your people**, and the viewer
goes in that order (`momentStacks`). With nothing up your slot is **Your
moments** (`.np-mine--face`): your picture and both charms in a seen face's grey
ring, all one button, a tap making one (`shareMoment`), no + on it. With one up
it says You, a tap opens the viewer, and the + is on the corner.

**The cell is 70 on every phone, not 84** (`--np-cell`, `--np-k`; 60 was tried
first, Zoe: "not that small of a row"): a face 60, the gap 10 (was 14), the + 24,
names at 0.74rem taking the gap so CyberDefense and Your moments fit. On a 402
phone the first friend is whole. The 84s, 74s and 14s below are history.

Earlier that evening the slot was off and your own Moment came last (Zoe: "remove
my profile from moments so that I can see others'"). It had also gone and come
back on 2026-12-23 ("get rid of share a moment placeholder", then "add the add
yours back but call it your moments").

## CyberDefense's icon is the Railgun (2026-12-27)

Zoe: "make the cyberdefense places icon the turret", then "no, the railgun. like
the app icon itself", then "angle the railgun the same way as mini heights."
**The place is CyberDefense's app icon's Railgun**: the long rails with three lit
coils, the brown plinth, the purple ring, no ground, beam or eyes. **It runs along
Mini Heights' front**, up to the left (`AIM` in gen-rail-buildings.mjs; the icon's
own goes up to the right), rendered turned, never mirrored, so its light agrees
with the building's. A face's 74 wide by 61.67, on the faces' foot line. The model
(`HERO`) is in the script, since the game's own Railgun stands on a solar garden
now; the renderer and palette are the game's. The Base below is history on the
rail; in Mini City it is as it was.

## CyberDefense back on the rail (2026-12-27)

Zoe: "add cyberdefense to places." **The rail's places are Mini City,
CyberDefense and Circles**, in that order, and Places on Moments lists the
three. It was the Base's own art (`games/rail/cyberdefense.webp`,
`.np-place-px`), and a tap opens the game (its card went the same day). It was off from 2026-12-23
("remove cyberdefense"). The Base in Mini City still opens the same sheet. A
phone that had taken it off before keeps it off.

## Circles in glass (2026-12-24)

Zoe: "make the mini city and circles icon the same visual family and make it on
brand to tria but also kinda frutiger modern." **Circles is three glass orbs**
(`RAIL_CIRCLES` in app.js, `.np-glass` in app.css): the mark's three circles,
blue, pink and Tria's teal ramp in front, see-through where they cross, a white
rim, one soft highlight and a light from below, each on its slow float, in fixed
colours. **Mini City keeps Mini Heights' own art**: three glass towers in the
same material were tried and taken out the same day (Zoe: "mini city looks bad",
"use the old mini city building"). A hard-edged gloss was dropped too. The
Explore circles card keeps its flat Venn (`vennDiscsHtml`), unused.

Zoe, same day: "there should be less padding between mini city and circles."
**Mini City's cell is 67, not 84**: the building's 57 and a face's 5 a side, so
the gap to Circles is the gap between two faces. Then "give a bit more breathing
room for all elements in the row": **the rail's gap is 14px**, the gutter's, from
0.7rem (11). Much more and the fifth face stops peeking in on a 402 phone.

## The daily off the rail (2026-12-23)

Zoe: "remove dailies from moments bar." The Daily was a third for an evening
("put the daily in the moments row"), its sun in the Venn's discs. The daily is
on Discover, and its mark is still the ring and eight dots (`ICONS.daily`; Zoe,
same day: "redesign the daily icon everywhere. something more on brand. match it
withj the circles icon"), in the New sheet and the admin's Dailies tab. The Sunny
charm is a star and keeps it.

## The row back to 84 (2026-12-23)

Zoe: "go back to the size before I asked for smallr." **The cell is 84 on every
phone**, a face 74, as before; the 76 below is history. `--np-cell` and `--np-k`
on `.nowplaying` stay as the dial.

## The row, smaller, so the next one peeks (2026-12-23)

Zoe: "make the moments row a bit smaller so its clear theres more content."
Four 84 cells filled a 402 phone to its edge, so the rail looked finished.
**Under 420 wide the cell is 76** (`--np-cell` on `.nowplaying`, with `--np-k`
for the art): a face 66, names at 0.74rem so CyberDefense still fits, and the
fifth shows by about half. At 420 and up it stays 84, where the fifth already
shows by half. Change the cell there and everything in the rail follows.

## Circles back on the rail (2026-12-23)

Zoe: "put circles in the moments row after cyberdef using the triple circle icon
on the card." **The rail's places are Mini City, CyberDefense and Circles**, then
you, then your people. Circles is the Explore circles card's Venn
(`vennDiscsHtml` at `RAIL_VENN_PX`, 5px a unit, so 74 wide, a face's width in the
84 cell), lit by `inkVenn`, centred like a face. A tap goes to `#/circles`
(`goKept`); a hold takes it off and Places on Moments puts it back, as the other
two. Shown only while there are circles to explore. Discover's card went the
same day (Zoe: "remove the circles card from discover"), so this is the way in.

## Circles off the rail, seen wears grey (2026-12-20)

Zoe: "remove circles from the bar, add the old circles card baxck to discover."
Circles, its Venn and its row in Places on Moments went, and Explore circles is
Discover's card again. History since 2026-12-23, above: Circles is back on the
rail, and the card went.

Zoe: "lets use a greyed out bar to show that its a moment thats been viewed like
insta." **Seen wears a grey ring**: the same place as the unseen ring, 1.5px in
the muted ink at 55%, where a seen ring used to fade to nothing.

## The places first again (2026-12-20)

Zoe: "put moments after mini city and cyberdef on the bar on circle feed," then
"oh circles too." **The rail is Mini City, CyberDefense and Circles, then you
(your face or Share a moment), then your people** (`nowPlayingEl`,
`railPlacesHtml()` ahead of the stacks). The "friends first" order below, every
place at the end, is history; the hold and Places on Moments are as they were.

Zoe, same day: "lets drop the size of the height of the row, that way more
content is visible." **The rail's cell is 84, not 104**: a face 74 (was 92) with
its 3px ring at 84, the + 26 at 54, Mini Heights 64 by 74 (57 until it was two homes deep, 2026-12-27) and the Base 78 by 58
(0.8 of their art, so the Base's pixels are no longer a whole three device
pixels each). The strip is about 108 tall, from
about 128. The 2rem under the rail is unchanged.

Zoe, same day: "remove my share a moment, we already have the + button below."
The slot went, then Zoe, minutes later: "bring bad add a moment." **Share a
moment is back** where it was, after the places, while you have nothing up; your
face with its + on the corner takes its place when you do. With every place
taken off and no slot or face to show there is no rail.

## Friends first, and a place can be taken off (2026-12-20)

Zoe: "friends moments should also appear before the tria stuff." **The rail is
you, then your people, then the places** (`nowPlayingEl`): your face or Share a
moment, every stack, then Mini City, CyberDefense and Circles at the end. The
places led the rail until now; that is history.

Zoe, same day: "if I hold down on mini city or cyber defense or circles, allow
me to remove it (or add back from profile settings)." **A hold on a place**
(`wireRailHold`, the comment's 450ms, a drag cancels it, the lift's click is
swallowed; a right click on a desktop) raises a sheet named for it with one row,
**Remove from Moments**; the toast says where it comes back. **Edit profile's
Places on Moments** row (`settingRowHtml('rail', …)`, under Open songs in) opens
a sheet of the three, each a check that flips in place, with a Done (the one
picker with a dock, since every tap is already taken). Its value reads All, None,
or the names still on. Kept on the device per account (`railOff`,
`tria:rail-off:<me>`), like the other device settings; no SQL.

## Circles on the rail (2026-12-20)

Zoe: "add circles to the moments bar with the tri circle thing we have on the
current card." A third place after Mini City and CyberDefense, before Share a
moment: **Circles**, the Explore circles card's own Venn (`vennDiscsHtml`, the
card's three `.cxm-node` discs, pink, blue and Tria's teal, each on its slow
float, lit by `inkVenn`), drawn at 6.2px a unit so it is 92 wide like a face,
and centred in the 104 as a face is rather than stood on the foot line (it is a
mark, not a building). A tap goes to `#/circles` (`goKept`, as the sidebar's
row). Shown only while there are circles to explore, as the card.

## The places at the head of the rail (2026-12-19)

Zoe: "where the Share a Moment sits on the top of the circle feed, lets add mini
but detailed and game accurate version of the buildings from mini city and
cyberdefense before the share a moment button." The rail starts with **Mini
City** (Mini Heights) and **CyberDefense** (the Base), then your place (Share a
moment or your face), then everyone else (`railPlacesHtml`, `.np-place`). Each
is a 104 cell like a face, the building standing on the faces' foot line with
its name under it; no disc and no ring, so it reads as a place, not a person.
A tap goes in as the sidebar's rows do: Mini City straight into the city
(`CITY_HOME`), CyberDefense its sheet (`openGameSheet`). Signed in only, and
only when the rail shows at all (no friends and nothing up is still no rail).
**The art is the games' own, drawn out of them** by `node
gen-rail-buildings.mjs` (a local server on 8765, Playwright) into
`games/rail/`: the Base is `SPR.base[0]` untouched, drawn 1 point an art pixel
(three device pixels, `pixelated`); Mini Heights is the city's own tower job
(`towerModel` through `renderISteps`), fitted into 92 by 92 points at three
device pixels a point, each pixel the area average of the art under it put back
on the nearest colour the art uses (taking the commonest colour broke the arch).
Lossless WebP, about 19KB. **Mini Heights is seven storeys, always** (Zoe, same
day: "make the tower a little shorter and resize for better size compared to
the base", then "find a happy medium", "not that short"): 71 by 92 points over
the Base's 98 by 72. It first followed the city's height (`max(3, ceil(residents
/ 10))`, a file a storey count 3 to 12), which drew 12 storeys on a signed in
phone and towered over the Base; then five storeys at 80 points, too short. Both
are history.
**Rerun the script when either building's art changes** (`STOREYS` and `BOX`
are its dials), then bump and sync. Still, not animated: the Base's radar and
beacon loop is left out.

## Moments (2026-11-04)

**A Moment is an ordinary post that lasts a day** (Zoe: "24hr posts ... they can
live where the music currently lives, as an extension of it"; she named it
Moments over "In passing"). It is a FLAG, `posts.moment`, not a type: the type is
still inferred (note, photo, find, poll, and a song once
`supabase/moment-songs.sql` runs, **NOT run** as of 2026-11-04), never an activity
or a repost (`posts_moment_shape`). **The New sheet's Music row is Moment now**
(`ICONS.moment`, a bubble pair, off centre so it never reads as a lens; options in
https://claude.ai/artifact/HQYYdesESYAuKUS6NATGsA), and **Activity left the New sheet**
(Zoe, 2026-11-04): it is Note, Moment, Daily, Circle, a plan being the
composer's calendar button. **The Music button is back in the attach bar**
(Zoe, same day, `opts.song` on `richNoteField`, not on a daily answer): on a
note it makes a Music post as ever, on a Moment a song for a day, which On
repeat's week leaves out (`myWeekSong`, `songPostsOnRepeat`) and the rail draws
as a Moment with its sleeve. Moment opens THE composer in a moment mode, like the
daily's (`pendingMoment`/`composingMoment`): New moment, its own mark, no
caption over it (Zoe took the eyebrow off), no calendar, and an audience of My circle or Choose people
(`wide: false` drops Anyone, no circles). **It lives on the rail over My Circle and in no feed** (`offFeed` in store.js,
also off profiles, circles, pins, reposts and Discover search). **The rail is
one round face per person, their posts STACKED like stories** (Zoe, same day:
"each persons moment posts stacking like instagram stories do", then "just
someones pfp no matter how many posts", "circle everything", "just display name
is fine"): `momentStacks`, a stack being their song for the week then their live
Moments oldest first; the face (`.np-avatar`, 92px since 2026-11-06, Zoe: "a touch smaller", from
104; with its ring it fills 104) and the name, nothing under it. **Unseen wears a solid
ring** (Zoe, 2026-11-06, replacing a soft glow under the face): 3px of the
POSTER's band, not the reader's, 3px off the face (`ringFor`, `.np-ring`, a
masked donut): a pick's band, a photo's `bandFrom`, `--brand-band`, or
`--mono-band` for None. Squircles and moment previews in place of faces were
weighed and passed over: a row of squircle photos reads as app icons, a face is
round everywhere else, and a preview leaves a text Moment second class. Seen
ids are kept per device (`tria:moments-seen:<me>`).
Order: you, the unseen, the rest, by newest. Your face wears a + for another
Moment; with nothing up, your place is a round + saying **Share a moment**
(`shareMoment`, the moment composer, Share a song only without
add-moments.sql). **A tap opens the viewer** (`openMoments`, an overlay that
locks the page like a sheet, so the native chrome stands down, and route()
closes it): Tria's paper with a wash off the top-right corner (a photo or a song
takes its picture's own colour, Zoe; anything else, or a sleeve that won't sample, the poster's), face, name, age
and a bare x (the paper is always behind it), the content set as the feed sets it
(a short note big in the serif, a song's sleeve, title and Listen). **Nothing
advances by itself**: tap right for next, left for back, on into the next
person, a double tap likes (the heart where the finger was), a hold hides the
chrome, and on your OWN opens Edit moment and Delete moment (`openMyMoment`, or
Listen/Change song/Take it down for your song).
**One thing moves per gesture (2026-11-06, Zoe: "the full screen should move
down to dismiss rather than just some content").** Three layers: `.mv`, the
`.mv-veil` dim over the page behind, and `.mv-card`, the whole screen. A pull
down carries the CARD with the finger, shrinking a little and rounding its
corners as the page shows through; past `DISMISS_AT` (110px) or on a flick it
falls away, else it springs back. Each person is a whole `.mv-page` (face,
frame, rail, dots, and its own wash), so **a sideways drag is a page drag**:
the next person's page comes in beside it one to one, going on 28% of the
width or a flick (`slideIn`, `mvGlide`), and a tap past a person's last frame
slides the same way. Past the last person a swipe on closes. **A pull up
replies** (past `REPLY_AT`, 70px, the frame rising against a stiffening spring,
the reply words inking, their chevron rising and a LIGHT haptic arming it, Zoe
2026-11-05). **Reply is the foot** (Zoe, 2026-11-06: "replies at the bottom of
moments, cleanly ... more clear about the swipe up gesture"): `.mv-foot`, a
soft up chevron over "Reply to Ana", centred, no pill (Zoe: "remove the
pill"); a tap or a pull up (the words included, a drag never also clicks them)
opens the DM. Hidden with no Reply (`.no-reply`).
**Vertical paging between people was weighed and passed over** (Zoe floated
Reels' grammar, "not married to vertical scroll"): one axis would carry three
jobs (next person, close, reply), and a swipe through faces is the infinite
feed Tria isn't.
**The reactions are a rail on the right** (Zoe: "stack them like tiktok/reels
style"), `.mv-rail`: the heart, the song's play (its ring still runs round it),
the •••, **bare 24px icons, no discs** (Zoe: "I dont love the circle buttons";
the top bar's glyph size), a soft paper halo for a photo behind, no counts.
**The viewer is a grid** (2026-11-06): every Moment's words and the face start
on the gutter; every icon, the x included, ends on it (`--mv-inset` pays back
the 44px hit box); words keep clear of the rail's lane (`--mv-lane`); and ONE
BASE LINE (`--mv-base`: the Reply foot, held to its true 56px `--mv-foot`, plus
`--mv-lift`) carries both the last line of the words and the foot of the last
icon. **A song Moment with words of its own** (a headline or a note, `momentSaid`)
**is a words frame**: the words centred, and the sleeve frame's own caption
(serif title, artist, Listen) at the foot, the three as one group beside a
112px sleeve as tall as it (`tuneHtml`, `.mv-frame--tuned`; Zoe, 2026-11-07:
"let the user's content shine", "this with lil album", "bigger album and group
the listen button with the info"). A title stays on one line and
moves like Apple Music's when it's too long (`runTune`). In the head, under
the name, was tried and taken out the same day. The page still wears the
sleeve's wash, and the rail still plays it. Without words it is the sleeve
frame below.
**Every type is laid out alike** (Zoe: "all types of moments should have
a consistent layout"): the thing itself centred (a picture, a song's sleeve, or
the words), its words at the foot as a caption: a song's title, artist and
Listen moved there from under the sleeve.
**A stack of one has no indicator; two or more get soft dots under the face**
(2026-11-06, left under the avatar; they were at the foot until Reply took it), the
current one a pill (`.mv-dots`, Zoe: "no need for the gross instagram line
indicator if its only one moment"). The hairline segments are gone.
**A reply is a message, not a comment** (Zoe, 2026-11-05: "adding a comment
should actually be replies"): Reply (`replyToSong`) is your DM with the frame
on its bar. Your own frame, or someone you can't message, has no Reply, and
your own heart opens Likes. Every frame has a ••• (yours edits, anyone else's
reports and blocks). **The chip on the bar is led by what the frame showed**
(`setChatSong(post, pic)`, Zoe 2026-11-06: "text moments get the correct reply
preview (no album art)"): a song its sleeve in the round crop, a photo the very
photo answered (a carousel's, not its first) in the sleeve's round crop (Zoe: "the squircle dont fit"; a 12px soft square until 2026-11-06), a clip its
poster with a small play mark, words nothing at all (`.is-words`, padded as a
message reply). Words take the
vertical pan only when they really scroll (`.is-long`, a ResizeObserver), so the
pulls work on a short note. **The viewer is one reading column** (2026-11-06,
`--mv-col` 36rem, `--mv-side`): the head, stage and rail take the same side
inset, 14px on any phone and centred on a desktop. The stage stays full width, so
the tap zones (left third back, the rest forward) are unchanged. **On a desktop or an iPad (681px and up) the
viewer is a phone in the middle** (Zoe, 2026-11-07: "sized and padded
appropriately on desktop"): `.mv-card` is a 9:16 card, centred, 28px corners,
the page dimmed 62% round it, a click on the dim closing it, and inside it
every phone rule holds (full window, a portrait photo ran under the face and
its caption). The tap zones read the card's box, not the window's.
**A photo or clip Moment is edge to edge** (Zoe, 2026-11-06: "full edge to
edge ... captions and content below like tiktok and reels ... don't overdo
this"): the page takes `.is-pic`, the frame becomes the page-sized layer (so a
pull up still carries it), and the picture is centred and never cropped
(`contain`) on the page's own paper and wash. The caption sits at the foot in
the page's ink; **a long one folds to five lines with Read more** (`is-cut`,
the viewer's ResizeObserver, `toggleCaption`): a tap on the words opens it to
46dvh where it scrolls, a tap anywhere else folds it rather than stepping on,
and a hold hides it with the chrome. **Only a folded caption gets a contrast
layer**, one plain 82% layer of paper running on under Reply to the screen's
edge (Zoe: "just go with a regular opacity layer ... I fear we went
overboard"). **A picture 9:16 or taller** (`is-tall`, read off its own size as
it loads) reaches the face and the foot, so it wears the layer under any
caption or, with none, under Reply (`has-words`), and a lighter 60% one under
the head (Zoe: "top contrast can be less intense"). **Every layer is
feathered** on its open edge in eased steps over `--mv-feather` (64px), added
beyond what it covers, and the folded words feather out over their last line
and a half (Zoe: "feather the text above read more too"); dropping the
feather when the layer went plain was a mistake she caught. Tried and cut the same day: a blurred copy of the photo behind
it, a picture ending above Reply on soft corners (its dark band read as a
slab), feathered blur bands at the foot and the top, and a top scrim. **The
clip's sound is on the rail, in the song's play disc's place** (Zoe,
2026-11-07, `.mv-sound` in the rail, shown only on a clip's frame), and **a
clip follows the song's sound rule** (Zoe: "mute and unmute rules for music
... should extend"): it plays with sound by itself, through the ringer switch
(`clipSound` takes the PLAYBACK session), muting either a clip or a song
hushes every Moment until the app is opened again (`preview.hushed`), and a
tap on either speaker brings sound back to all. A browser that refuses sound
without a tap plays it muted and the speaker says so. The sound and mute marks are a soft filled speaker
(playSoft's rounding) with two waves or an x, everywhere.
Words frames are set in a further 10px (24px from a phone's edge) with 0.75rem
of air above and below the scroller; a pictured frame fills the column.
The rail's own double tap and hold are gone (`wireSongGestures` deleted).
The hint is v6 ("Moments last a day. Tap someone to see theirs, and double tap
one to like it."). **A day is enforced twice**: the client
drops it from `Store.posts()` (`momentLive`, `MOMENT_MS`) and a RESTRICTIVE
select policy hides it from everyone but its author (`supabase/add-moments.sql`,
**confirmed run** 2026-11-04: anon `GET /rest/v1/posts?select=moment&limit=1`
answered 42703 that morning and `[{"moment":false}]` that afternoon). Until it runs, `Store.momentsReady` is false and
the New sheet keeps Music. An older binary draws a live Moment as an ordinary
post until it expires.
