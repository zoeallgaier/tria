# Data, posts and pages

Backend is **Supabase** (Auth + Postgres + Storage). `js/store.js` is an
in-memory cache of the whole world: sync reads, async writes.


**One owner-side step is outstanding, and shipping raised the stakes on it.**
The backend is code in this repo but *state* in Zoe's dashboard, and the client
is deliberately tolerant of a database that hasn't caught up — which means a
missing step has no error, no log and no symptom except a feature quietly not
being there. That was survivable while the only users were us. It is not
survivable in a build strangers are installing, because "it doesn't work" is now
a review, so treat it as a release blocker rather than a chore:

- **The APNs `.p8` key** (`supabase/PUSH-SETUP.md`) — until the key exists and
  `APNS_KEY_ID` / `APNS_TEAM_ID` / `APNS_PRIVATE_KEY` are set as function
  secrets, **push in the App Store build is silent**. Everything on the device
  side is built and verified: the toggle turns on, the token registers, the row
  lands in `push_subscriptions` with its `apns:` endpoint. The fan-out simply has
  nothing to sign with. Nobody is notified and nothing complains.
- **Sign in with Apple / Google** (`supabase/OAUTH-SETUP.md`, added 2026-09-22)
  — the two buttons are on the gate in every shell, `oauth-signin.sql` **has
  been run** (see the sweep below), and **the dashboard half has not**: the
  providers, the Apple registrations, the redirect allow list. This one is the
  exception to the paragraph above, in that it does not fail quietly — every
  remaining misconfiguration says "That way in isn't switched on yet." Nothing
  half-lands either, because a refusal at the trigger rolls the `auth.users` row
  back with it. The setup doc's last table maps each message to the step it came
  from.

**`supabase/reposts.sql` HAS been run** (confirmed 2026-08-27), and it was on
this list as a release blocker after it had already landed — the same drift
`friend-declines.sql` had, so read the paragraph below about verifying before
repeating. Probed read-only: `posts.repost_of` selects `200`, and both
`can_view_original` and `repost_insert_ok` answer `200 true` over RPC. Those two
functions sit at the END of that file and the `type` check widens near the top,
so the functions existing is proof the whole script ran. The repost glyph is
live, not a button that toasts `42703`.

**`supabase/activity-reminders.sql`'s table has been run too** — `activity_reminders`
selects `200 []`, where a table that was never created answers `404 PGRST205`.
The `pg_cron` job in the same file is the one half of it REST cannot see (cron
lives outside PostgREST's schema), so treat the schedule as unverified rather
than asserting it either way — same standing as the `.p8` key.

**`supabase/oauth-signin.sql` HAS been run** (confirmed 2026-09-22, the day it
was written). `claim_profile` with its real signature answers `28000 "You need
to be signed in."` — a sentence that exists only in that file — while a bogus
function name alongside it still answers `PGRST202`, so that is the function
existing rather than the probe being wrong. `claim_profile` is the LAST
statement in the script, so `handle_new_user`'s rewrite above it ran too; that
is the same end-of-file argument `reposts.sql` is verified by. Note which half
this does NOT cover: the providers themselves live in the dashboard, which REST
cannot see at all, so treat those as unverified rather than asserting them.

**Sweep result, 2026-08-27: every `.sql` file in `supabase/` probes as run.**
`friend_declines` (column `decliner`), `blocks`, `poll_votes`, `post_audience`,
`headcount`, `push_subscriptions`, `users.accent`, `posts.audience` /
`posts.poster` / `posts.tint`, and `claim_push_endpoint` (which answers `401
42501` — permission denied for anon, i.e. it EXISTS; a missing function answers
`404 PGRST202`, which is what the bogus control returned). Controls were run
alongside every probe. So there is no pending migration left: the `.p8` key
above is the whole outstanding list, and it is the one thing REST cannot reach.

**Re-probed 2026-09-03: two migrations written since that sweep, and both have
been run.** `users.pronouns` and `users.listening_to` each answer `200 []`
against a bogus-column control returning `400 42703`, so `add-pronouns.sql` and
`add-listening-to.sql` are both live.

**`supabase/add-pins.sql` IS PENDING** (probed 2026-09-03: `users.pinned` answers
`400 42703`, the missing-column code, against the same controls). It is the one
migration in the tree that has not been run, and pinned profile cards are inert
without it in the exact way this section warns about: nothing errors on READ (a
missing column is simply absent, so nobody has any pins), and the first thing
that goes wrong is a save, which says "Pinned cards aren't set up on this server
yet" rather than a generic failure. Run it and the feature is live with no
deploy. **So the outstanding list is two: the `.p8` key and this.**

**`supabase/add-chats.sql` (1.7) HAS been run** (probed 2026-09-14: `chats`,
`chat_members`, `messages` and `message_hearts` each answer `200`, where they
answered `404` that morning). Zoe redeployed the push function for its
`messages` branch the same day.

**`supabase/add-activity-chats.sql` (1.7 stage 2) HAS been run** (probed
2026-09-14: `calendar_tokens` answers `200`, where it answered `404` earlier the
same day). **The push function had NOT been redeployed with it** at that probe: a
GET with `?calendar=` came back `200 {"ok":false}` (the old handler parsing a
body that isn't there) rather than the feed's `404 Not found` for an unknown
token. That is the check to repeat after a deploy. **Zoe redeployed later that
day and it passes**: an unknown token now answers `404 text/plain Not found`.

**The calendar link is `webcal://`.** `webcals://` was tried (2026-09-14) to
dodge an "insecure" warning and opens nothing on iOS: Calendar registers only
`webcal`, and `UIApplication.open` fails with LSApplicationWorkspace error 115.
`webcal://` opens Calendar's Add Subscription sheet with the link filled in.
Supabase answers plain http with a `301` to https, so if iOS ever warns that the
subscription is insecure, that redirect is where to look. `openExternal` in
TriaSettingsPlugin.swift takes webcal(s) for this one caller. The link carries the project URL (already public in
config.js) and the token, a random uuid that is the whole key to one person's
feed, which is why the profile's sheet offers Reset link.

The client stays tolerant of a database without `listening_to` anyway, and it's
worth knowing what that looks like so it isn't mistaken for a bug on a fresh
install: PostgREST omits a column that doesn't exist, so `mapUser` finds no song,
the listening rail shows only its empty own-slot, and `setListeningTo` reports
"Listening to isn't set up on this server yet" rather than a generic failure.

It has no client-side fix and Claude cannot do it; if a report looks like
"notifications are broken", check this before reading code. (The other recurring
not-a-bug is the one-shot iOS permission prompt — see the push notes in [ios-shell.md](ios-shell.md).)

**`supabase/friend-declines.sql` HAS been run** (confirmed 2026-08-13), so
follows are announced on Updates and *Ignore* writes a durable row. It sat in
the list above long after it was done, and got re-raised as a blocker while
prepping the 1.1 submission — this file records intent, the dashboard holds the
truth, so **verify before repeating that something is pending.** Claude has no
DB admin, but migration state is checkable read-only through PostgREST with the
publishable key in `js/config.js`, because the select list is validated against
the schema *before* RLS: a missing table is `404 PGRST205`, a missing column is
`400 42703`, and a table that exists but filters an anonymous caller is `200 []`.
An empty array is proof the thing EXISTS. Run a bogus table and column alongside
as controls. The `.p8` key is the one thing this cannot reach — Edge Function
secrets aren't readable over REST, so say it's unverified rather than asserting
it either way.

**A second read-only probe arrived with provider sign-in, and it reaches
dashboard state rather than schema state.** `GET /auth/v1/settings` is public
and returns the project's own `external.*` map, so whether Sign in with Apple
and Google are actually switched on is a FACT, not an inference from a failed
tap — see `supabase/OAUTH-SETUP.md`. It stops short of whether they were
configured *correctly*: a `true` there says the toggle is on, not that the
client id, the secret, Apple's two Client IDs or the redirect allow list are
right.

- Login is by **email**, or by **Apple or Google** (below); username is the
  public handle. Email confirmation is off.

### The third state: a session with no profile

Tria's identity is an `@handle`, `users.username` is `unique not null`, and the
only thing that ever filled it was the signup form. Apple and Google hand back
an email, sometimes a name, and never a handle. There is nothing to put in that
column and no way to invent one that isn't either ugly or somebody else's, so
the person has to pick, and picking takes a screen.

So the profile row is NOT created for a provider sign-in. `handle_new_user`
returns early when the signup metadata carries no username, and `claim_profile`
(`supabase/oauth-signin.sql`) is the insert the handle screen makes afterwards.
In between there is an `auth.users` row and no `public.users` row: signed in to
Supabase, nobody in Tria. `Store.pendingProfile()` is that state, `renderClaimHandle`
is its screen, and the route gate treats it as gated in every shell including
the web, because the public site is for a VISITOR and somebody three fields into
joining is not one.

**A provisional handle minted by the trigger was tried first and is the wrong
shape.** A provisional row is a real row to every reader: it has to be excluded
from Discover, from search, from the friends list and from `username_available`,
and each of those is a place where forgetting the flag shows a half-made
stranger to everybody. It is also itself taken, so somebody who picks their own
name back out of the pool is refused it.

**The one trap in reading that state is the network.** "My row isn't in the
cache" and "this session has no profile" look identical, and `readWorld` keeps
the last good copy on a failed read — so on a dropped connection the naive check
meets a reader of two years with *pick a username*. `usersFresh` is the fact the
error swallows: `hydrate` only concludes a profile is missing when that load
actually got an answer out of the `users` table.

**The agreement checkbox moved with it.** App Store 1.2 and 5.1.1(i) want joining
to be an explicit agreement to the guidelines and the privacy policy, and a
provider tap is joining — so the checkbox is on the handle screen, which is the
screen a first sign-in sees and a returning one never does. `#/about` stays
reachable from behind the gate for the same reason the links there dropped
`target="_blank"`: a dead tap on the first screen is its own rejection.

**Linking.** Supabase attaches a provider identity to an existing user when the
provider's email matches a confirmed one, so a password account and a Google tap
on the same address are one account. Apple's Hide My Email is a different
address and therefore a different person, and there is no way around that.
- The Supabase service key was rotated/deleted, so **only Zoe has DB admin** —
  Claude can't run SQL or clear accounts. Migrations in `supabase/*.sql` are run
  by her in the dashboard; `schema.sql` folds them all in for fresh installs.
  **Careful with `create or replace function` in a new migration** — a rewritten
  `can_view_post` once silently dropped the block gate a previous migration had
  folded into it (see `restore-block-gate.sql`). When you touch that function,
  restate *every* clause it's accumulated, and re-read the current definition
  first rather than layering on an older copy.
- **Every cache write goes through `write()`, and that is what stops your own
  post vanishing.** `loadWorld` replaces every table wholesale from reads issued
  before it resolved, so a write that lands while a pull is in the air was
  overwritten by rows that predate it: the comment saved, the foreground refresh
  already in flight landed, and the comment was gone from the cache while sitting
  in the database. It was silent twice over — nothing errors, and `refresh()`
  compares against the world as it was before *both*, so it reported "nothing
  changed" and didn't even repaint; the row stayed on screen until something else
  rebuilt that card and then quietly wasn't there. It needed a load in flight,
  which is why it was intermittent, and loads are invisible: the app re-pulls
  every time it foregrounds, which is exactly what picking a photo or answering a
  push does. So `write(key, fn)` journals what it did for as long as any load is
  in flight and `loadWorld` **replays** those writes over the world it fetched —
  what you did while we were waiting is newer than anything we read. Replay is
  only safe because every write is idempotent: removals are filters, additions go
  through `upsert` (same identity replaces, never appends a second), because the
  read may or may not have caught the new row and both have to end the same way.
  A row mutated **in place** is therefore also out — it's a change with nothing to
  replay. `worldGen` is the other half: signing out throws the world away, and a
  load still in the air must be dropped rather than repopulate the app of someone
  who just left.
- **A disclosure is not content, and the card SIGNATURE has to agree.** `makeCard`
  stamps `dataset.sig` and `syncCards` replaces any card whose fresh signature
  differs — that is the whole mechanism keeping a quiet refresh from rebuilding
  the feed. But the three panels write their open state into the markup they
  return (an `open` class, plus `aria-expanded` on the toggle), and the signature
  was a hash of the raw `innerHTML`. Opening a panel toggles that class on the
  LIVE node and never restamps `sig`, so from the tap onward the node's recorded
  signature said "closed" while the node said "open", and **the next refresh
  replaced a card nobody had changed.**

  The cost is not a repaint: `makeCard` re-runs `richText()` over every comment
  in the thread, rebuilds all three panels and re-runs six wiring functions,
  synchronously, for every card with a panel open. The tween dies mid-flight and
  the fresh node arrives already open with no animation, which reads as a snap —
  and since the app re-pulls on **every foreground**, the trigger is "read some
  comments, switch apps, come back". It was reported as the app freezing when
  you open or close comments.

  `cardSig()` normalises the state out rather than restamping on toggle, so the
  hash answers the question `syncCards` is actually asking and no future
  view-state class has to remember to restamp. It is deliberately narrow — the
  three panel classes **by name** and the `aria-expanded` beside them, never a
  blanket strip of the word "open", which would collide with any comment
  containing it. `.readmore` is deliberately left in the signature: its rebuild
  is documented and accepted, it holds no form and no focus, and its toggle's
  label changes too, so it is not the same bug.

  **The tween was the first suspect and it measured clean.** `grid-template-rows:
  0fr → 1fr` looks like the expensive thing — a layout animation over a document
  where every card carries all three panels fully built — and it is not: 200
  cards x 8 comments under a blurred fixed bar holds ~9ms frames, and `contain:
  layout` on `.card` makes it marginally **worse**. Don't add containment here,
  and don't reach for the tween the next time this interaction is slow.

- **A POST HAS ITS OWN PAGE, `#/p/<id>`, and it replaced four separate answers
  to the same question.** Before 1.3 a single post was a POSITION IN A COLUMN: a
  copied link opened the author's profile with `?p=<id>` and the router scrolled
  to the card, an Updates row did the same *and* force-opened whichever panel
  matched the notification, a frame-wall tile did it a third time, and "the whole
  note" was a max-height tween inside the feed. Four mechanisms, one of which had
  to teleport the window a thousand pixels down somebody's archive to land you on
  one card.

  `renderPost` draws `makeCard(post, { full: true })` and nothing else. **It is
  the same function the feed calls** — every type, both repost forms, the poll,
  the photo branch, `canSocial` and `canJoin` all keep meaning exactly what they
  meant, and that is the design rather than an economy: a post has to read the
  same in both places, so the page is only where it is allowed to be COMPLETE.
  `full` does three things and no more — no clamp on the note, the comment thread
  drawn open, and who-liked / who's-going drawn in place of the disclosures a
  feed card wears.

  **A FEED CARD CARRIES NO PANEL AT ALL, and all three glyphs are links.** The
  comment glyph, the author's heart and the headcount all open the post's page,
  the last two on their own list. The
  writing box survived one round of this holding just the form, on the argument
  that starting a sentence shouldn't cost a navigation. What it actually bought
  was a box you could type into while the conversation it belonged to was
  somewhere else, and a submit that walked you there anyway — so the navigation
  happened regardless, after the typing instead of before it. One door beats a
  box plus a door to the same place. Retired with it: `openComments` (the last of
  the four open-sets), the toggle handler, and `justCommentedId`.

  **THE CARD SITS IN A `.feed`, and that is the fix rather than a shortcut.** A
  post has to measure exactly as it does at home, and the feed's width is not one
  number: it is `max-width: var(--feed-width)` on desktop AND `margin-inline:
  -1.15rem` on phones, which is how a card bleeds to the screen edge past
  `.view`'s own padding. Written out by hand the page had neither — the card took
  the view's 1.15rem inset, so its text column measured **316px against the
  feed's 353** (squished by exactly twice that padding), and on a wide screen it
  took no cap at all, **836px against the feed's 660**. Same class, same
  measurements, nothing left to drift. Verified at 390 / 900 / 1280: identical
  text bounds on both surfaces.

  **THE THREE SECTIONS ARE MUTUALLY EXCLUSIVE AGAIN, and the action row is the
  switcher.** Comments is the resting state and the floor; the author's heart
  swaps in who liked, the headcount swaps in who's going, and tapping the live
  one comes back to comments rather than leaving bare space under the card. On a
  CARD these three excluded each other because a card must never grow two threads
  at once, which is an argument about space; on the PAGE they exclude each other
  because they are three answers to different questions about one post, and
  drawing all three at once makes the reader do the sorting.

  Three things about it: `postPane` is **module state, not per-render**, because
  posting or deleting a comment rebuilds the card in place and the pane has to
  survive that (`renderPost` resets it, so every arrival opens on the
  conversation). Switching panes is a **class toggle and never a re-render** —
  `setPostPane` writes `aria-expanded` on all three buttons itself for exactly
  that reason. And it is `display: none`, **not a height tween**: this is a swap
  between two things of unrelated length, not a disclosure opening out of
  nothing. The lit glyph is the section showing, which is what
  `[aria-expanded="true"]` already meant on all three.

  **THE COMPOSER IS THE BOTTOM CHROME, and on phones it replaces the nav.**
  `mountPostBar` fills `#postbar` — a fixed glass pill carrying your avatar, the
  field, and a send disc — and `body.postbar-live` takes the four destinations
  and the + off the screen for the length of the route. The way out is the
  toolbar's back chevron, which is where a pushed page's exit already was.

  It led the thread until then: top of the list, above the replies, on the
  argument that this is a page you navigated to in order to say something and the
  box should be in the same place whether a post has two comments or two hundred.
  Both halves of that survive and the bar keeps them better — a box at the top of
  a scrolling list is in "the same place" right up until you read three replies,
  at which point the thing you came for is off the top of the screen and the
  bottom of it is offering you four tabs to somewhere else. Retired with the
  move: the in-thread `<form>`, and the rule that the empty state
  ("No comments yet.") had to sit UNDER the composer rather than over it. That
  rule was about not saying the same thing twice before the reader could answer;
  on separate layers the two are never stacked and there is nothing to order.

  Five things about it are load-bearing:

  - **IT LIVES OUTSIDE THE PAGE**, as a sibling of the nav in `index.html`. A
    `position: fixed` page child is the thing this app spent two versions
    removing (see the Updates dock in [design.md](design.md)), because any ancestor that grows a transform
    or containment becomes its containing block and the bar quietly starts
    scrolling. `renderPage` calls `resetPostBar()` beside `resetToolbar()`, so no
    page inherits the last one's.
  - **IT IS THE ONLY COMPOSER.** No second box in the thread — the same one-door
    settlement the feed card's comment glyph got when it became a link.
  - **THE SEND DISC IS THE FAB'S JOB ON THIS ROUTE**, so it wears THE BUTTON
    (`.publish-fill`, design.md): 44px and the disc IS the target. That is why a comment's send earns the brand band when
    the old in-thread `Post` (bare type) never did. `--idle` until there are
    words, the profile editor's own trick.
  - **THE KEYBOARD ARRIVES BY TWO ROUTES AND ONLY ONE NEEDS ANYTHING FROM US**
    (`trackKeyboard`). **The App Store build RESIZES the webview** — WKWebView
    shrinks to the unobscured rect, `window.innerHeight` comes down with the
    keyboard, and a bottom-fixed bar is already above the keys with nothing to
    lift. A browser tab and a home-screen PWA do **not**: the layout viewport is
    unchanged, the bar stays put, the keyboard covers it, and there the lift is
    the whole fix. `visualViewport` alone cannot tell those apart, so measure
    both halves — `shrunk` (what the native layer already did) and `covered`
    (what is left) — call the keyboard up on their SUM, and lift by `covered`
    alone. Neither shell double-compensates.

    The first version read only the visual viewport, on the theory that
    `innerHeight - vv.height` is self-cancelling. It is, for the TRANSFORM, and
    it is useless for the QUESTION: the App Store build kept its 34pt safe-area
    reserve while the keyboard was up — a hole between the field and the keys —
    because the only thing saying "a keyboard is up" was a lift that correctly
    never happened. `body.postbar-kb` is what drops that padding and it is
    driven by the sum for exactly this reason.

    Two more: the listeners are attached on FOCUS and dropped on BLUR, which is
    what keeps this from being the per-frame scroll handler this file refuses
    elsewhere; and `KB_FLOOR` (90px) throws away anything too small to be a
    keyboard, because Safari's URL bar moves the visual viewport by tens of
    pixels with no keyboard anywhere.
  - **AND THE DOCUMENT MUST NOT MOVE.** WKWebView scrolls the page to bring a
    focused field into view, and it does that even for a field inside a
    `position: fixed` bar — an element that is in view by definition and cannot
    be scrolled to. It scrolls against the LAYOUT viewport, where `main` is
    `min-height: 100dvh` plus the bar's reserve and `dvh` does **not** shrink for
    a keyboard, so there is a viewport of overhang below the content and WebKit
    runs the scroll all the way to the end of it: tap the comment box and the
    post you were reading leaves the screen, replaced by empty reserve. Reported
    as *"the keyboard pushes ALL the page content up"*.

    **PREVENTED, NOT UNDONE, and the difference is visible.** Undoing it was the
    first attempt — `park()`, restoring the scroll over the following frames —
    and it is the wrong shape: the reveal lands on the compositor and paints
    before any JS runs, so the page jumped and snapped back, and a reader
    looking at one particular comment watched it leave and return. A correction
    you can see is a second event, and this interaction is meant to have none.
    So the tap never reaches the native focus: `mousedown` + `preventDefault`
    suppresses it *and the reveal with it*, then `focus({ preventScroll: true })`
    asks for the same thing minus the scrolling, synchronously inside the
    gesture so iOS still raises the keyboard. Guarded on the field not already
    holding focus — a native tap places the caret where you tapped and `focus()`
    puts it at the end, so this only intercepts the tap that has nothing to
    place (the first one, into an empty box). `park()` stays as the NET, for a
    focus we did not open (a hardware Tab, a shell that ignores `preventScroll`);
    it writes only when the scroll actually moved, so normally it costs a
    comparison per frame for a third of a second and changes nothing.
  - **THE SEND DISC MUST NOT TAKE FOCUS.** `mousedown` + `preventDefault`, the
    same trick the mentions picker uses. Without it a tap blurs the textarea
    first, the keyboard starts dismissing, the bar drops the ~300px it was lifted
    by, and the `click` resolves against wherever the disc has landed — not under
    the finger. The comment is silently not posted. `mousedown` and not
    `touchstart`: preventing that one cancels the click along with the focus.

  **THE HEADCOUNT ONLY SHOWS (2026-09-16).** It used to stay a one-tap RSVP in
  the feed, on the argument that `canJoin` is the one act on a card that lands in
  the real world and a navigation would tax it. 1.7 broke that: an answer has
  three values, and a guest who had said Maybe or Can't go tapped the glyph to
  see who was coming and was filed as Going. So it took the author's heart's
  shape, a link in a feed (`#/p/<id>?pane=going`) and a switch on the page, and
  Going / Maybe / Can't go at the top of that list are the only way to answer
  from a card (the plan's chat has the other, `openRsvpSheet`). A friend's heart
  is still an optimistic one-tap like in the feed, because a like has two
  values and a stray one costs nothing.

  **THE HEART REACHED DISCOVER'S TILES IN 1.5, and it cost the tile its anchor.**
  A `.ptile` used to be one big `<a>` wrapping face and foot together. A heart is
  a `<button>`, a button inside an anchor is invalid HTML, and WebKit settles the
  overlap by handing the link both the tap and the long-press preview — so the
  heart would have been a link to the post wearing a heart's clothes. The face
  carries the destination now (`.ptile-go`), the identity row is its own link to
  the PERSON (`.ptile-idlink`), and the foot is free to hold a control. That
  incidentally fixed a thing already quietly wrong: tapping a person's name on
  their post used to open the post.

  The tile's heart is `tileLikeHtml`, not `likeButtonHtml`, and it differs on the
  author's side only. On a card the author's heart is a link to the likers list;
  in a tile the face beside it is already a link to the post, and a second
  destination inside one tile is the ambiguity the unwrap existed to end — so an
  owner gets the count as plain type (`.card-like--still`) and the list stays one
  tap further on. An owner with no likes gets nothing and the foot falls back to
  its arrow, which is also what a post you may not like draws: a nought on your
  own tile is a scoreboard telling you you lost. The friend's heart itself is
  `likeToggleHtml`, shared verbatim with the card so `wireLikes` drives either
  without knowing which it found.

  **Not on the "On repeat" rail, and not by oversight.** Its squares are pointers
  at somebody's `listening_to`, not posts, and `public.likes` is keyed to a post
  id — there is no row to write. Making one likeable means a new likeable kind
  plus an answer to what a like means on something that is gone tomorrow. The
  rail is ambient by design (see the CSS block above `.nowplaying`) and already
  has its own reciprocity: you set your song to theirs.

  **THE PANELS ARE PAGE SECTIONS, so the collapse machinery is gone from the CSS
  too.** `.comments-panel` / `.likers-panel` / `.going-panel` were a grid-rows
  0fr→1fr tween under an opacity lift, with a 0.7rem left gutter for the reply
  rule, a right pad of `--inset`, and a compensating left pad on
  `.comments-content` to drag the text back onto the post's type axis — three
  paddings cancelling to one alignment. Right while the thing was nested under a
  card, pure overhead once it IS the page. They take `padding-inline: var(--inset)`
  and stop. Note the phone override at the bottom of app.css was the same
  arithmetic and had to be flattened with them: it is `.comments-panel` at (0,1,0)
  in a later media query, so it would have beaten any `--full` modifier at equal
  specificity.

  **Each name list needs a LABEL, and its absence was a real bug for a day.**
  Under a disclosure the button was the label — you tapped a heart carrying a
  count, so the names that unfolded could only be who liked it. On a page nothing
  has been tapped, and the list arrives as a bare name between the action row and
  the composer, where a reader cannot tell a liker from an attendee. `.panel-label`
  ("Liked by", "Going"), sentence case at `--kicker`, the app's one label voice.
  **Every functional check passed while this was broken** — it was caught by
  screenshotting the page and looking at it.

  **The bar says "Sam's post" / "Sam's activity"**, not a bare name. A name alone
  answers "whose page is this", which is the wrong question on a route that is one
  post, and the one a reader arriving from a notification is least likely to be
  asking. Only activity earns its own word: the other four types are all things
  you wrote, and "Sam's frame" or "Sam's find" names Tria's filing system at
  someone who may only have met it on a filter dial. The name is the one on the
  card's own BYLINE, so `postPageTitle` takes makeCard's branch (`isQuote`:
  `repostOf && note` is a quote, `repostOf && !note` is a pass-along) and the bar
  can't disagree with the byline under it. A quote gives the WORD as well as the
  name, because it is a post ABOUT somebody's plan rather than a plan — quoting
  an activity still reads "Sam's post", where "Sam's activity" would promise a
  page with a date and a place on it.

  Five more that are easy to undo by accident:

  - **`Read more` is an `<a>`, not a button.** No `.open` state, no inline
    max-height, no 0.42s tween, no `transitionend`. It was the one control in
    Tria that could make a single card taller than the screen it sits in, and the
    reader who wants the whole note wants the comments under it too.
  - **The action row is no longer all `<button>`s**, so `.card-actions button`
    alone no longer describes it. `.card-social > a` (the author's heart in a
    feed) and `.card-social > span` (a static count) carry the same geometry,
    named by class in the same rules — a second set of measurements would drift
    the first time one of them moved.
  - **THE COMMENT GLYPH LIGHTS ONLY WHERE THE ROW IS A SWITCHER**, and it has
    three drawings, not two. The lit glyph says which of the three sections is
    showing, which means nothing when there is only one — who-liked is drawn for
    the AUTHOR alone and who's-going needs an activity you can JOIN, so on
    somebody else's note the thread is the only pane the card has and the glyph
    was arriving permanently accent-lit: a switch with one position, inviting a
    tap that could only ever be a no-op. So: a **link** in a feed, a **button**
    that lights on a page whose row switches, and a **span** (`role="img"`, no
    tab stop, `--muted`) where it doesn't. `setPostPane` writes `aria-expanded`
    only on a node that ALREADY has one — without that guard, opening
    `#/p/<id>?pane=likers` on somebody else's post falls back to comments through
    there and stamps the attribute onto the span, which is exactly what
    `.card-comment`'s accent rule matches.
  - **A COMMENT CAN CARRY ONE PICTURE** (`comments.image`, added by
    `supabase/add-comment-images.sql`, run 2026-09-13). A photo is re-encoded
    on the device to a JPEG of at most 1600px; a GIF goes up as its original
    bytes, capped at 15 MB, so it still moves. Both upload to `media` as
    `{uid}/comment-<ts>-WxH.ext` BEFORE the row is written, and a refused
    insert removes the file again. `body` stays not-null (an image-only comment
    writes `''`), and `comments_not_empty` refuses a row with neither. The
    thread sizes the picture off the `-WxH` stamp and opens it in the lightbox.
    The push function needed no change: an empty body already falls back to
    "Commented on your post".
  - **`wireComments` wires the THREAD, not a composer.** It guards on the panel
    and binds the delete rows and the pane switch; the box is the bar
    (`wirePostBar`). It binds `button.card-comment`, not `.card-comment`, so it
    doesn't hang a handler on the span that can never be tapped.
  - **The post page delegates its tag chips from the section**, not per chip:
    posting a comment runs `rebuildPostCard`, which swaps in a fresh `makeCard`,
    and `makeCard` cannot wire a chip's destination because that is the caller's
    decision. Bound directly, the chips die on the first comment.
  - **`rebuildPostCard` re-reads the row from the DOM, and takes no post.** It
    was a closure (`apply`) over the post `wireComments` was handed — which on a
    repost is the ORIGINAL, not the row. So posting a comment from a quote's page
    rebuilt the card as the original's own card, dropping the quoter's byline and
    note, and from a bare repost's page it dropped the "X reposted" line. Reading
    `data-id` off the live card gets the row back in both cases, which is what
    `passedCard`/`quoteCard` have to be handed to draw the same thing twice.
  - **`mountToolbar`'s title is assigned with `textContent`.** Don't `esc()` it —
    an apostrophe in a name prints the entity. `toolbarBackEl` escapes its own
    label, which is the opposite convention two lines away.

  **THE BAR'S GEOMETRY IS DERIVED, and three of the derivations are worth not
  re-deriving by hand.** All four numbers live as custom properties on
  `.postbar-form`:

  - **The corner is FIXED, not `--radius-pill`.** 999px on a box that grows is a
    stadium: one line in, it is the nav pill it stands in for; four lines in, it
    is a lozenge with 68px semicircles on its ends and the avatar and disc
    floating inside the curve. The object changes character while you type. So
    the radius is stated as *the disc's own radius plus the padding around it* —
    the concentric-corners rule — which lands on exactly half the resting height,
    because the 44px disc is what sets that height. Two derivations, one number.
  - **The field is exactly as tall as the disc at one line**
    (`--postbar-field-pad`). The row is `align-items: flex-end` so the tallest
    child sets the height and the rest drop to the bottom of it — with a shorter
    field, the disc pushed it down and left the avatar (aligned to the top, where
    the first line normally is) 6px above the line it was introducing. Sized this
    way there is no taller child at rest, so the field starts at the form's
    content top in *both* states and one nudge works for both.
  - **The avatar and the words are centred on DIFFERENT data, and one formula
    cannot do both.** A line box and the ink inside it do not share a midpoint:
    Oxygen reports a full-em ascent, so in a 22.4px line the baseline sits at
    19.2 — 19.2px above it, 3.2 below. A solid disc centred on the box's midpoint
    lands 2.2px above the centre of the type beside it, which reads as the avatar
    sitting high while every number says centred. `--postbar-face-y` is that
    offset, measured against the real face at the real size. It is OPTICAL and
    does not follow from the geometry, so it is the one number to move if the
    face ever reads high or low again.
  - **The vertical padding is the WRAPPER'S, never the textarea's.** A scroll
    container clips at its padding box, so a textarea carrying `padding-block`
    under a `max-height` paints its overflowing next line *into* the bottom
    padding — four clean lines and then the top half of a fifth, sitting there
    permanently at scroll top. On a non-scrolling wrapper the same measurement
    clips exactly where the text ends. (The scrollbar is off for the same reason
    it was noise: 3px of chrome between the last word and the send disc.)

  Retired with it: `openLikers`, `openGoing`, `openReadMore`, `collapsePanel` and
  its three wrappers, `wireCardCollapse`, `wireReadMore`, `onDoubleTap`,
  `scrollCardIntoView`, `scrollCardToTop`, and `wireNotif`. `spotlightPost` and
  `parkCard` outlived that list by one release, on the argument that the edit
  flow was still a position in a column — and in 1.4 the editor moved onto the
  post's page too, so both are **gone** (see the next note).

- **EDITING A POST HAPPENS ON THE POST'S PAGE**, `#/p/<id>?edit=1`
  (`renderPostEdit`), reached from the ••• wherever the card is drawn. The route
  is the point: an editor that is a real history entry is cancelled by the back
  gesture like any other page, a reload lands back in it rather than nowhere, and
  the post is edited where it lives.

  It used to be an **inline form on your profile**, which took three pieces of
  state to arrange: `pendingEditId` carried the id across the navigation from
  whichever ••• was tapped, `editingId` told the profile column which one of its
  cards to build as a form, and `spotlightPost` parked the window on that card so
  you could see what you had asked for. None of that was about editing. It was
  about addressing a post on the one surface that could only address a post by
  its position, which stopped being the only surface in 1.3. All three are
  retired, with `parkCard` and the router's empty-settle branch behind them.

  **The two answers are the toolbar's**, exactly as the profile editor's are: a
  back chevron that becomes an X once a word has changed, a check that fades in
  to meet it, both read off one `dirty()` predicate so the bar can never offer a
  save with nothing to save. That is also what keeps `PAGE_SEL` at four
  selectors — the old Cancel/Save pair sat at the foot of a *scrolling* form,
  which is the shape that needs a native page button, and the honest fix was that
  an editor's answers belong on the bar (see
  [native-chrome.md](native-chrome.md)). The fields mirror the composer's
  (`editFieldsFor`), the form wears `.composer` to say so, and **Delete is still
  one row down in the post's •••**, where it can't be reached by aiming at Save.

  **WHO CAN SEE IT IS ONE OF THOSE FIELDS** as of 1.8, on the same lock at the
  foot of the same note box — media and type are fixed once a post exists, the
  words were already editable, and an audience was the one thing about a posted
  post that was fixed by nothing and editable nowhere. It is the one field with
  no VALUE, though: a `<button>` is invisible both to the form's input events and
  to the string `snapshot()` `dirty()` compares, so `renderPostEdit` seeds
  `pubAudience` from the post before `editFieldsFor` reads it, keeps a key of
  that seed, and folds `audDirty()` into the predicate as its own half. The
  sheet commits per tap, so the tap is also what re-asks the bar
  (`wireAudienceLock`'s `onChange`) — and a pick and an unpick that cancel out
  take the check away again, the way retyping a deleted word does. `submitEdit`
  takes the audience as an ARGUMENT rather than reading it, so a save that never
  opened the sheet sends none and the data layer leaves the allowlist alone.

  `submitEdit` takes the editor's own way out as a callback, so a save leaves
  exactly the way a cancel does (popping the pushed entry where there is one).
  And `refreshPostViews` learned the third surface: given the id of a post that
  has just been deleted, a page whose subject that was hands the reader back to
  wherever its chevron points, while anything else that happens up there (a
  repost, an undo) repaints the page in place rather than through the router.

- **A COMMENT CAN BE LIKED (2026-09-23)**, and it is the post's like one level
  down with every rule intact (`public.comment_likes`, added by
  `supabase/add-comment-likes.sql`). The nod goes to whoever WROTE the comment,
  not to the post's author: RLS hands the commenter every like on their own
  comments and everybody else only their own row, so the count is theirs alone.
  The insert policy also refuses a like on your own comment, which the post's
  likes leave to the app.

  On the thread it takes the TRASH'S SLOT, in the trash's 28px box with the
  trash's 44px reach grown left (on `::before`, because `::after` is the heart's
  ink flood). A comment is never both yours and somebody else's, so the slot is
  never contested: on theirs a heart you can fill, on yours the count as plain
  type just before the trash, and nothing until there is one (`tileLikeHtml`'s
  rule, for its reason). The heart wears `.card-like` the way Discover's tile
  does, so the fill, the ink, the pop, the sparkles, the post's `--burst` and the
  signed-out catch in `GUEST_ASKS` are the card's own. Which means `wireLikes`
  has to ask for `.card-like:not(.comment-like)`, because the thread lives
  inside the post page's card. Both hearts tap through one `wireHeart`.

  WHO liked your comment is an Updates row (`commentlike`, "liked your comment
  on …", quoting the comment), not a list on the page: a comment has no page to
  put one on, and a sheet of names would be a new pattern for a count most
  replies never pass. Not pushed, for the reason a post like isn't.

  **Nothing draws until the table answers** (`Store.commentLikesReady`): a
  missing table (`isMissing`, PGRST205) turns the hearts off rather than showing
  a heart that springs back on every tap, and a push to main deploys the web
  whether or not the SQL has run.
- **A LIKE IS A HEART (2026-10-22).** From 2026-09-25 a held heart fanned
  out four more nods (thumbs up, thumbs down, ha ha, whoa) stored in
  `likes.reaction` (`supabase/add-reactions.sql`). Zoe took them out in 2.0
  ("liking serves well enough"). The column is still in the table and the
  client neither reads nor writes it nor probes for it, so a row left as a
  thumbs up reads as the like it also was. `Store.setReaction(postId,
  'heart' | null)` is the post heart's write; the history is in git.
- **THE LAST WORLD IS KEPT ON THE PHONE (2026-09-25)**, and a launch paints
  from it. A cold launch used to wait on the whole world (a dozen paged reads)
  before drawing anything; measured on the simulator, the feed appeared at about
  5.2s, and from the kept world at about 2.5s, most of which is now the splash's
  own 900ms hold and its fade. `Store.init({ keep })` reads it from IndexedDB
  (`tria-keep`, one record, about 1.9 MB for Zoe's world), paints, and runs the
  ordinary `hydrate` behind it; `Store.whenFresh()` says whether the real world
  changed anything, and app.js repaints the four refreshable pages in place
  through `showWorld` (under the refresh ring) or re-routes any other page onto
  itself. It is saved 1.5s after a load settles and after any refresh that
  changed something, never while a load is in the air.
  **It is the App Store build only** (`keep: nativeShell()`), because it is your
  circle's posts sitting on a device and the web can be somebody else's
  computer. It carries the account id and is ignored by any other sign-in, and
  `forgetWorld` deletes it on sign-out, on account deletion and on any launch
  with no session; a password-reset launch never reads it. Bump `KEEP_V` in
  store.js whenever `state` changes shape, or a launch paints an old shape.
- **Private likes** are enforced at the data layer: RLS hides other authors' like
  rows, so the cache can't compute someone else's count. **Headcount/RSVPs are
  public** by design. A read that errors keeps its **last good copy** (`core()` in
  loadWorld) — headcount, poll votes and post_audience were the three tables
  missing that guard, so one failed read emptied every RSVP and vote in the app.
- **Friends are directed edges, and one edge means two different things.** A lone
  `a → b` row is a *follow* when b is public (immediate, nothing pending) and a
  *request* when b is private (waiting on b). Mutual is always friendship. Which
  one it is depends on the TARGET's privacy for outgoing edges and on MY privacy
  for incoming ones — so a public account has no friend requests at all, only
  followers. `store.js` splits this in one place (`outgoingEdges`/`incomingEdges`
  → `following`/`followers`/`requestsSent`/`requestsReceived`); don't re-derive it
  per view. Following buys exactly one thing: that account's **public** posts join
  your home feed. Their circle posts stay circle business until you're mutual, and
  the DB agrees — `can_view_post`'s circle branch needs both edges.
- **A friend COUNT is public; the roster is not, and signed out those two pull
  apart.** The number on a profile has to be the same number for every reader,
  and `friendsOf().length` stopped being that on the public site: anon may read
  the edge rows (`supabase/public-friend-counts.sql`) but not the private,
  never-public people some of them point at, so `readWorld` can't NAME those
  endpoints and drops them out of the adjacency map. It tallies the mutual pairs
  on the raw ids first, before anything is dropped, and `Store.friendCount()` is
  what reads that tally — signed out only; signed in, every edge names both of
  its people and the roster is the count. That split is also the fence: the
  profile's friend stat is a tappable link to the roster for you and for a
  friend, and plain text for everyone else, so the id-only edges are never
  rendered as people. Before the policy existed the count was **0 for every
  account on the web**, which is the worst possible first look at an app about
  having a few people.
- **An add is an EVENT, and only a request is a chore.** Both halves of that were
  wrong until July 2026, and both failed the same way: a row on Updates that
  nothing could ever clear. Followers were drawn as a standing block above the
  ledger with an "Add back" button — but on a public account nothing is pending
  and nothing needs answering, so being followed left a permanent item on your
  page. A follow is now an ordinary ledger row (`notifications()`, `kind:
  'follow'`, dated from **`friends.created_at`**) that ages down the list beside
  the likes; the pinned block holds requests and nothing else. Two rules keep it
  honest: an edge with **no stamp is never announced** (the migration deliberately
  leaves existing rows null, or the day it ran would dump your whole circle at the
  top of everyone's Updates), and adding someone back **doesn't retract their
  row** — a line that deletes itself when you answer it is the same bug wearing
  the opposite coat. Meanwhile *Ignore* was a delete, and a deleted edge answers
  nothing: the same person re-adding you put the request straight back. It writes
  **`friend_declines`** now (`Store.declineRequest`), which suppresses the row,
  the push, and the accept state on their profile, forever and silently — quiet by
  design, like a block, and cleared only if you add them yourself. Both live in
  `supabase/friend-declines.sql`; the client tolerates a DB that hasn't run it
  (unstamped edges just stay quiet, declines fall back to a localStorage mirror).
- **The ledger is DERIVED, so it is the one list in the app with no ceiling, and
  it draws a page at a time.** `notifications()` builds its rows out of the cache
  rather than reading a table, which is what makes Updates free to store and
  impossible to bound: a row is every comment, like, vote, hand up, repost and add
  that has ever landed on anything you wrote, roughly ten per post, growing for as
  long as the account exists. Every other list is bounded by something a small
  circle keeps small. Drawing all of it was measurably the slowest navigation in
  the app — headless, driving `#/chats → #/updates` with the real store behind a
  synthetic world, 208 rows cost 16 ms of blocking script, 1,225 cost 91 ms and
  3,940 cost 349 ms, on a **desktop**, linear at ~0.09 ms a row. It was not the
  ledger walk (0.2 ms), nor the `O(rows × posts)` post lookup per row (1 ms), nor
  the three `notifications()` builds a navigation here costs (0.2 ms each): ~55%
  was building the row markup and parsing it into the pane and ~35% was the forced
  layout in `renderPage`'s settle, both of them functions of how many rows exist.
  So `NOTIF_PAGE` (app.js) caps what is drawn at 100, with a **Show older** capsule
  at the foot that raises the cap by another page; the cap resets on every fresh
  visit and on a filter switch, so the page you arrive at is always the cheap one.
  The capped 3,940-row world costs 10.3 ms. A cap and not an age window, because a
  busy month is unbounded again. `content-visibility: auto` would have bought the
  layout half for free and is **not available to us** — see the tombstone over
  `.card` in app.css, where it is the documented cause of blank posts on iOS. No
  count ever rides the capsule: what is below the line is exactly the number this
  app refuses.
- **Two interaction gates, not one** (`app.js`). The split isn't cheap-vs-costly,
  it's *stays on the screen* vs *lands in the real world*. `canSocial` (likes,
  comments, **poll votes**) is open on your own post, a friend's, *any public
  post*, and any post in a circle you're in or in a public circle
  (`Store.canReact`, the one rule the store's writes read too, 2026-11-05) — Discover only builds relationships if strangers can react, and a poll
  made public is asking the wider room. `canJoin` (RSVP/headcount,
  add-to-calendar) is activities-only and stays friends-only on purpose: a public
  activity carries a place and a time, so anyone may see it but only your circle
  shows up to it. The store guards every write behind the matching rule; keep the
  two in sync.
- **Audience is per-post authoritative** (`posts.audience`, one of `public` /
  `circle` / `list`; see `supabase/post-audience-public.sql`). `can_view_post`
  decides reads from the post's own tag: public → everyone · author → self ·
  circle → mutual friends only. `circle` means friends-only for EVERY account,
  public ones included. Any post type can be made public, activities included.

- **The posts policy is a set** (`supabase/fast-reads.sql`, written 2027-01-01;
  whether it has run is in [migrations.md](migrations.md)). `can_view_post` in
  the policy ran once a row, and the functions nested in it are set up afresh on
  each call: 320 ms over 2,215 posts, where the same rule with no function calls
  takes 2. `gate.visible_post_ids()` answers it once a query and the policy looks
  rows up in it. Three things to hold on to:
  - **The audience rule now has two copies in SQL**, that function and
    `can_view_post` (still asked by the insert policy, through
    `can_view_original`). Change an arm in both.
  - **`author = me` stays on the row itself in the policy.** A row being inserted
    isn't in the set yet, and `createPost` reads it straight back.
  - **Never call a SQL function a row in a read policy** on a table the world
    load reads. Make it a set, `x in (select f())`. Policies that ask `exists
    (select 1 from posts …)` pay for the posts policy again each time.

- **THE ALLOWLIST IS A FLOOR, NOT A MODE** (`supabase/chat-roster.sql`, 1.8). A
  `post_audience` row used to be read only when the audience was `list`; it is
  now an extra grant on top of ANY audience. "On the list" always means "can read
  it", and nothing else about the three answers changed — a `list` post is
  unaffected (the allowlist was already its only key) and a `circle` post gains a
  reader only where a row exists.

  **It exists so a guest can bring a friend to a plan.** Adding to an activity's
  chat was host-only, so the only people who could ever join were the host's own
  friends, who could already read it. A guest's friend can't necessarily — they
  are nobody to the host — so being brought writes the row, and the row is what
  lets them open the activity for the details. Without the floor that row would
  be inert on every plan but a hand-picked one.

  Three things this touches that are easy to miss:
  - **`can_view_post` is this schema's worst regression site**, and
    `restore-block-gate.sql` exists because a `create or replace` once dropped
    its `is_blocked_pair` clause. The rewrite keeps the gate OUTSIDE the `or`
    chain and first. Read the migration's comment before touching it again.
  - **`can_see_post` already had floor semantics**, so this makes the pair agree
    rather than making them differ.
  - **Nothing was backfilled and nothing needed to be**: before this, no code
    path wrote a `post_audience` row for any audience but `list`.

- **AND IT IS EDITABLE AFTER POSTING**, from the post's own editor, which carries
  the composer's lock (see [design.md](design.md) for the control). **No
  migration**: `posts update own` has no `with check`, the `post_audience` insert
  and delete policies are already by-author, and its read policy was written "so
  the editor can load an existing audience" — the schema anticipated this door.
  Five things about `Store.updatePost` that aren't guessable:

  - **An omitted `audience` leaves the column AND the allowlist untouched**, and
    that is what every save that never opened the sheet sends. The editor only
    passes one when the lock actually MOVED, measured off a key it seeded at
    mount. A save that rewrote the allowlist from the cache would be a save that
    silently narrowed a post whenever a read had come up short.
  - **THE TWO WRITES ARE ORDERED BY DIRECTION**, so a save that dies half-way is
    never a post nobody can read. Narrowing TO a list writes the allowlist FIRST
    (until the column flips the rows are inert, and on a post that was already a
    list they ARE the change). Widening OFF a list writes the column FIRST and
    drops the rows after (stray rows under `circle` or `public` are consulted by
    nothing and are cleared the next time the lock moves). The other way round is
    the one arrangement that bites: `list` with an empty allowlist is the post
    silently gone for everyone but you — the state `createPost` rolls a whole
    insert back to avoid.
  - **`setAudienceRows` diffs against the DATABASE, not the cache**
    (`.not('user_id','in',…)` plus an `ignoreDuplicates` upsert), so a name whose
    row the cache never held still comes off, and the names you kept are not
    churned. Removals land before additions for the same reason the two writes
    are ordered: the request that can fail between them leaves the list too
    narrow rather than too wide.
  - **AN ACTIVITY'S CHAT HAS TO BE RECONCILED, and only when the RULE crosses.**
    A hand-picked plan's chat is everyone invited; a circle or public plan's is
    whoever answered going or maybe (`add-activity-chats.sql`). The
    `post_audience` triggers keep the first rule in step by themselves, so a
    list→list edit needs nothing — adding a name invites them to the chat and
    removing one takes them out, exactly as the chat's own member screen does.
    What no trigger can see is the rule itself moving, because no row says which
    one applies: dropping an allowlist empties the chat down to the host,
    carrying off the people who are GOING, and picking a list on a circle plan
    leaves whoever answered in a chat for a plan they can no longer open.
    `syncActivityChat` fixes exactly that crossing through the two host-only
    RPCs, best effort — the visibility has already landed and a roster is the one
    thing the host can put right by hand.
  - **Widening off a list CLEARS the allowlist, brought-along guests included.**
    Under the floor those rows are live on a circle plan, so this is the one
    place an audience edit can take access away from somebody the host never
    picked. It is the honest answer: the lock is what says who can see this, and
    leaving invisible extras behind would make the control wrong. `syncActivityChat`
    then rebuilds the chat from the going and maybe answers.
  - **Nobody is pushed about it.** The `posts` push trigger is `after insert`
    (`push-webhooks.sql`), so a name added to a post's audience an hour later
    learns about it the way they learn about anything else: by looking. That is
    the quiet-by-design answer rather than an omission — but it is also why the
    lock is worth reaching for early rather than late.

  **A poll is still the one post with no editor at all** (`renderPostEdit`
  redirects, `openPostMenu` offers no row), so its audience can't be edited
  either. That is the choices rule reaching one post further than it means to;
  changing it is a product call, not a bug fix.
- **A repost IS a post row, and its audience is checked TWICE.** One column
  (`posts.repost_of`) and a sixth value in the `type` check is the whole schema
  change (`supabase/reposts.sql`) — no table, so it inherits the feed, the
  profile column, the boot read, `refresh()`'s change detection and the existing
  `posts` push trigger for free. `readAll` selects `*`, so the column simply
  arrives.

  **The double gate is the feature.** The read policy is
  `can_view_post(...) and can_view_original(repost_of)`: you see a repost only
  if you could already see what it points at. `can_view_post` is deliberately
  **not** rewritten to hold that clause — it is this schema's worst regression
  site (`restore-block-gate.sql` exists because a `create or replace` dropped
  one of its clauses), so the new condition lives in its own `security definer`
  function and the POLICY is what gets replaced. Blocking then falls out for
  free, since `can_view_original` calls `can_view_post` against the original's
  author. The insert policy copies the rule the other way: a repost must wear
  the original's audience exactly, the original may not be `list` (its allowlist
  isn't yours to reproduce) and may not itself be a repost (a chain collapses to
  its first original). Every reference to the inserted row is written
  `posts.<col>`, because the subquery aliases the original as `o` and `o` has a
  `repost_of` and an `audience` of its own — a bare column name there binds to
  the ORIGINAL and the check compares a row against itself.

  **The consequence to understand before reading a bug report about it:**
  reposting a `circle` post reaches only the **intersection** of your circle and
  theirs, which can be nobody. That is correct, not a bug, and the sheet says so
  (`Only the friends you share will see it.`).

  **A REPOST INHERITS, A QUOTE CHOOSES** (Zoe, 2026-10-26: "tap repost, menu
  with repost & quote options, and use the quote post menu to add the
  audience feature", `supabase/repost-audience.sql`, which replaces the
  retired `repost-to-circle.sql`). The repost sheet is two rows again,
  Repost (or Undo repost) and Quote. A **bare repost** wears its original's
  audience exactly, CIRCLE AND ALL: a post said in a circle is reposted inside
  that circle (it bumps it there and reaches My Circle for friends who share
  it), so a bare repost of one needs you to be a member (`Store.canRepost`).
  A **quote** gets the composer's audience field, last as on any post, and
  ALL of it whatever the original was (Zoe, 2026-10-26: "I should be able to
  choose the audience on quotes"): Anyone, My circle, Choose people and every
  circle you're in. That is safe because the read gate already makes widening
  impossible: a reader sees a quote only if they can read its original, so the
  pick narrows who reads your words and never opens the post. Over a narrow
  original (friends-only, or in an invite-only circle, `quoteAudience`'s
  `narrow`) a line under the field says who that leaves (`quoteReachHint`).
  A quote starts in its post's circle when you're in it, and with your friends
  over a friends-only post; over a public post it takes your own default.
  **Someone else's friends-only post has no repost glyph at all** (Zoe,
  2026-10-26, `repostable`): either act would reach only the author's own
  friends, so a private account's circle is never widened, and the glyph
  promised a reach it couldn't have. Your own friends-only post still
  reposts and quotes, to bump it for your friends. A
  quote said in a circle wears "Posted in c/slug", and a quoted circle post's
  tile names its circle in its meta.

  The SQL: `repost_insert_ok` keeps only the list and chain rules (no
  audience equality), and `posts_community_guard` loses its repost arm, so a
  repost lands in any circle you're in. A bare repost's "inherit" is the
  client's (`createRepost`): a hand-rolled wider one only draws for people
  who could read the original anyway. `posts_one_bare_repost` stays per
  person, per post, per place, so the bare rows the retired circle picker made
  remain valid;
  `myBare` holds a list per post and Undo deletes every one. My Circle still
  draws one bare repost per person per post. **The live DB had run the
  REVERTED 5233b57 version of repost-to-circle.sql** (probed 2026-10-26:
  `repost_insert_ok(<public circle post>, 'public')` answered `true`, and its
  guard refused every repost inside a circle); `repost-audience.sql` is safe
  over either version. Until it runs (`Store.repostRulesReady`, a
  once-a-session `repost_insert_ok(<public post>, 'list')`, `false` before,
  `true` after) a circle's post shows no repost glyph and a quote's field is
  fixed to its original's audience. **The push function checks the reader too**
  (`canRead`): the original's author hears about a quote only if it reaches
  them, since its words are in the push; a mention in a hand-addressed post
  only reaches the list, and one in a quote only someone who can read both.

  **YOU MAY REPOST AND QUOTE YOUR OWN POSTS**, as of 1.4. `Store.repostable` had
  copied `toggleLike`'s no-self rule on the reading that passing your own thing
  along is talking to yourself; that is wrong about what a repost is for here,
  because a circle post reaches the intersection of two circles and bringing an
  old one back up is the one move that reaches whoever joined since. A quote of
  your own post is the same act with a sentence on it. Nothing downstream needed
  loosening, which is the sign it was only ever a client opinion: `reposts.sql`
  never had a no-self arm (the insert policy checks the audience, the allowlist
  and the chain, not the author), `notifications()` already skips
  `p.author !== me`, and the push function already refuses to buzz you about
  yourself (`orig.author !== rec.author`). **No migration.** Two things follow in
  the drawing: the pass-along line says **"You reposted"** rather than your name,
  because it sits directly above a byline that already says it and the line is
  addressed to the reader rather than about the author (the app's only such
  swap); and the original stays where it was in the feed while the repost lands
  at the top, which is the same doubling anyone else's repost produces and is the
  point of the gesture rather than a thing to dedupe.

  **Two forms, drawn differently on purpose.** A **bare** repost is the
  original's card with one quiet line above the byline (`passedCard` → `makeCard`
  calls itself, so every type, the photo branch, the note clamp and all the wiring
  are the original's, already correct). A **quote** is your byline, your words, then
  the original as a nested tile (`quoteCard` + `quotedCardEl`) — the feed's one
  framed object, which is the point: the feed is boxless, so a box reads
  instantly as "not mine". The tile takes `.ptile`'s glass-minus-blur, because
  the bill for a blur is area × radius × moving frames and this one scrolls.

  A quote takes a **headline and a note like any other post**, and no payload of
  its own — the shape check forbids media, a poll, a place and a time, because
  those are things you MAKE and this row is about something somebody else made.
  Its composer is the ordinary one with the attach bar, the tags and the audience
  lock removed, and the quoted post drawn UNDER the note field in the order the
  published card puts them. `passedCard` also forces `solo: false`: a profile
  column drops the byline on the argument that the page header already names the
  author, which is the one thing a repost makes untrue — without it a passed-along
  note on your own profile is somebody else's words under your name.

  Four rules that aren't guessable from the code:
  - **A QUOTE IS ITS OWN POST, so the whole row acts on the ROW** — its page, its
    likes, its thread, its •••. It did not use to be: the heart and the comment
    acted on the ORIGINAL and only ••• acted on the row (`cardActionsHtml`'s
    `opts.menuPost`, now gone), on two arguments that are both true. Likes are
    private, so a like credited to a quote splits a count the original's author
    can never see; and a reader who wants to react to what is in front of them
    shouldn't have to tap through. Neither survives what it cost. A quote is
    somebody's own words under their own byline, so a heart beneath those words
    landing on a stranger's post is a reader agreeing with one sentence and
    having it filed against another, and a thread under them was a conversation
    about a post the quoter didn't write. **The split count is the correct
    outcome rather than the regrettable one** — two posts said different things,
    so they are owed different counts, and the original's card still carries its
    own. The nested tile stays a link to the original's page, which is where a
    reader who wants to react to THAT goes.

    **The headcount is the one control that did not move**, and it is the only
    split left (`cardActionsHtml`'s `opts.goingPost`). You cannot RSVP to a
    sentence about a plan: the hand you raise is raised at the activity, so the
    going control and its panel stay aimed at the original while everything else
    on the row is the quote's. It is also load-bearing rather than a nicety — a
    quote's own type is `repost`, and `goingControlHtml` returns nothing for a
    row that isn't an `activity`, so pointing it at the quote would delete the
    RSVP from a quoted plan in silence.

    Two things follow downstream. `renderPost` hands **the quote's own row** to
    `mountPostBar` (a bare repost still hands it the subject, having no thread of
    its own), and `postPageTitle` names the quote too — including its WORD, so a
    quote of an activity is "Sam's post" rather than "Sam's activity", which
    would promise a page with a date and a place on it. `isQuote` is the one
    predicate all three read, so they can't drift apart.
  - **`data-burst` overrides `data-type` for sparkles.** A repost's type names no
    colour, so `celebratePost` and the button's `--burst` take the ORIGINAL's
    type. `burstTypeOf` is that fallback wherever the colour is needed before
    there is a card to read it off — the like button's own `data-type` and the
    comment sparkle, both of which now sit on a quote and would otherwise ask a
    `repost` row for a hue it hasn't got. A hue naming a type is the one thing the quintet is for. That is also
    what the reposted glyph itself wears — `.card-repost.reposted` is
    `var(--burst)`, the same ink `.card-like.liked` takes, and it sits AFTER the
    hover/active rules for `.liked`'s reason: at equal specificity the later rule
    wins, so the mark keeps its colour under the finger that earned it. It said
    `var(--accent)` until 1.3, and `--accent` is `var(--text)`, so the button's
    one state read as plain ink.
  - **A repost celebrates like a post, and the ORDER of the two calls is the
    whole reason it does.** `celebrateRepost` runs AFTER `refreshPostViews()`,
    never before. The tap flips the button to `.reposted`, which changes the
    innerHTML signature `syncCards` compares, so the repaint rebuilds that card —
    and `burstSparkles` appends its layer *inside* the button. Written the other
    way round the stars were added and destroyed in the same millisecond, with no
    frame in between: measured on a MutationObserver, add and remove on one
    timestamp. The bare repost sparkle was therefore not dim or brief, it was
    **absent**, from the day it shipped. Anything that decorates a node a
    re-render can replace inherits this.

    Where it lands is the second half. A quote uses `justPostedId` like any other
    post — composer, `#/`, cascade on arrival. A bare repost can't: closing a
    sheet restores focus to its opener and `.focus()` scrolls that button into
    view, so the reader is parked on the card they tapped while the new row lands
    at the top of a feed they are no longer looking at (measured: scrollY 0 → 461,
    new row 759px above the fold). So it sparkles the first card on screen
    carrying a button aimed at that original — which for a bare repost is a
    pixel-identical redraw of the new row anyway, since `passedCard` draws the
    original's own card. Setting `justPostedId` from here would be worse than
    useless: only `renderFeed` consumes it, so a repost from a profile would leave
    it armed and fire the cascade minutes later on a forgotten card.
  - **The home feed filters on the SUBJECT, a profile on the ROW.** `subjectOf`
    is why: a bare repost draws a Frame, so hiding it under Frames would hide a
    Frame that is visibly there. A profile has a Reposts row instead, so filtering
    on the subject there would make two rows overlap and the checkmark lie.
  - **`repost` is not a sixth quintet member.** No `--type-repost`, no heart, no
    pull-ring dot, no `TYPE_GLYPH` / `FILTERS` / `ICON_ALL` entry. It is in
    `TYPE_PLURAL` only because the profile's empty state needs a plural. The
    Reposts row is APPENDED after the five, for People's reason: `All` → the five
    types is one ladder from widest to narrowest and a repost is a different axis.
- **An activity reminds its AUDIENCE, three times, and never its headcount.**
  A week out, two days out, and the morning of (`supabase/activity-reminders.sql`
  + the `activity-reminders` branch in the push function). Keying it on
  `headcount` is the obvious version and it is wrong: the week-out reminder
  exists precisely to reach somebody who has NOT answered, so the RSVP list is
  the one set that excludes the people it was written for. Invited therefore
  means the post's own audience — the allowlist for `list`, the host's mutual
  friends for `circle` **and for `public`**. Public is the case worth
  understanding: its audience is technically every account on Tria, but `canJoin`
  is friends-only, so anybody outside the circle would be asked a question the
  app will not let them answer. Same friends-only line, one more place.

  **The copy splits on whether they have answered, not on the stage.** Someone
  who is going gets logistics (`Zoe’s activity, a week away, Saturday at 7:00 PM.
  My place.`); someone who hasn't gets the question, in the app's own word for it
  (`Are you in?` — the host's push reads *<name> is in*). On the DAY both get logistics: by then the address is the
  useful half and a third ask is pestering. The host is not in their own
  audience, so they get one line on the day and it carries the only thing a host
  needs, the count.

  Three things that aren't guessable:
  - **The host's NAME has to lead the body**, and the reason is in the data. A
    location is written by its host in the first person, so a real activity says
    `My place` — which, stripped of the card it sits on, has no antecedent. It's
    `name` and not the handle, like every other notification this function sends
    and like a Discover tile's byline; `@zoe’s activity` reads as a mention,
    which means something else here.
  - **The sweep runs HOURLY and the journal is what makes that safe.** One row
    per (post, user, stage) means the extra passes are a *retry* rather than a
    repeat — if the 9am run dies on a cold start, 10am finishes it and nobody
    hears twice. Hourly rather than one daily run because `pg_cron` schedules in
    UTC, so a fixed hour drifts twice a year across DST, and because one shot a
    day means one failure costs a whole day with nothing to catch it. The only
    clock guard is a 09:00–21:00 US Mountain window, on the app's own `dayMT`
    clock, so a reminder is never what wakes somebody up. **Journal before
    sending, not after** — a crash between the two costs a missed reminder, and
    the other order costs a duplicate, which for a notification is the worse
    failure.
  - **`apns-collapse-id` is capped at 64 bytes and `sendApns` SLICES to fit**, so
    a key built from two full uuids truncates mid-user-id and two people's
    reminders collapse into each other, i.e. into one. `collapseKey` takes eight
    hex characters of each instead.

  Reminders are **push-only and deliberately not in the Updates ledger**:
  `notifications()` is a record of what *people* did, and this is the app
  talking. A moved date does not re-arm a stage that already sent, and an
  activity that has already started gets no day-of line.

- **THE HEADCOUNT IS THE GUEST LIST WHEN YOU ARE THE HOST**, and that is one
  control doing two readings rather than a second control. A guest taps it and
  sees who's going, exactly as before. The host taps it and sees the same list
  CONTINUED: everyone who said yes, each tagged `Going`, then everyone else who
  was invited and hasn't answered, alphabetically. So the glyph never stops
  meaning what it meant (the people coming are still the top of the list) and
  the host gets the half only they can act on, which is who is still to answer.

  Two shapes were built first and both came out, which is worth knowing before
  re-proposing either. A **••• row opening a modal** made a question the host
  asks constantly cost a menu, and put a roster in a popover when the page
  already has a place for rosters. A **fourth pane with its own glyph** in the
  action row was worse: two person-glyphs side by side, each with its own count,
  where the difference between "invited" and "going" had to be read off two
  similar drawings. The list itself is the cheaper place to say it.

  `Store.audienceOf(postId)` is who was invited, and it is deliberately the
  reminder sweep's rule copied into the client (see `activity-reminders.sql`,
  resolved in `supabase/functions/push/index.ts`): the allowlist for `list`, the
  host's mutual friends **plus the allowlist** for `circle` and for `public`
  — the union, since the allowlist became a floor and a brought-along guest is
  invited without being a friend of the host's. If those two ever disagree, the people a reminder wakes up and the
  people this list names are different sets and one of them is lying to the
  host. It is **author-only**, and that is a data fact rather than a courtesy —
  RLS hands you the `post_audience` rows for posts you wrote plus your own
  membership rows and nothing else, so on somebody else's `list` post it could
  only ever answer with the fragment the cache happens to hold.

  Five things that aren't guessable:

  - **The `Going` tag wears `--going-ink`, and the headcount glyph deliberately
    does not.** The tag is the reader's own accent where they picked one in Edit
    profile and the activity green where they didn't — the same rule the liked
    heart follows, answered once in `tokens.css` so no dark-mode copy is needed.
    It used to be flat `--type-activity-ink`, on the stated argument that the
    tag and the glyph that opened the list had to be one colour. **They never
    were, and can't be:** `.card-attendees.going` is a GUEST's raised hand, tags
    are drawn for the HOST alone (a guest's who's-going list carries none), and
    a host never wears `.going` — so the glyph above a tagged list has always
    been plain ink. `.card-attendees.going` keeps its green.

    It borrows the HEART's weight rather than an `-ink` twin's, because an
    accent has exactly one mark weight per scheme and a second would be a third
    perceptual number to keep in step for one pill. The cost is measured and
    named in the token: green ink is **4.62** on paper, an accent at
    `HEART_LSTAR_LT` (53) is **~3.46–3.50**, so under a picked colour this word
    sits below AA for small text. Accepted because the label is redundant — the
    host's list is ordered, everyone tagged first — and **not** a licence to put
    `--user-heart-lt` on body copy anywhere else.
  - **`likerItemHtml` must never be passed point-free to `map`.** `list.map(likerItemHtml)`
    hands `map`'s INDEX in as `tag`, so index 0 is falsy and the first row looks
    correct while every row after it wears the tag pill counting 1, 2, 3 down
    the list. It shipped that way on the **likers** panel, where it read as a
    green like count on your own post's page — a tally nobody asked for, in the
    colour reserved for who is coming to a plan. Every call site that means "no
    tag" says so with an arrow.
  - **The two halves are CONCATENATED, not one list with a lookup for the tag.**
    A name can be going without being invited: `audienceOf` reads your circle as
    it stands *now*, so unfriending somebody who had already raised a hand drops
    them from it while their headcount row survives. They are still coming, so
    they are still on the list.
  - **Only `public` gets a line above the list.** On a circle or hand-picked
    activity the names ARE the answer, and "everyone in your circle" over a list
    of your circle is the fact told twice. Public misreads without it: its
    audience is technically the whole room, but `canJoin` is friends-only, so
    what the host sees is their circle with nothing saying why.
  - **The count on the glyph stays the headcount for everybody.** A number that
    quietly meant "going" for a guest and "invited" for the host would be the one
    control on the card saying two things. Only the label changes (`Guest list`).
  - **Blocked names are dropped from both halves and that is TRUE, not polite** —
    `can_view_post` opens with `not is_blocked_pair(...)`, so they cannot see it.
    The gap is unreachable from a client on purpose: someone who blocked YOU is
    invisible to your cache, since you only ever learn about blocks you made.

- **Discover is the whole room, not the public square.** Its grid shows every
  post you're allowed to see that isn't yours: strangers' public posts *and*
  your circle's circle posts, in ONE grid (no bands). `Store.discover()` mirrors
  `can_view_post` client-side rather than trusting the cache to have been
  filtered. Hand-addressed (`list`) posts are the one exclusion, and they fold
  back in for SEARCH, which also drops the per-person cap: a browsing courtesy
  must never hide the thing someone is hunting for. The grid is
  **chronological** (the About page's promise) and only *nudged*, never
  re-sorted: a face that just appeared waits a slot or two, nobody holds more
  than 3 tiles, and the nudge yields back to time order rather than drifting
  (`spaced` in app.js). Its masonry columns are **dealt by JS** (`layoutGrid`),
  because CSS `columns` fills column one to the bottom first and would turn a
  chronological list into parallel timelines side by side; CSS owns only the
  count, via `--cols` — 2 on a phone, 3 from tablet, and **3 is the ceiling** (a
  4-up shipped for an afternoon and came out: it only fits if the page abandons
  `--feed-width` for the full content box, and 196px tiles wrap the name beside
  its avatar). Note every breakpoint here reads the VIEWPORT while the grid lives
  in the column left over after the 268px sidebar, which is why 681–899px is
  pinned back to 2: three columns there
  made a tile *narrower* than the same tile on a phone. **Discover's paint is the
  app's hottest path** — a repaint is a full rebuild, and search doubles the grid
  (no cap, hand-addressed folded in). Keep it cheap: `notePlain` is memoised
  (a rich note costs a DOMParser document, and this walks every post), haystacks
  are cached per post object, `Store.discover()` is pooled per paint, scoring
  happens once per tile rather than inside the sort comparator, and typing paints
  on a trailing `SEARCH_BEAT` rather than per keystroke. Five **trending tags** live INSIDE the open search field (1.5), at the top of
  the body and shown by an `is-searching` class rather than by a repaint, each a
  shortcut into search. They headed the page until then, which put the one
  fixture here that isn't content in the 68px directly above the grid; the tags
  are an index whose act IS a search, so they moved to where that act lives. A
  tag never folds the field any more (it would take the tags with it), and
  **nothing folds on blur** — an empty field left alone stays open, the way a
  `UISearchController` does, because blur fires on the press and folding mid-tap
  removed the tag from under the finger. A **post** tile shows the person's **name only, no @handle** —
  there it's a byline, and a handle under every one of them is the same fact
  twice — while a **portrait** tile prints the handle under the name, because
  there the person is the content and nothing else on the tile tells one Sam
  from the other. Search matches handles either way. A tile speaks the post's
  **caption**, falling back to its title only when there is no caption. Its filter dial carries one row Home's can't
  (`DISCOVER_FILTERS`): **People**, which drops every post and
  gives each account the portrait tile, alphabetically — the directory answer to
  "I know roughly who I'm after", since the browse grid is chronological and
  capped so a quiet account sits a long way down it. People takes **no pastel**
  (the quintet is reserved for post types) and its masthead dot is ink. Search
  under it still reaches post text via `saidBy`, so hunting by interest works on a
  page of faces. It **leads** the list, under the View row and above All — the
  two rows that change what the page is MADE OF, kept together so All → the five
  types stays an unbroken ladder from widest to narrowest. People sat inside that
  ladder until 1.3 and stopped it halfway to answer a different question.

  **Format is a second axis, and it rides the dial's HEAD as an ACTION row.** As
  of 1.3 Discover draws either the masonry wall or Circle's reading column
  (`discoverView`, `DISCOVER_VIEWS`) — four rounded squares for the wall, three
  flush lines for the column — switched from a row at the top of the dial rather
  than from a second toolbar button. That makes `openFilterDial` hold two kinds
  of row, which is the thing to understand before editing it:

  - a **filter** row is a RADIO (`menuitemradio`) — picking one un-picks another
    and the checkmark says which is live;
  - an **action** row (`opts.extras`) is a SWITCH (`menuitem`) that does a thing
    and comes back. It never wears the checkmark, because it isn't a member of
    the set the checkmark chooses between — marking it would say "you are
    currently looking at View". It also always buzzes, and gets that for free:
    the haptic fires when the tapped key differs from `current`, and an action
    key never equals it. Correct rather than lucky — a toggle always changes
    something, so there is no silent case to protect.

  It names the form it would switch **to**, the only reading that works on a row
  you tap once.

  **Format is universal as of 1.4, People included.** The switch used to be
  absent under People (not disabled — a dead row is worse than no row) on the
  argument that a directory of portraits had no column form, and portrait tiles
  were **dropped** in list mode on the argument that a tile with no post has
  nothing for a card to be. The second one was true and the conclusion was wrong:
  the answer isn't a card, it's a **row**, and the app already had one. So a
  portrait tile draws as `friendRowHtml` — the friends page's directory row,
  reused rather than copied, which is what makes the **Add** on it the same tie
  with the same five states. Two things it takes that a friends row doesn't, both
  via `opts`, both because they were already ON the tile it replaces and a format
  switch must not lose them: the `.ptile-lock` padlock (same class, no
  `.name-fence` — a row has a whole line and nothing to orphan the mark onto) and
  a clamped line of **bio**. That also fixes the case the old rule quietly broke:
  a name search under All in list mode used to discard the very person you
  searched for.

  **The column is drawn as RUNS, not as one flat list.** A run of posts is a
  `.feed`; a run of people is a `.friends-list`, whose opening rule is on the
  CONTAINER — so alternating one node at a time would draw a hairline above every
  single person. Grouping costs nothing in order (consecutive tiles of a kind
  stay consecutive), so the column reads in exactly the sequence the grid would
  have dealt, ranked search included. Each run staggers from its own start,
  because `syncCards` staggers a container's cards from the index inside that
  container and a people run counting on from the posts above it would be the
  only block on the page not doing that.

  Three more: **`discoverView` is in the paint signature** and has to be — the
  tiles are identical either way, so without it the early return would swallow
  the repaint the tap asked for; in list mode it also pulls each person's
  `friendStatus` into the signature, because a row carries a tie and a request
  accepted between two pulls has to be able to move the button (the tap's own
  answer doesn't come through there — `wireTieList` swaps the slot in place).
  **List reuses `makeCard`**, not a second design of one, so a stranger's post
  reads exactly as a friend's does at home and `canSocial` / `canJoin` keep
  meaning what they already mean. **`wireTieList` binds to the BODY, once** —
  Discover repaints its rows on every keystroke, and a listener per paint would
  pile up; the `dataset.tieWired` guard is what makes it safe to call from inside
  the paint.
- **A profile carries the same dial, and Frames is a wall.** The dial is in the
  **toolbar** with the page's other controls, rightmost, after the identity
  button — one control, one treatment, one place, the same as every other page.
  It used to live in a `.profile-shelf` between the identity header and the
  posts: a tracked micro-caps caption naming the pane, with the dial at its
  right. Both halves came out in 1.3. The caption was a third telling of
  something the button's own lit hue and the dial's checkmark already say, and
  once it went there was nothing holding the row up; "the bar carries identity,
  the shelf narrows the pane it captions" is a distinction no reader has any way
  to know they were supposed to be making. Three rules make it a
  profile filter rather than a copy of Home's: its rows are **derived from what
  that person actually posted** (All + only the present types, in `FILTERS`
  order — no dead ends, no People row), the dial is **absent** when
  there's nothing to narrow (one type and one layout isn't a choice; a single
  photo still earns it), and **Frames swaps the layout** — that person's
  photographs dealt into the same masonry grid Discover uses, at their real
  aspect ratios. That ragged edge is the point: a square contact sheet flattens
  a portrait and a landscape into one brick, and Tria stores photos uncropped so
  it doesn't have to. A wall tile is the **face and nothing else** (no foot, no
  byline, no counts — every tile is the same person), and it carries the real
  deep link (`#/p/<id>`), so the wall is an *index into* a long profile: a tap
  opens that post's own page. It used to drop back into the post COLUMN with the
  card spotlighted, which meant teleporting the window down the archive to show
  you one post. `profileFilter` resets
  whenever you land on a different person, and a pending spotlight or open editor
  always forces the column. Both grids share `dealMasonry`, `mediaFaceEl` and
  `wireFrameFades` at module scope — one grid, two callers, no second set of
  breakpoints. (`.pgrid--frames` needs an explicit `width: 100%`: `.pgrid`
  centres with `margin-inline: auto`, and an auto cross-axis margin cancels the
  stretch inside `#feed`'s flex column, which collapsed every `flex: 1 1 0`
  column to nothing.)
- **Suggest a daily, any day** (2026-12-24, [discover.md](discover.md)). The bulb's
  sheet over the daily calls `suggest_daily` (`supabase/daily-suggest.sql`),
  which puts the words in the same `daily_questions` queue with no post, held to
  the same PG check, and answers a word the app has a sentence for
  (`SUGGEST_SAID`: length, not_pg, asked, full). Three waiting a person, one
  pulled this week counting. It never uses up the Friday ask, which files one a
  person a week off `post_id`. `Store.dailySuggestReady` is read off calling it
  empty, which files nothing. `daily_next_file` is in both SQL files, kept equal
  by hand.
- **Dailies people write** (2026-12-23). Zoe: "Dailies should be user-submitted.
  make it so I can use our automated dailies with a failsafe in case a raunchy
  question gets submitted. ban swear words slurs, etc other than PG. So Maybe
  first new dailies is 'what should the next daily be?'", and "we'd need a type
  input to go with the add yours daily post button". `dailyOn` reads, in order:
  SEASON, **the ask** (`ASK_DAILY`, slug `next`, day 157 = Friday 2027-01-01 and
  every seventh day after), **a person's question** (`Store.askedDaily(day)`),
  then the rotation. **The rotation is the failsafe**: no question that day, or
  one Zoe pulled, and it runs as ever. The ask is typed where it is asked, a
  field over Add yours (`dailyAskEl`, `wireDailyAsk`) under the daily's stack
  wherever it is; the New sheet's Daily row opens its page. The
  answer is an ordinary note tagged `daily-next`, to the composer's usual
  audience, and the hint says a picked one is asked of everyone.
  `supabase/daily-questions.sql` does the rest: triggers on posts with that tag
  refuse what isn't PG (`daily_words_ok`, its word arrays are the place to add
  one; damn, hell and crap are fine) or isn't 8 to 120 characters, and file the
  words, one a person a week. Deleting the post takes a waiting question out,
  editing it changes it. `schedule_dailies()` (hourly, pg_cron) fills the day
  after tomorrow: longest waiting, from whoever has been asked least, so there
  is about a day to **Pull** it on the admin's Dailies page. An asked daily says
  who asked in its hint, only to readers who could see that person's posts. An
  older build shows the rotation's prompt on these days. The first ask day, the
  seven and the slug are kept equal by hand in app.js and the SQL.
- **A daily is a question, and answering it is just posting.** One prompt for the
  whole room, 24h, heading Discover as a coloured glass card and opening a page
  washed in a hue. An answer is an **ordinary post carrying a `daily-<slug>`
  tag**, which is why the feature needed no table, no migration and no new privacy
  rule: answers inherit the audience rules, the edit path, the profile column and
  search for free. **The schedule is an array** (`DAILIES` in `app.js`) rotating
  from `DAILY_EPOCH` in local time, so N prompts is an N-day loop with no server.
  Seventy (was 21 until 2026-08-16) is **a multiple of 7 and that is the
  load-bearing part**: every prompt keeps a permanent weekday, which is the whole
  scheduling tool (cheap Mondays, Thursday is always the Find, Friday is
  argumentative, Sunday lands soft). Day 0 is a **Tuesday**, so a row's weekday is
  its index mod 7 from there (Thursdays ≡ 2, Mondays ≡ 6) — count from the epoch's
  weekday, not the top of the list; **grow it a whole week at a time**, and if the
  epoch moves, **rotate the array by the same number of days** or every role
  slides. **Space the rotation by `kind`, never by `type`** — every prompt accepts
  every type, so `type` describes the answer's filing, not the ask, and it was
  only ever a proxy. `kind` is what the prompt costs the reader (`retrieval` it
  already exists · `report` one sentence from your head · `errand` you have to go
  get it), and the first 21 days priced them: **retrieval 8.3 answers, report 6.7,
  errand 4.6**. Hence **at most one errand a week** and **never three of one kind
  in a row** (two is fine; the original complaint was four photo prompts in a
  row). A retrieval must point at something *chosen* — never-delete scored 13,
  desk scored 3. A post resolves its prompt **by slug**,
  never by recomputing `day % length` (`dailyForPost`): the old derivation made
  the array's *length* immutable, since changing it remapped every past day and
  silently stripped the question off every answer ever posted. Deleting a row
  still retires its label, so retire by moving out of the rotation, not out of the
  array. **The named type is a default, not a requirement** (`dailyAccepts`, the
  one home of the rule, read by the submit gate to decide whether the tag rides
  along): any non-activity type answers any prompt. It used to be binding, with
  `accepts: 'any'` as a per-prompt waiver — every prompt waives it now, so the
  named `type` is just the colour. The composer no longer pre-aims at it either:
  answering a daily opens a plain Note like any other compose (it used to raise
  the photo/link/poll surface the prompt's type implied), and the calendar
  toggle is dropped from that flow entirely (it was the Post/Activity switcher
  until 1.3) — an activity is the one thing a daily never took, and with it gone
  the only choice left is what to attach, so
  a caption ("Answering the daily") sits over the question in plain grey rather
  than a colour that has nothing left to signal. Since any type answers any
  prompt, the Discover card can't wear the one colour it's asking for either. It
  wore all three for a while (a fixed lavender→coral→cyan band) and now wears
  **none**: the card is plain glass and the colour went to the button in its foot
  (see the glass note in [design.md](design.md)). The page it opens now
  **drifts** through the same three (`daily-drift`, 24s — a daily's own unit is
  its 24-hour window), a registered `--glow-daily` interpolating smoothly rather
  than a plain custom property; reduced motion freezes it on the prompt's own
  hue, which is also the frame it opens on before the drift starts. The tag an
  answer wears keeps a band — not the prompt's nominal hue, and no longer
  matching the card, because a chip in a row of chips has nothing but colour to
  tell it from the words beside it — but as of 1.3 that band is **`--pill-band`,
  the reader's own**, not a hand-rolled tri-colour of note/find/photo at 18%.
  Three of the five type pastels chosen to mean "not any one type" is the
  quintet spent on its own negation; `--pill-band` is the ramp that already
  means Tria-rather-than-a-type. It rides a `::before` at `opacity: 0.17` under
  `isolation: isolate` rather than a `background`, because a gradient cannot be
  `color-mix`ed to a tint. The composer banner and the detail
  page's kicker stay plain grey, having nothing left to signal once nothing is
  ever blocked.
  **Activities are excluded from every daily**, open ones included:
  an activity lands in the real world behind `canJoin`'s friends-only gate, and a
  page of answers from the whole room is the wrong doorway to that. **Polls are
  excluded editorially, not structurally** (`type: 'poll'` still works) — every
  other prompt asks for a thing you already have, a poll asks you to author a
  question. One answer each, window-scoped, so a prompt coming round again opens
  empty rather than on last month's replies. Daily tags are held out of the
  trending rail (`topTags`) and out of the tag chips (`DAILY_TAG_RE`,
  `shownTags`) — the question shows in place of the slug, as a link to everyone
  else's answers. **Never add:** streaks, push for the daily, a missed-day
  counter, a leaderboard. The 24h window plus a coarse timer is the whole
  pressure budget; each of those will look like an obvious improvement and each
  one turns an invitation into a chore.
- **A daily answer never touches your audience.** The composer opens on its normal
  default and the answer goes wherever your account sends things, so a private
  account's answer reaches its circle and not the daily page. That thins the page
  on purpose: nudging someone public because they answered a prompt would be the
  app quietly widening an audience the user chose, which is the one thing this
  app doesn't do. The cold-start answer is seeding by hand, not a default change.
- **`users.private`** (defaults true, so new signups open closed) no longer gates
  reads at all. It does three things: picks the composer's default audience (a
  public account's posts default to `public`, activities stay `circle`-first),
  shows non-friends the "add them to see posts" nudge on a private profile —
  softened when that person has public posts to show — and decides whether a
  one-way edge is a follow or a request (see above).
- Post photos are stored at native aspect ratio (not cropped); only avatars crop
  (circular).
- **A CAROUSEL is a Frame with 2 to 10 photos** (`posts.images text[]` + `tints
  text[]`, added by `supabase/add-carousels.sql`; ten since 2026-11-11, Zoe:
  "Allow up to 10 carousel slides", through `supabase/carousels-ten.sql`, and
  six until it runs: `Store.carouselMax` asks `carousel_max()` once a session). `image` is still the FIRST
  photo, so the masonry, pins, quoted tiles and the image warmers need nothing
  and show the cover; `images` is the whole ordered set, cover included, and is
  only written for a real set (`posts_images_shape` holds `images[1] = image`).
  Photos only, never a clip. The client only sends `images` when there is a set,
  so before the migration a single photo posts as ever and a set says
  "Carousels aren’t switched on yet" and takes its uploads back. In the feed it
  is a DECK (`deckHtml` / `wireDeck` in app.js): the front photo cropped into one
  box shaped off the cover (4:5 to 3:2, so a swipe never changes the card's
  height) at full column width, centred like any Frame. The photos stand in a
  row a gap apart, clipped to the box's rounded corners, and slide; "1/4" sits
  in the photo's bottom left corner at the tags' size, white on a small dark
  blurred pill (Zoe, 2026-10-25: "have the images all be centered like any
  other photo", then dots under it, then dots on it, then "a 1/4 on the bottom
  left corner", "same size as tags text"). A position, not a tally, so the
  no-count rule doesn't reach it. It was dealt as a hand
  of cards before that, one scaled down behind and peeking into the right inset,
  no dots, and the peek pulled the photo off centre. Linear, no loop.
  A tap opens the lightbox, which pages (`pageLightbox`) with a count and arrows.
  The composer's file input is `multiple`; several files or "Add more" build the
  set (`stills`), a single file is the old Frame path. Push notifications: see `supabase/PUSH-SETUP.md`; the Edge Function's
  real slug is `swift-processor`, not `push`.

- **`users.listening_to`** is a self-reported song and the app's FIRST piece of
  content that is not audience-gated. It sits on `users`, so `can_view_post` and
  the private-account fence don't reach it: any signed-in reader sees it, the
  same way a name and a bio are already public to the room. That is a deliberate
  trade for a song and it should not be quietly generalised — anything with more
  in it than a track title belongs on `posts`, behind the gates that already
  exist. Shape is `{title, artist?, art?, apple?, spotify?, youtube?, kind?, at}`,
  one jsonb because nothing queries inside it; `artist` is optional because
  Spotify's oEmbed (the paste path) returns a title and no artist. `kind` is
  `'album'` or `'playlist'` and absent for a song: only a paste can be one, and
  the picker, the pin card and every aria-label say which (`songSub`).
- **A link PER SERVICE, because the reader who taps is not the reader who set
  it.** Usually only one of `apple`/`spotify`/`youtube` is known — search finds
  Apple's copy, a paste keeps whichever was pasted — and `songLink` in app.js
  picks the one the *reader's* device wants, falling back to a search URL in that
  service. **Except a playlist**, which exists only where it was made: it opens
  there for everybody, and its quiet line names that service ("Playlist ·
  Spotify") so a reader knows where a tap will land. An album is in every
  catalogue and is chosen like a song.
  Rows written the day the feature shipped carry a single `url` instead;
  `freshSong` folds it into the service its hostname names, on the read. **That
  fold is deliberately not a migration**: jsonb tolerates both shapes, and a
  column whose every row expires within a week is not worth an ALTER.
- **A song expires on the READ, not on a schedule.** `freshSong` (store.js) drops
  anything whose `at` is more than seven days old before it ever reaches
  `.listening`, so the expiry rule lives in exactly one place and no render site
  can forget it. A cron sweep was the obvious alternative and it's the wrong
  shape: it would still leave a stale song on screen for up to a day, and the
  whole point of the clock is that a status stops claiming to be true. A row with
  no `at` is dropped too — every write stamps one, so its absence means malformed,
  and showing a song that can't be dated is the one thing this must not do.
- **Nothing connects to Spotify, Apple Music or YouTube Music.** Each would need
  OAuth, a stored refresh token and a poller, and the failure mode of all of it is
  a stale answer indistinguishable from "not listening to anything". Metadata
  comes from keyless, CORS-open endpoints the webview calls directly — Apple's
  iTunes Search API (search, artist, artwork, and an Apple Music link; its lookup
  form reads a pasted `/song/<id>` or `?i=<id>`), and each service's **oEmbed** for
  every other paste: Spotify's (the only part of its API needing no token),
  Apple's own at `music.apple.com/api/oembed` (the one its pages advertise, for
  albums and playlists; it knows neither `/song/` links nor the `geo.` host), and
  YouTube's (`www.youtube.com/oembed`, which reads a music.youtube.com link
  directly and gives the channel, so an art track's "M83 - Topic" is its artist).
  **Two traps, both measured in Playwright's WebKit** (2026-09-10): Spotify
  sends its 404 for a private playlist with **no CORS header**, so the page sees
  a TypeError rather than a status and `getJson` has to catch it into the same
  null a 404 would be; and the still YouTube's oEmbed hands back is 4:3 with the
  video letterboxed inside it, so `youtubeArt` swaps in the 16:9 `maxresdefault` (which
  `cover` crops back to exactly an art track's sleeve) after checking it exists,
  a missing one being a 404 that still decodes as a 120x90 grey placeholder.
  Artwork is **hotlinked, never re-hosted**: Apple's terms
  cover displaying it beside a link to the store, which is not permission to copy
  it into our bucket. Full reasoning, including what a real Spotify search would
  cost, is in [1.5.md](1.5.md).

- **`users.pinned`** is up to three cards a person holds above their own wall: a
  post of theirs, or a song. An ORDERED JSONB ARRAY, and the order is the array
  — `[{k:'post',id} | {k:'song',title,artist?,art?,apple?,spotify?}]`, capped at
  three by a check constraint. A `pinned_items` table was the first proposal
  (see [1.5.md](1.5.md)) and lost on the reorder: a `position` column wants
  `unique(user_id, position)`, and swapping two rows under that needs deferred
  constraints or a three-step shuffle, where an array has no such thing as two
  things in slot 1 and a drag is one write of the whole list. It also costs no
  read — `readWorld` pulls table by table, and a new table is a round trip on
  every load for at most three rows a person.
- **A song pin carries no song: it is `{k:'song'}`, a WINDOW on `listening_to`.**
  It stored a copy of the track for about a day, and the copy was the mistake —
  two songs to keep in step, and a card that could go on naming last week's
  track after the rail had moved on. So the two are one thing now: setting a song
  pins it, changing it changes the card, letting it age past `freshSong`'s week
  takes the card with it, and taking the card off leaves the song in the rail.
  At most one such entry — a second window on one status draws the same card
  twice.
- **The song and its pin move in ONE `update`**, on the two columns of one row
  (`setListeningTo`), because "the song saved and the pin didn't" is a state
  nothing else in the store can produce. `pinned` is named in that statement only
  when the DB actually has the column — `hasPinsColumn`, set from `'pinned' in u`
  in `mapUser`, the same probe `accent` makes — since naming a column that isn't
  there fails the whole statement, and the song would stop saving on a database
  where the song works fine.
- **Three ways a song pin can end, and only one of them is watched.** Clearing
  your song drops the pin in that same write; unpinning from the card's •••
  leaves the song alone. The third is the seven-day expiry, which happens on the
  READ with nothing running — so the entry survives its song, draws nothing, and
  spends a slot the reader can't see to reclaim. `renderUser` prunes it the next
  time you look at your OWN profile, which is the first moment anybody could
  notice. It is a write from a render, which is worth knowing about; it is your
  own row and it is idempotent.
- **A post pin is a POINTER and cannot widen an audience.** No fk, no copy of the
  text: every reader resolves the id against their own cache, which only holds
  what RLS handed them, so a pin at a friends-only post draws nothing for a
  stranger rather than leaking it. `pinsFor` (app.js) runs the same tests the
  wall runs — subject, block, activity courtesy, a locked profile's public-only
  fence — and DROPS what it can't draw, which is why each entry carries its slot
  index: the third card on screen can be the fourth thing in the row, and every
  write names the slot rather than the card.
- **`Store.setPins` writes the whole list, every time** — pin, unpin, reorder,
  swap — because half a reorder is a worse state than none of it. It validates
  per entry and silently: a post that isn't yours, isn't there, or is already
  pinned is dropped and the rest is saved, so a reorder doesn't fail outright
  because one pinned post was deleted this morning. `Store.deletePost` prunes a
  pin at the post it just deleted, so a spent slot with nothing in it is the
  fallback rather than the normal path.

## Links (2.0, 2026-10-30)

A link has no column of its own. It is a plain URL in `posts.note`, read as the
card is drawn, which is why old notes wear tiles with no migration and an older
build simply shows the URL as text. A Find is the exception: the composer's Link
field writes `type: 'find'` with its link in `posts.url`, read first. The tile for
each link is chosen in `linkTileHtml`; a page's title and picture are read on the
reader's phone by `TriaSettings.pageHead` and kept in `tria:links`, because a web
view may not read another site and the app has no server to ask. The website
draws the domain row. If that ever needs to change, the place is `linkMeta`: an
Edge Function answering the same `{ title, about, image }` would drop in there,
at the cost of running a fetcher anyone can point at any URL. See CLAUDE.md.

## Music posts (1.8)

**A song can be a post now**, type `song`, with the track in `posts.song`
(`supabase/add-song-posts.sql`, NOT run as of 2026-10-21; the probe answers
42703). The shape is the listening status's, minus `at`:
`{ title, artist?, art?, apple?, spotify?, youtube?, kind? }`, so `songLink` and
`songSub` read both. `posts_song_shape` makes `song` required on a song post and
forbidden everywhere else, reposts included.

**It does not replace the listening status.** add-listening-to.sql argued a
status must never become a post because it would then want likes, comments and a
place in the feed. This is the post that wants exactly those, beside the status.

The client asks for the column once (`Store.songsReady`, the same one-way latch
as `reactionsReady`) and shows nothing Music until it answers: no dial row, no
speaker button in the composer. The Music filter row on profiles and Discover is
static and simply finds nothing before then. A publish that still meets an old
DB says "Music posts aren't switched on yet." rather than "try again".


## Circles (2.0)

**A circle is a room for an interest** at `#/c/<slug>`, which anyone signed in
can start (ten held each) and anyone can join (`supabase/add-circles.sql`,
confirmed run 2026-10-22; `supabase/circle-photo-delete.sql` adds the host's
photo and Delete, confirmed run 2026-10-23, probe `[{"avatar":null}]` on
`communities.avatar` where it answered 42703 the day before). Zoe asked for it to be built
out of "existing audience and group chat features", and it is exactly those two
things with a page in front of them.

**Invite only** (`supabase/circle-privacy.sql`, 2026-10-23, NOT run when
written). `communities.invite_only` is the host's switch (`set_community_privacy`)
and `community_invites` holds who may walk into one. The rule is a BEFORE INSERT
trigger on `community_members`, not a new `join_community`, for two reasons:
every way in meets it, and `circle-join-news.sql` (which restates
`join_community`) can be run before or after it without undoing it. A row that
is already there passes, so `join_community`'s ON CONFLICT repair still answers
a member quietly; the host always passes; an AFTER INSERT trigger uses the
invite up. `create_community` keeps its three-argument signature (a fourth
would leave an overload for `drop-circle-chats.sql` to collide with), so a new
invite-only circle is created and then switched in the same tap, and a switch
that fails says the circle is open for now. Invites are readable by the invitee
and by the circle's members (the Invite sheet's "invited"), granted to anon so
a signed-out read is a clean `[]`. The rows stay readable to anyone, like a
private profile's card, and Discover lists an invite-only circle with a padlock
on its handle and no Join unless you hold an invite.

**A public circle's posts are anyone's to read** (`supabase/circle-public-posts.sql`,
2026-10-23, confirmed run 2026-10-26). One helper changes: `community_reads_post` answers true for a post
in a circle that is not invite only, or for a member. `can_view_post` is not
restated, so its block gate is untouched and still runs first. Anon reads them
too, as it reads a public post. My Circle keeps to the circles you share by
saying so in `Store.feed`, since RLS no longer does it alone; leaving a public
circle keeps its posts in the cache. Likes, comments and RSVPs stay gated in
the client to members and the author's friends (`canSocial`, `canJoin`).

**IN CODE IT IS A `community`**, in the schema, the store, app.js and the CSS
alike, because `circle` already means your mutual friends: `posts.audience =
'circle'`, My Circle, `#/friends/<name>`. A row carrying `audience = 'circle'`
beside a `circle_id` would mean two different things with one word. Every word
a reader sees says circle, and a circle's handle is `c/<slug>`.

**The audience.** A circle post is `audience = 'community'` with
`community_id` naming the room; `posts_community_shape` makes the pair travel
together. `can_view_post` gained one arm, `community_reads_post(p_id)`, which
takes the POST so the function keeps its three-argument signature (the policies,
`can_view_original` and the repost gate all call it by that shape). The block
gate stays outside the OR and first; the migration restates the whole function,
per the rule at `chat-roster.sql`. Who may put a post INTO a circle is a trigger
(`posts_community_guard`) rather than a policy rewrite: membership is checked
when the circle is set or changed and never when it stays the same, so somebody
who left can still fix a typo in what they said there. The same trigger refuses
a repost of a circle post outright.

**No chat: a circle is just a feed** (Zoe, 2026-10-23: "the chat is nice for
activities when people need to actually coordinate but I don't see a use here
when people can comment on posts"). add-circles.sql gave each circle one chat,
`kind = 'community'`, made by `create_community`, with its roster kept equal to
the circle's by `community_member_joined` / `community_member_left` and both
roster RPCs refusing it. `drop-circle-chats.sql` (NOT run as of the same day)
restates `create_community` without the chat, drops the join trigger, and
deletes every circle chat with its messages. The rest is left alone on purpose,
because each piece finds no chat once they are gone: `join_community`'s seating,
the leave trigger's seat delete, `update_community`'s rename, the roster RPCs'
guards and the push function's naming. The client does not wait for it:
`Store.applyChats` drops a `community` chat as it reads, so no list, dot, filter
or thread can find one. `community_member_left` still does the real work of a
leave: the heir when the host goes, the close when the last one does.

A member's page wears Post and **Invite** where Post and Chat were.

**The host hears who joins.** Updates draws a row per join for each circle you
host (`Store.notifications`, kind `circlejoin`, off the roster's `joined_at`,
which the cache already holds), walking to the circle; the push function sends
the same news on the `community_members` insert ("Ana joined c/dnd"). Your own
row, the circle being started, is neither. An heir inherits the ledger of every
earlier join, since nothing records when a circle changed hands.

**Where a circle's posts are read.** On the circle's page, their own post
page, the author's profile, and My Circle when you or a friend wrote them (Zoe,
2026-10-23). `Store.feed` keeps a circle post by anyone in your circle of
friends, and `Store.postsBy` keeps them all; RLS hands a circle's posts only to
its members, so both mean the circles you share. A stranger's circle post stays
in the circle, and `Store.discover` (read only by Discover's people search, for
what someone has said) still drops them. A "new in your circles" card over My
Circle was tried the same day and removed in favour of this. A card
says which circle it was said in above its byline, in the repost line's style
("Posted in c/slug", `communityTagHtml`), except on that circle's own page. A circle post can be
pinned to its author's profile (2026-11-11; a reader who can't read the circle
just doesn't get that pin), and sharing a song into a circle doesn't set your listening
status (the status is read by everyone).

**The two gates.** `canSocial` and `canJoin` both open to a circle's members on
its posts. A plan posted in a circle is the circle's plan, so its members can
answer it whether or not they are the host's friends. Its guest list
(`Store.audienceOf`) and its reminders (`circleAnswers` in the push function)
are whoever ANSWERED going or maybe and is still in it, plus anyone brought
into the plan's own chat: the members who never said a word are not "waiting",
and nobody is woken up about a plan in a circle they never answered.

**Superseded 2026-11-05: Discover is a town square** (see CLAUDE.md). The
paragraph below is the 2.0 history. The square is `Store.square()`: a week of
posts that are public by audience (Anyone) or by place (a public circle, which
RLS already serves to anyone, circle-public-posts.sql), at most two a person,
no reposts, nothing offFeed. It widens nothing: the cache only holds what RLS
handed over, and "Anyone" has always said "Everyone on Tria, friend or not".

**Discover is circles, and shows no posts** (Zoe, 2026-10-22: "remove the
posts from the Discover feed. THIS is the new way to discover."). It went there
in two steps on the same day: first the post grid gave up six tiles per circle
and vanished at eight, then the grid, its trending tags and On repeat came off
outright (On repeat went to the top of My Circle, as your people's songs). What is left is the daily and the circles, each drawn as the daily's
own card, plus the Share Tria ask. Search answers with circles and people, a
person matching on name first and on what they have said second; it never
answers with a post. The masonry machinery (`ptileEl`, `dealMasonry`) lives on
for the daily's page and a profile's frame wall.

**The host's tools** (`circle-photo-delete.sql`). A circle can wear a photo,
uploaded to the host's own folder in `media` like a face and set by
`set_community_photo`; null is the triad. And the host can delete it
(`delete_community`): the same ending as the last member leaving, posts
with it, so the delete needs no logic of its own beyond the host check. Both are
offered only once the column answers (`Store.communityToolsReady`).

**On repeat has no week any more** (Zoe, same day), and neither does the
listening status (`freshSong`), so a song pin can't blank while the rail still
shows the song. add-listening-to.sql's argument for the clock lost to the rail.

**Signed out (web)** a `/c/<slug>` link reads as far as the circle's door: its
name and about (`communities read all` serves anon), and a way into an account.
Rosters are for signed-in readers only.

**Music posts live in On repeat only (2026-10-22).** A `song` post is in no
feed (`isSongPost` in store.js filters it, and any repost of one, out of
`feed`, `postsBy` and `communityPosts`), it can't be reposted, and the composer
refuses to aim one at a circle. On repeat over My Circle reads each of your
people's newest song post from the last seven days, and a friend's square
carries that post's like.

**An invite is a direct message.** A circle is open, so an invite grants
nothing and only has to arrive. A DM already arrives, with its push, the Chats
dot and its request flow, so the circle page's Invite (`openCommunityInvite`) is
`startDirectChat` then `sendMessage` with the circle's link. The thread draws
any circle link as the circle (`circleInMessage`, matched to triaonline.com or
the page's own host, and only for a circle the cache knows). "Already invited"
is read off your own messages in that DM. There is no table, no update kind and
no push change.
