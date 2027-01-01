# Discover

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## The daily's face is a suggestion box (2026-12-31)

**Zoe: "the daily6hleft and sugegstion icon need a whole new design", "Id like a
suggestion box or something more unique for the icon. maybe use the icon the
way a pfp is used".** Over the question is a post's byline (`dailyBoxEl`): the
face is a box with a slip going in its slot, ringed in the reader's `--heart`
by what is left of the day (`dailyShare`), then Daily over the time left. **Its
picture is the box in Mini City** (Zoe: "make the pfp mini city style", then
"style the pfp like the real suggestion box"): `gen-daily-box.js` traces the
city's own model into `icons/daily-box.png`, in Tria's teal on the square's
stone, 69 art pixels across 46. **The box is the
one way to suggest** (Zoe, of a + on it and "Suggest one" beside it: "3 buttons
for suggest one is kind of fucking convoluted"): the row is the button
(`.daily-idea`, `openSuggestSheet`) and a press posts the slip. Signed out, or
with no `daily-suggest.sql`, it is no button. The bulb is gone, and the notes on
it below are history.

## Add yours is on the card (2026-12-31)

**Zoe: "put the add yours on the card for dailies like places".** It was one
button under the answers. Now every answer's tile has it at its foot, at the
inset My Circle's cards use (0.9rem), under the answer's own row rather than
over it, and it swipes with the tile. With no answers yet it is on the empty
card. Gone once you've answered, as before. The Friday ask is a field to type
in: on the empty card with its Add yours while nobody has answered (2027-01-01),
under the answers once someone has. "Under the answers there is only Add yours"
below is history.

## The daily's swipe is shared (2026-12-30)

My Circle's cards ride the same carousel ([docs/moments.md](moments.md)): the drag, the
arrows, the keys and "a drag is never a tap" moved out of `wireDailyDeck` into
`wireSwipeDeck`, unchanged. `wireDailyDeck` keeps the heights and the answers.

## The Mini City card lives on My Circle (2026-12-30)

It came back there, not here ([docs/moments.md](moments.md)). `cityCardEl` is gone;
`liveFrame` does its job. The card's sections below are history for Discover.

## Suggest is an icon, and no yesterday (2026-12-24)

Zoe: "make suggest an icon and remove yesterday. clean up the design with uxui
standards for a cleaner polished design". Over the question: "Daily" over "5h left"
and a bulb (`.daily-idea`) that opens **Suggest a daily** as a sheet
(`openSuggestSheet`: a two line field, Send, Return sends; it rides the keyboard
by `--suggest-lift`, and unsent words are kept). **The bulb is the
time left's own grey** (2026-12-27, Zoe: "more like the daily 3h left text"),
18px in `--muted`, still a 44px target. A refusal says community
guidelines, never PG, and the Friday hint says neither (Zoe, 2026-12-27). It shows every day, the Friday
ask included. **Under the answers there is only Add yours.** The Today and
Yesterday tabs and `dailyPicked` are gone; a closed daily still opens, to read,
from an answer's chip. The 1/5 is one badge in one place, a tint of ink over
words. The sundial's sheet is as tall as its daily.

## The daily is one quote, its answers a carousel (2026-12-24)

Zoe, after the pile of cards below: "lets actually combine the carousel design
and the quote repost for a cleaner design". The question sits left on the bare
paper where a quote's sentence goes, and under it each answer is **the quote's
tile** (`quotedCardEl`, by `dailyAnswerEl`) in **the feed
carousel's box** (`.deck`, its gap, clip and "1/5"). The face and words lead
every tile, the picture under them to its foot, so the face holds its place
through a swipe.

**The type is a post's and a quote's, exactly** (2026-12-29, Zoe: "daily card
typography should look exactly like posts or quote repost"). It wears their own
classes, so it can't drift: Daily and the time left are a byline (`.byline-name`,
`.byline-meta`), the question `.card-title`, the hint `.card-note`, and the tile
takes no size, weight or line of its own over `.quoted-*`. The three sizes by
length and the fixed 4:5 or square box are gone: a tile is as tall as what it
says, a picture is square, and the box takes the front tile's height, on the way
between two while a finger is on it (`place`, `measure` in `wireDailyDeck`). The
1/5 is at the byline's end, since the foot is the row below.

**An answer does what a post does** (2026-12-29, Zoe: "now do reactions and
double tap to like and everything"). Under the words and any picture is the
post's own row (`paintDailyActions`, `cardActionsHtml`): comments (the thread's
sheet), repost, the heart, •••. It is drawn again only when it would read
differently, never under a moving heart, and `refreshPostViews` repaints it
after a repost or a delete (`host._restack`). Double tap the tile to like it
(`tapOrLike`, touch only), the heart falling into the row's. One tap still opens
the post. The whole tile opens the post, as a quote's does. No tilt, no peek,
no `DECK_TILT`.

## The daily is a stack of cards (2026-12-24, drawn differently since; its Yesterday and its suggest field are gone)

Zoe: "redesign the dailies card. we need an input available at all times for
people to type new dailies to add. Honestly instead of a whole page, a cute
swipable stack of cards for daily answers could be cool. and maybe a way to view
yesterdays".

`mountDailyStack` fills `#discover-pair`: **Today and Yesterday** over the
question, how long is left, the question and its hint on the bare paper, then
the answers, newest first (`wireDailyDeck`). Left is the next, right the one
before. **It ends, it never loops.** Where you were in each day's is kept
(`dailyTops`). Yesterday only reads. A mouse and VoiceOver get two arrows, the
keyboard its arrow keys. Only pictures within two
cards of the front are fetched.

Under it, Add yours until you have (an answer lands back here, yours on top),
then **Suggest a daily, always there** signed in (`dailySuggestEl`): straight
into the queue with no post, by `supabase/daily-suggest.sql`
([data.md](data.md)). Only the Friday ask, until you answer it, stands in for
it, being the same field.

**Nothing on Discover leads to the daily's page any more.** `#/daily/<slug>` is
the same stack by itself, for an answer's chip and links already sent, and the
sundial's sheet in Mini City holds it too. The old card (`dailyCardEl`), the
page's tile grid and its bar's Add yours are gone; `.daily-card` stays, the
material of the circle and guest cards. The notes below that speak of the
daily's card are history.

## No circles card (2026-12-23)

Zoe, once Circles was on the Moments rail again: "remove the circles card from
discover". Discover starts with the daily (signed out, the guest card, then the
daily). `circlesCardHtml` and `wireCirclesCard` are kept, unused; the guest card
still wears `.circles-card-acts`. Every mention of the card below is history.

## The circles card back (2026-12-20)

Zoe, later the same day: "remove circles from the bar, add the old circles card
baxck to discover". **Discover leads with the Explore circles card again**
(`circlesCardHtml`, `wireCirclesCard`, out of a search as before), over the
daily alone; the Mini City card stays off. (Circles is on the Moments rail again
since 2026-12-23, as well as this card.) The section below is history where it
speaks of the circles card.

## No circles card, no Mini City card (2026-12-20)

Zoe: "remove mini city and circles from the discover page". Discover no longer
leads with the Explore circles card (`circlesCardHtml` is no longer called) and
the pair no longer holds the Mini City card (`cityCardEl` is no longer called):
`#discover-pair` is the daily alone (`.is-single`), hidden on a day with no
daily. The functions and their CSS are kept, unused. The square's circle cards
and the Moments rail's Circles place are untouched. **The sections below are
history where they speak of either card.**

## The pair: the daily and the Mini City card at half width (2026-12-12)

Zoe: "add a new discover card for mini city, have it follow a persons mini as
it auto explores the city same size and size as daily and circles cards", then
"make the daily a half size card and mini size another half next to it so its
a large circles card and the two half width cards under", "make the mini view
the full card background", "remove eyebrow text", "and the mini city text and
gradient, btn text visit mini city", "zoom out the view a bit".

**Under the circles card (full width) sit two half cards** in
`#discover-pair` (`paintPair`): today's daily on the left, the Mini City card
(`cityCardEl`) on the right, one height (the grid stretches them), each pill at
its card's floor. No daily today, the city card takes the row (`.is-single`).
The daily at half width steps its question down to 1.4rem and its hint to
three lines. **The city card is the city**: the live game in a frame
(`games/triacity/index.html?watch`) fills it edge to edge, your own Mini
walking about by itself, and the only words are the pill, Visit Mini City. The
whole card is the link (the stretched `.daily-open`, empty, labelled Mini
City). **The pair lives outside `#discover-body`** on purpose: the body is
rebuilt with `innerHTML`, and a frame taken out of the page and put back loads
again, so the city card is made once a page and never moved; only the daily
inside the pair is redrawn. The frame is made 350ms after the card first comes
on screen, gets the same `cityInit` as a visit (hoisted out of `renderGame` for
it, it takes `post` now), and is told `{tria: watch, on}` by an
IntersectionObserver, so off screen it stops (no step, no draw, no building).
Each new Discover drops the last card's observer and listener
(`cityCardDrop`). The game's side is in mini-city.md (WATCH).
**THE STILL (2026-12-12, Zoe: "audit mini city and the discover card for mini
city's load times ... even the mechanics of the card can change")**: Discover is
drawn afresh on every visit, so the card's frame boots the city again each time
and the card was bare paper for a second or so on a phone. Now the game keeps a
picture of the card and its Mini's spot (`keepWatch`, `triacity.watch.<id>`,
17KB) and `cityCardEl` lays it in the window at once (`lay`, on first sight),
under the frame, at its own size at `50% 42%` (42% is `camTarget`'s WATCH share:
change one, change the other). Only a still under two hours old, and only one at
least the card's size (a still from the half card never stretches over a full
width one). The next watch starts at that spot on that way, so the live city
fades up over a picture of itself.

## Discover's search is the header; chips under it (2026-11-06)

**Discover's bar is the filter, the search field and Chats** (the filter
swapped in for the sidebar's mark the same evening, Zoe: "I dont think we need
the menu on the discover page"; the sidebar and its edge swipe are My Circle's
alone, and the search's back chevron went with the mark) (Zoe: "I
want the search to still always be available in the header"), and it comes
and goes with the header like every tab's. **The field is the web's input in
every shell, a flat neutral fill with no edge, never glass** (Zoe: "the buttons
still glass, not search, like insta, but cleaner"). That works because **the
bar's band is CSS in the app too** (see "The header is the CSS band" in tab-bar-and-header.md): nothing
native sits behind the bar any more, so nothing native has to sit over a web
field in it. The native `TriaSearchField` it replaced the same day is deleted;
its lessons are in docs/native-chrome.md. A drag on the page puts the keys down.
**Under the header, the chips** (`.discover-chips`, Zoe: "filters
below the search/header with trending tags"): up to ten trending tags (the
filter led them until it moved up into the bar), gone when none trend and
while a type is picked (Zoe: "If a filter is open or chosen tags dont need to
be there"; picking a type lets go of a tag) (`trendingTags`: a tag
on two or more findable posts, the last 30 days counting double, never a
daily's), each THE BUTTON at its quiet weight, chosen ones washed. A tag runs
as a search for its word, a second tap takes it off. The filter no longer
slides in at the field's end, so the field's box never moves and nothing is
animated across the bridge. Tried and gone the same day: the field at the top
of the page (it scrolled away), and a web field with the native material cut
around it.

## Discover is a town square (2026-11-05)

**Discover has posts again** (Zoe: "include peoples posts if they are public
... like a town square"), undoing 2.0's "shows no posts". It is search, today's
daily, then **the square** (`Store.square`, `paintSquare`): the last TWO WEEKS'
public posts (two weeks since 2026-11-11, Zoe: "2 weeks not 1"), meaning Anyone posts and posts in PUBLIC circles (never
invite-only), friends' included, yours not, no reposts, nothing `offFeed`,
today's daily answers left to the daily's card, at most TWO a person
(`SQUARE_EACH`), newest first and never ranked, as My Circle's own cards in the
reading column (not the old masonry wall). **It ends** on Share Tria, no
closing line (Zoe: "town square" is ours; users only ever see Discover). **People are set between the posts on
a fixed rhythm, never at random** (Zoe asked for random; Claude pushed back:
random reshuffles under the thumb and reads as a slot): TWO CAROUSELS of
people (Zoe: "just have two carousel groups for each"; it was four, two of
circles and two of people, until 2026-11-08), the people split in half
(`halves`, one rail under four), after the 3rd post and every 4th after
(`RAIL_FIRST`, `RAIL_GAP`), the rest at the foot.
**No card under a circle's post** (Zoe: "the post itself is enough with the
reposts style citation"; tried and removed the same day). A rail has a little
less air over it than under (0.55rem, 1rem): the post above already ends on
its action row's space.
**The little algorithm** (Zoe: "a little one is fine if it gets people
connected") is only in the rails: people by friends in common. A rail is a
`.feed-extra` that `syncCards` diffs like a card (`nodeFor`), so a repaint
never re-rises the column. A search's circles stay a stack. No hairline over
the first post; the daily has My Circle's 2rem under it, like the Moments rail.
**Anyone may like, comment and vote on anything public** (Zoe: "I should be
able to like and comment on anything posted publicly on town square"):
`Store.canReact` is THE rule (app.js's `canSocial` and all five store writes
read it): yours, a friend's, Anyone, a circle you're in, or a PUBLIC circle's
post. Public circles' posts were members-only until then, and the store's
writes never knew circles at all, so a member's heart on a stranger's circle
post silently did nothing. RLS only signs the row as you; this is the product
rule. **A private account's post is never reposted or quoted by anyone else**
(Zoe: "no reposts for private users to keep things secure and safe feeling"),
public or not (`repostable`); its author still can. Client rule only: the
repost insert policy does not know it.

## Discover's search has a filter (2026-10-25)

**While search is open, a filter slides in on the field's right** (Zoe): the
sliders disc in a slot that widens on the signature ease while the disc springs
in (`.discover-filter-slot`, `syncOpen` in `renderDiscover`). Its sheet is All,
**People**, then the post types without Music (`discoverType`). People is
everyone who matches; a type is its posts only; with nothing typed, either is
everything of its kind. A pick keeps the search open, washes the reader's band
into the disc, and the placeholder says "Search frames". The chevron or Escape
clears the words and the filter together.
