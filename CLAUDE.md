# Tria — working notes for Claude

A social app for small circles of friends. Tagline "No algorithm, ad-free social." (Zoe, 2026-11-08; it was "Social media made local.")
Ethos: low-tech, non-addictive, anti-bloat. It promotes context (long posts read
well), not an infinite feed.

**Tria is an iOS app.** It is built out of vanilla HTML/CSS/JS with a tiny hash
router — **no framework, no build step** — bundled into a Capacitor 8 webview.
The same files also serve a website; that is a byproduct, not a target. See
[docs/shipping.md](docs/shipping.md).

**This file is the index, kept under 500 lines.** The detail of every feature
(Zoe's words, dates, names in the code, what was tried and taken out) lives in
the topic docs below. **Read the doc for what you're touching before changing
it**, and write new detail THERE, leaving at most a line or two here. When a
note supersedes an older one, edit the old one rather than stacking "history".

## Where things are

- `index.html` — shell, boot splash, fonts, the `?v=` asset stamps.
- `css/tokens.css` — design tokens. `css/app.css` — everything else.
- `js/store.js` — the data layer (in-memory cache of the whole world).
- `js/app.js` — the whole app: router, every view, modals, composer.
- `js/paper.js` — the paper colour maths (`TriaPaper`), shared with `gen-alt-icons.js`.
- `js/config.js` — Supabase URL + publishable key + VAPID key (safe to commit).
- `ios/` — the Capacitor app: `App/` (Swift, entitlements, Info.plist),
  `CapApp-SPM/` (CLI-managed), `verify-plugins.sh`.
- `games/<slug>/` — the minigames, each its own page with its sounds and fonts,
  played in a frame at `#/games/<slug>` ([docs/games.md](docs/games.md)).
- `admin/` — the admin dashboard, web only ([docs/admin.md](docs/admin.md)).
- `supabase/` — `schema.sql` (canonical) + additive migrations + `PUSH-SETUP.md`
  + `OAUTH-SETUP.md`. What is run and what isn't: [docs/migrations.md](docs/migrations.md).

## The loop

Change → `./bump.sh` → `./ios-sync.sh` → headless boot pass → simulator
screenshot → hand to Zoe (**she reviews on her phone, on the real build — there
is no live preview**) → commit and push to `main` **after** the iOS work.

## The topic docs

Each holds its sections newest first, word for word as they were written here.
The bullets below are what to know before you open it.

### [docs/posts.md](docs/posts.md) — posts, the composer, what a post holds

- **A post can hold more than one thing** (2026-12-12): attachments stack in
  the composer (`mixing()`), never on a Moment. The type is one word,
  `derivePostType` (plan, take, photo or clip, poll, song, link, else note), and
  only says where it's filed; what a post holds is read off its columns. Anything
  with `image` draws as a Frame. Needs `post-mix.sql` (`Store.postMixReady`).
- **Drafts** autosave 700ms after a change and on the way out ("Saved to
  drafts."), on the device first then the account (`drafts.sql`). Photos are
  their uploads; clips stay on the phone (`TriaClip.keep`/`prune`).
- **Pictures are their own files, no renderer**: three JPEGs per photo (2048,
  `.md` 1280, `.sm` 640), made natively in the app, uploaded as picked;
  `sizedSrc` picks. **Never bring Supabase's image renderer back.**
- **The camera roll** is the app's way in on iOS 17+ (Take a photo, All photos,
  Apple's picker set into the page); no photo permission is ever asked. Up to ten
  photos a carousel (`carousels-ten.sql`, six until).
- **The clip editor**: up to 30s from up to ten clips, stitched natively
  (`TriaClipPlugin.swift`); the web posts one clip with its window in the name.
- **Links** embed wherever they are (up to four tiles, `linkTileHtml`); only the
  app reads a page (`TriaPageReader`). Find is still a type. YouTube plays in its
  card through `embed/youtube.html` on the site (keep it live). Song links draw
  as a Music row. A circle's link draws as its card.
- **Takes on places** from Apple Maps (`TriaPlacesPlugin.swift`, no location
  permission), needs `place-takes.sql`.
- **A song plays its preview** natively, mixable, through the ringer switch; no
  Now Playing. Pausing one hushes all until the next foreground.
- **A note** is paragraphs; the quill makes it a poem (lines, blank line a
  stanza); bullets are `<ul>`. The push function's `plain()` must follow.
- **Repost inherits** the original's audience (a circle's post goes OUT to your
  friends); **a quote chooses** any audience. A private account's post is never
  reposted by others. Needs `repost-audience.sql`.
- **A private post wears a lock** (list audience or invite-only circle), one
  mark per Frames tile (`frameMarkHtml`: lock, else play, else trio).
- **Reply chains** (2026-12-12): `comments.parent_id`, drawn one level deep
  (`threadRows`), Reply in the meta line, a "Replying to" chip on the bar
  (`postBarReply`). Needs `comment-replies.sql` (`Store.commentRepliesReady`).
- **Comments and likes are sheets** over a feed on a phone; hold your own
  comment for Edit and Delete. **A link lands on its row** (`?c=`, `?m=`),
  washed in `--heart`. **An Updates row** is a face, a mark and a preview.

### [docs/likes-and-haptics.md](docs/likes-and-haptics.md) — likes, double taps, the feel

- Double tap a post's words (touch only) or its Frame to like; it only ever adds.
  The heart flies into the card's own heart (`flyHeart`, `FLY_LIFT` 210,
  `FLY_FALL` 290); single taps wait 200ms only where a like is possible.
- Haptics are Tria's own patterns in `TriaFeel` (Core Haptics): `sparkle`,
  `fly`, `twinkle`, Explore circles' `navFeel`. Plain taps go through prepared
  generators (`TriaSettings.tap`); a pick is the selection tick (`hapticPick`).
  **A buzz is only ever for something the person caused.**
- Every filled mark in `--heart` paints `--heart-ink`, the colour's gradient.

### [docs/profiles.md](docs/profiles.md) — profiles, charms, colour, first run, tips

- **Your home can be a pin** (2027-01-01, `{k:'home'}`, `wireHomePin`): live, from Pin in the Home maker; no SQL.
- **Edit profile and Share profile are two pills** (2026-12-31), a gear and a QR mark before their words; the ••• is top right. A friend's has Message and Share profile.
- **Fonts** (2026-12-24): a pill under Theme (`openFontSheet`, `paintFonts`), per device.
  Font rules name `--font-title` or `--font-body`, never a family; native is `TriaFace`,
  its scales equal by hand to tokens.css's `size-adjust`.
- **The CyberDefense charm** (2026-12-30): your best in waves, the number in its key (`cd:34`), following your best by itself
  (`syncCyberCharm`). Needs `cyber-charm.sql` (`Store.cyberCharmReady`), which replaces `animal-charms.sql`.
- **A Mini or Kin charm is alive on the held up face** (2026-12-30, `liveCharm`): the city's `?live` frame over
  the sticker; a tap waves or pets. **A Mini can't be your photo** since that day, one already worn stays.
- **Your Mini as a charm** (2026-12-19): a sticker charm, the bust (not
  the whole Mini), Mini City draws (`charmShot`); My Mini tile in Charms, Make it a charm in Share. Follows the Mini.
- **Mini City's animal charms** (2026-12-20): thirteen pixel charms (`PIX_ART`,
  `pixArt`), earned by tapping the animal in the city (`spot`, `foundAnimal`);
  need `animal-charms.sql` (`Store.animalCharmsReady`). The Mini charm is earned
  by the first Mini saved (`earnMiniCharm`).
- **No Santa hat charm** (2026-12-30): out of the app; the database still allows its key, never reuse it.
- **The held-up face** (2026-12-12): a tap on a profile's face or charm opens it
  on solid paper; Save someone's sticker charm, Share your own (DM or system sheet).
- **Charms**: six earned firsts plus sticker charms (up to fifty, files in your
  media folder), two worn (`users.charms`). Solid, in the WEARER's heart colour on
  a face (`#charm-inks`, `data-ink`), drawn once as a sprite (`<use>`).
- **A profile's types are tabs you swipe** (All, Frames, Takes, Reposts); the
  strip joins the header when stuck. **Pins are a grid.**
- **The paper wears a colour**: `js/paper.js` solves each neutral to its own
  luminance so contrast never changes. Others' profiles, circles and Moments wear
  THEIR paper. **A photo's colour is pinned** per device (`photoTone`); never write
  anything but a key, 'default', 'none' or null to `users.accent`.
- **The app icon comes in every accent** (`node gen-alt-icons.js`, rerun after
  redrawing the icon); My theme follows the profile by default.
- **Tips** are dotted cards in `--heart`, no button, one a page, by what they
  teach (`TIPS`, `tipHtml`). **A dotted card means a tip and nothing else.** All cleared 2026-12-31
  (`TIPS_V`), with Places and Make a Mini new; signed out (web), My Circle's pitch has the city's card.
- First run (`#/welcome`, `needsWelcome`), the new friend's stars, and your own
  profile's back when a link pushed you there (`selfPushed`).

### [docs/circles.md](docs/circles.md) — circles

- A circle is a feed for an interest at `#/c/<slug>`; its posts are an audience
  (`'community'`). **No chat.** Public circles' posts are readable by anyone;
  invite-only ones are members only (`community_invites`). An invite is a DM.
- **Explore circles** (`#/circles`, reached from the circles icon on My Circle's
  bar since 2026-12-31) is a field of glass orbs, each in its theme (2026-12-25, `setGel`), area by members, a
  pinch to zoom, a lens, a tap lifts one into THE STANDARD SHEET, a pull up opens
  it. **Navigation from the field goes through `goKept`** (WebKit's back swipe
  skips entries made without user activation).
- A circle has a theme (`circle-accent.sql`), favorites are a bookmark
  (`circle-favorites.sql`), the host can edit (the bar's gear, their bookmark in the •••), photo, take people out, delete.

### [docs/discover.md](docs/discover.md) — Discover

- **No Explore circles card since 2026-12-23** (the circles icon on My Circle's bar). **No Mini City card since 2026-12-20** (on My Circle since 2026-12-30): the pair is the daily
  alone. Before: **the pair**: the daily
  and the Mini City card at half width, the city card the live city (`?watch`,
  your Mini walking by itself), made once a page outside the repainted body so
  its frame never reloads; its last still shows at once and the walk resumes
  there (`keepWatch`). Then **the square**: two weeks
  of public posts, two a person, newest first, never ranked, with two rails of
  people on a fixed rhythm (never random). `Store.canReact` is THE rule for who
  may like, comment and vote.
- **The daily is one quote** (2026-12-24, `mountDailyStack`; its type is a post's and a quote's by their own classes, never sized, and each answer has a post's own row and double tap to like, 2026-12-29): the question, its answers as quote tiles in the
  feed's carousel, Add yours at each tile's foot (2026-12-31), and **a suggestion box as its face, ringed by the time left, that suggests one** (2026-12-31, `dailyBoxEl`, `openSuggestSheet`, `Store.dailySuggestReady`). The same
  stack is `#/daily/<slug>` and the sundial's sheet. It ends, it never loops.
- **Dailies people write** (2026-12-23): from 2027-01-01 every Friday's daily asks for the next one, typed
  over Add yours (`ASK_DAILY`, `dailyAskEl`); picked ones run, the rotation is the failsafe
  ([docs/data.md](docs/data.md)). Needs `daily-questions.sql` (`Store.dailyAskReady`).
- The bar is the filter, the search field (web, never glass) and Chats; trending
  tag chips under it. Search runs people, then circles, then posts.

### [docs/moments.md](docs/moments.md) — Moments

- A post flagged `moment` that lasts a day (enforced client side and by a
  restrictive policy), on the rail over My Circle and in no feed. One face per
  person, stacked; unseen wears the poster's ring. The viewer: tap to step,
  pull down to close, pull up to Reply (a DM), sideways a page drag. Nothing
  advances by itself. Photos and clips edge to edge with a folded caption.
- **The rail is you, then your people** (your face, a + on its bottom left, named Your moments with none up),
  in an 84 cell (2026-12-29, was 76); seen wears a thin grey ring.
- **Two live cards under it** (2026-12-30, were the rail's places), full width in the daily's carousel (`wireSwipeDeck`): Mini City, CyberDefense
  (`HOME_CARDS`, `liveFrame`); Circles is the bar's icon since 2026-12-31. A hold takes one off, Edit profile's Cards on My Circle puts it back (`cardsOff`).

### [docs/tab-bar-and-header.md](docs/tab-bar-and-header.md) — chrome and navigation

- The tab bar is a real `UITabBar` (`TriaChromeBar`): My Circle, Discover (a magnifier), +,
  Updates, Profile, solid when current, no labels. **The tab bar is on the tabs
  and nowhere else**; every other page goes back by its chevron.
- The header's material is CSS (`.topbar::before`) in the app too, native only
  draws the discs, title and wordmark. The header and its buttons leave on a read
  down on every route; profiles, chats and circles hold theirs (`holdsHeader`).
- **On an iPhone Duo the bar stands on its side** (2026-12-24): the page stops short
  of it (`clearSides`, `TriaSideStrip`, `html[data-side]`). A native bar sets `chromeZ`.
  **No sidebar since 2026-12-31**, drawer or Duo; Mini City alone runs under the strip (`bleeds`).
- Swipe between tabs (`TriaPager`, pictures only, the web view never moves),
  swipe a message to reply, the web nav,
  and 1.4's native chrome (renderer only; app.js owns the route).

### [docs/brand-and-polish.md](docs/brand-and-polish.md) — brand, light, refresh, THE BUTTON

- Tria's colour is one ramp, `--brand-start` #00c9ce to `--brand-end` #00cc9e;
  post types carry no colour; `--danger` is its own red.
- **THE LIGHT** (tokens.css) is one set of numbers for every wash and the refresh
  glow; turn the dial there, never in a rule.
- Refresh: the app's glow off the screen's edge (`TriaEdgeGlow`, `TriaPullSwell`);
  a notification opens its page at once; the New posts capsule; re-tapping a tab
  refreshes it.
- **Background App Refresh** (2026-12-29): one quiet pull while away (`TriaRefresh`,
  `triaRefreshBehind`), an hour apart at the soonest. Only a phone can test it.
- **THE BUTTON**: `.publish-fill` (a commit) and `.pill-quiet` (everything
  else); components own geometry only. **One 14px gutter** on every phone page
  (`--gutter`). Share profile is a QR sheet.

### [docs/admin.md](docs/admin.md) — triaonline.com/admin

- Web only, never bundled. Pages: Overview, Activity, Nudge, Community, Dailies,
  Dictionary. **Three chart styles, no more** (line, bars, heatmap). Admins and
  test accounts are left out of every number (`metrics.skip`). **The open ping is
  Tria's only usage tracking**; Community adds none, never a bio or pronouns.
- Nudge sends through the `nudge` Edge Function (deploy with `--no-verify-jwt`).

### [docs/games.md](docs/games.md) — CyberDefense and Triassic Park

- No Mini Games page, and no game rows in the sidebar since 2026-12-20 (the
  cards on My Circle are the ways in, live through each game's `?watch`, the city's Base too). **CyberDefense opens
  straight, no card, and is solo** since 2026-12-27 (two player was too buggy; its lockstep sits unused in the game's page). Triassic Park is a verbatim
  copy pulled by `./pull-triassicpark.sh`: **never hand edit the copy.**
- `game_runs` needs `minigames.sql`. The bridge is postMessage, origin-checked.

### [docs/mini-city.md](docs/mini-city.md) — Mini City

- **The city is live** (2027-01-02, `hereBeat`, `im_here`, `HERE`, `here-now.sql`, `Store.hereMissing`): a mutual friend is out on the street while
  on Tria, lights on is within the hour. Strangers walk too, on or not, to be met; **never say a stranger is on**. Only who, never when or what.
- **Nine hidden caches** (2027-01-02, `CACHES`, `openCache`): one in each part of the city and the Wilds, 10 coins, once, no SQL (each is a `place` in the ledger).
  Tria's three dots and a glint are the only tell. Never say how many are left, never change a `ref`.
- **The audit's rules** (2027-01-02): no answer is never "no home" or "no coins" (`due`, `coinsMissing`), nothing changes while a buy is on its way
  (`payHolds`), a new place wants a `lab` and a new animal its line in `ABOUT`. One sheet or tip at a time.
- **Flat, a section at a time** (2027-01-01, `SECTIONS`, `onSt`, `camIn`): one street seen from the front, eight sections (no Farms, no Red Rocks since 2027-01-02); walking off a
  side of the screen slides to the next, no load. A place is `at: [section, x]`. Replaces the isometric town and THE GRID.
- **The buildings, redrawn** (2027-01-01, `raise`, `FRONTS`): one big idea each and its name in `BOLD`, from one kit; **no sign floats over anything**. Keep a name's foot at 60 or higher.
- **The Void** (2027-01-01, `voidness`, `VOID_KIT`, `VBOTS`): CyberDefense's own ground, always dark, the last section, and the Base is in it
  as it is in the game. The bots are sculpted solids (`BOT_RIGS`), their walk goes by distance. Purple is the Base's, green Lithium, blue the servers', **red only ever a bot's**; the bots never come near a Mini.
- **Audited, use and looks** (2027-01-01): a name stands over what it names, a card never covers it (`liftForCard`), VoiceOver has buttons (`#here`),
  a pale name board is lit from behind, **never light letters on a pale board**, and anything drawn on the sea asks `seaEnd`.
- **For people 20 to 50** (2027-01-01, Zoe: "less kid options audience 20-50"): ask it of any new thing for a home; Kin things may be cute. Play, Music and Hobbies
  are three parts since that day. One part of a thing is your colour, the rest the block's inks; nothing wider than half its `w` less one. Lamps add, never swap (`hmMany`).
- **The design pieces** (2027-01-01): 140 more `GOODS`, after Eames, Wright and the rest, credited in `by` and **never named as they are sold**;
  an untouched home is only ever dealt from the first eleven looks (`DEALT`), so add looks on the end.
- **The Furniture Store** (2027-01-01, `SHOP`, `STOCK`, `takeGood`): walked like the street, a department a section, everything in `GOODS`
  in it by itself. Prices are coins (below); no stock, no sales, no timers.
- **Coins** (2027-01-01, `COIN`, `priceOf`, `pay`, `openCoinsSheet`, `coins.sql`, `Store.coinsReady`): earned by using Tria, walking the city and most of all
  bringing a friend; spent on homes, outfits and Kin. Try anything, pay at Done. **Never price who someone is, never pay for likes or streaks, never sell coins.** A new `GOODS` row prices itself.
- `games/triacity/`, Tria's own, edited in place. Voxel models traced from the front,
  lazily (`frontSteps`), sprites kept in IndexedDB keyed by a hash of the
  script: **a sprite is a pure function of the code, never bake the hour, the
  weather, a person or a colour into a model.** Seasons, weather (Open-Meteo for
  Salt Lake City) and the day lay over the art.
- **Mini Heights is you and your mutual friends, a storey each** (2027-01-01, `livedIn`, `settle`, `friend` from `cityInit`): as tall outside as inside, any height (`towerSteps`).
- Mini Heights (two homes deep since 2026-12-27, `HOME_D`, the front's windows carried round the east end, a glass lift with a moving car at each end, `drawLifts`); you are at the top, Room 1, your friends with a Mini below in signup order (2027-01-01, `livedIn`, `settle`),
  top down; a lit window means they were on Tria within the hour, in their colour.
- **Inside Mini Heights** (2026-12-31, `goInside`, `drawInside`): a tap on the tower (no card, 2027-01-01) or A at its door cuts it open, a home a storey, scrolled or
  run by its lift, after Tiny Tower with no timers or alerts. Straight on, only homes that are lived in. Furniture is a row in `GOODS`.
- **A tap on your own home is the Home maker** (2027-01-01, `askHome`, no card, no Share there). Write the dock's buttons with `lay`, never `innerHTML`: it keeps focus.
- **Full width** (2027-01-01, `homeSize`, `insidePX`, `hmSize`): the tower and the maker's stage run edge to edge on a phone. Across a home is `acrossOf` and `alongOf`, never by hand.
- **Drag and drop** (2027-01-01, `hmTake`, `hmCarry`, `hmDrop`, `hmSnap`): a thing follows your finger and only where it lands is clamped; hold a picture to drag it in, off the bottom takes it out.
- **The Home maker** (2027-01-01, `#homeMaker`, `hm*`): the third maker, from the house in the bar or a tap on your own home (no Decorate pill); walls, floor, windows, every thing and where it stands, kept in
  `home.room` (v2, no SQL). Untouched homes are dealt by id (`dealRoom`). **Nothing picked, a tap adds; a thing picked, the dock is its own and a tap swaps.** Keep those two states apart.
- **The balcony** (2027-01-01, `R.out`, `RAILS`, `DECKS`, `OVERS`, `yard: 1`, `at: 'rail'`): a quarter of a home, either end, **only if its person asks**,
  with a tab in the Home maker and 72 things of its own. Which side of the door a thing is on is only its `x`. Never paint anything in behind the railing: it is the real sky.
- **Mini Heights opens at your own door, and a quick swipe on the lift is home (up) or outside (down)** (2027-01-01, `goInside`, `liftLands`), by its way,
  never how far it got; a slow drag is any floor.
- **The pad and the button work in Mini Heights** (2027-01-02, THE PAD, INSIDE, `steer`, `stepLift`, `inTarget`): left and right walk you, up and down are the lift,
  the button uses what you are by, in a friend's home too. A new thing in `USES` wants its word (`VERB_HOW`, `VERB_OF`), or it says Look. Pin is in the Home maker's foot.
- **The way out is the lobby** (2027-01-01, `takeOutside`), Go out on the button there. Friends out now over the city (citizens with none), residents inside (the homes lived in).
- **The pixel face** (2027-01-02, `--font-pixel`, Micro 5): names and rooms, the name over a thing, coins. Only what is in the picture; anything read or pressed is Oxygen. Size it by `--fp`.
- **The name plates** (2027-01-01) (`drawInside`, `paintPlates`) are the tower's only, one size, no pills. A profile's pinned home (`?home`, `ONEHOME`) is just the apartment, no plate.
- **What moves in a home** (2027-01-01) is a row in `LIVES`, painted over the kept picture (`liveLayer`), never baked in; the makers' moves are `HM_FX` and `.pop`. None under Reduce Motion.
- **Everything in a home is used** (2027-01-01): a seat is a row in `SITS`, what a Mini does `USES` and `HOW`, a Kin `KIN_USES` and `KIN_HOW`; **a new thing wants its row**. Before you move a Mini yourself, `A.using = null` (they hop down).
- **You go in** (2027-01-01, `callOn`, `IN.call`): a hi, a pet, a treat or Play in a friend's home and your Mini walks in from the lift and does it, then goes back. It never holds you up; none under
  Reduce Motion. `sheetTop` and `.sheet-scrim--neighbour .sheet`'s height are kept equal by hand.
- **Saying hi opens a sheet with two tabs** (2027-01-01, `openNeighbourSheet`): their posts and your messages, swiped or tapped, the message bar only on the second. A sheet that `holds` lets menus open over it.
- **The suggestion box** (2026-12-31, `suggestO`) stands before the sundial and is the daily's face too: after changing it run `node gen-daily-box.js`.
- **Zoe's order** (2027-01-02): Shore, Town Square, Gallery Row, Main Street, Market, Commons, Airfield (the wilds are its far side, `LANDS`), Void. **Nothing in Mini City is italic**, nor a sheet's title.
- **The name in the bar drops a list of every place** (2027-01-01, `openTravel`, `travelTo`), sections with their places under them, read off `SECTIONS` and `PLACES`, a line glyph on a section only (`SPOT_ICO`, a new one wants its line);
  a tap sets you down at the door. Put somebody down somewhere with `setDown`.
- **No map** (2026-12-27, built and taken out that day); the city opens at its standard view and zooms out to one art pixel a device pixel (`NMIN` 1).
- **No Santa hat on Minis or Kin** (2026-12-28): its place in `HAT` is kept (`gone`, `keptIx`); new options only go on the end.
- **Fourteen barbershop cuts** (2026-12-28): Low taper to High top, on the end of `HAIR`, shown by `HAIR.order`; a fade is a line in `FADES`. Then the Braided pixie (`pixieBraid`) and ten classic cuts, Shaved to Pompadour (both 2026-12-31).
- **Sixteen facial hair choices** (2027-01-01, were five): on the end of `BEARD`, shown by `BEARD.order`; `LIP_HAIR` steps the mouth down.
- **Outfits** (2026-12-22): the Mini maker's hanger, up to twelve saved outfits on
  your home (`home.outfits`, `rackHtml`); needs `outfits.sql` (`Store.outfitsReady`).
  No Shuffle in either maker since the same day.
- **One palette** (2026-12-22): `PALETTE`, 42 in hue order, is every colour row in
  both makers after a part's own shades (`paletted`, `palRow`); not Skin or Metal.
  Mini lists only ever grow on the end (`.order` is the row, `.was` the old length).
- The Mini maker (fairness built in: a guessed Mini never guesses a disability
  or a faith, a fit never takes off what is someone's own). My Space is
  unreachable since 2026-12-12. The pad walks, one action button.
- Its interface is Tria's styles, not the games'. Homes need `tria-city.sql`.

### [docs/kin.md](docs/kin.md) — Kin, your Mini's companion

- **The Cuttlefish, the Squid and the Trilobite** (2027-01-01): `kinCuttle`, `kinSquid` (Aquatic, at their own `rad`), `dinoTrilo` (a Marine breed, asleep in a ball). A form's `room` is how much
  further off it settles. 73 species.
- **At home a Kin stays on the floor** (2027-01-01, `F.indoors`, `KIN_DEEP`): one line, never up the wall; Play is laps there (`kinLaps`), and what floats comes down to sleep (`F.low`).
- **Meeting its Mini, a Kin walks backwards before it** (2027-01-01, `kinGreet`): the same walk with `F.step` counted down, so no rig draws one. Home from the lift, you wave and pet it first (`petIt`).
- **What they wear, redrawn** (2026-12-31): one `kinWearAt` for every rig; round the neck is measured off the picture
  (`kinNeck`), the pictures are `KIN_PINS` in two sizes, a bow finds its spot clear of the eyes (`spot`).
- **The horse, redrawn** (2026-12-31): a long face, a neck, the mane in locks; facing you it stands (`HORSE`, `kinHorse*`, `kinLock`). The pony is the same, small.
- **The shadows are measured** (2026-12-30): `kinFoot` reads each off the Kin's own picture (feet, length, body); never a size by hand.
- **Asleep in a C** (2026-12-28): long-tailed sculpted Kin and the little lizards curl in an open half circle, never a ring (`dinoCurl`, `dinoCurls`).
- **The Goblin** (2026-12-28): Mythical, one breed, on its own upright rig (`goblinRig`, `goblinFace`, `goblinOn`); its second
  colour is its shorts, its ears wag. 71 species.
- **The Umbra** (2026-12-28) is Tria's own night creature, beside the Xeno: Lantern, Halo, Prowler, on its own rig
  (`umbraRig`), small and nearly all head, big lit eyes, a light. Nothing of a dinosaur in it: no snout, jaw, neck, claws or fins. 70 species.
- **The water Kin's finish** (2026-12-28): the same drawings, lit in the dinosaurs' five shades (`kinLit`), swimming in eight (`KIN_BEATS`). A finish, never a redesign.
  The bugs have it too (`kinBug`, a spider's walk `KIN_WALKS`); flat wings take only a breath of shade (`sheets`).
- **The Western, the Wyvern and the Xeno, sculpted** (2026-12-28): solids as the dinosaurs are (`drakeWing`, `xenoDome`, `myth`). Zoe loves the
  Western and Wyvern, leave them. **The Eastern and Sea stay as they were** (`kinLung`): sculpting them was tried and undone.
- **The birds, reptiles and amphibians** (2026-12-28): the same light, moves in eight (`kinEight`). Birds (`KIN_FLEDGED`) got feathers
  (`kinWing`, `kinPlumes`); the low ones are redrawn (`kinLowSide`, `kinLowFront`, `kinScutes`), and frogs leap (`kinLeapPose`).
- **The coats are placed, never noise** (2026-12-28): `kinMarks` is every four-legged Kin's coat but a big cat's, its marks in
  fractions of the head and body; eighteen new patterns. A new one is a branch there, a name and a species' `patterns`.
- **The dinosaurs, sculpted** (2026-12-28): all fourteen are solids traced a pixel at a time (`dinoSolid`, `dinoTrace`, `dinoPaint`),
  five shades, an eight-frame walk; a new one is a row in `DINO_SHAPE` and `DINO_SKULL`. Teeth only with the mouth open.
  Every open mouth is `dinoHead`'s (`gape`, `dinoThroat`, `dinoTeeth`): jaws open on air, never a filled slab.
- **Facing you, their legs stand apart** (2026-12-28): `apart` in `dinoThero` and `dinoFour`, measured on screen. Keep the gap on a new one.
- **The Parasaurolophus and the Pachycephalosaurus** (2026-12-28): Ornithischian breeds, a skull's `tube` (crest) and `dome`, the second colour.
- **The Therizinosaurus** (2026-12-28): a Theropod breed, back redrawn: `swan` (its neck), `down`, arm `scythe`; the feathers are the second colour.
- **The Spinosaurus** (2026-12-28): a Theropod breed, its sail and finned tail `dinoSail` (`mast`), the second colour.
- **Three more pterosaurs** (2026-12-28): Tupandactylus, Quetzalcoatlus, Tropeognathus, their crests a skull's `fins`.
- **The sea** (2026-12-28): Mosasaurus and Plesiosaurus (back, `dinoSwim`) and Anomalocaris (`dinoAnomalo`), Marine breeds, sculpted
  and always afloat, eight frames a stroke (`DINO_SWIM`).
- **The dinosaurs are five groups** (2026-12-28): Theropod, Sauropod, Ornithischian, Pterosaur, Marine; an animal
  is a breed of its group (`kinDino`, `kinds`), a kept one is moved by `KIN_MERGED`. 69 species.
  Four sauropods since that day (`dinoSpines`, `whip`).
- **Their rigs**: `dinoThero` (the Pteranodon and Archaeopteryx too, `dinoWing`, still `plan: 'bird'`) and `dinoFour`
  (`dinoFrill`, `dinoPlates`, `dinoSpines`, `dinoArmour`). The Ammonite is its own spiral (`kinAmmonite`).
- **The spiders** (redrawn 2026-12-27 to match the other bugs): Spider, nine kinds, its own rig (`kinSpiderFront`),
  a bee's size with the bugs' shared face (`kinEye`), eight one-pixel legs; no eyes of its own, no fangs.
  Only the jumpers leap (a form's `hop: 'leap'`, `kinHop`).
- **Small bodies, big heads** (2026-12-23): `kinChibi` is every four-legged Kin's
  proportions, in one place; turn it there, never form by form.
- **The cows, cuter** (2026-12-23): `kinCowFace`, and patches placed off the eyes
  (`kinCowPatches`), never noise.
- **The ears, redrawn** (2026-12-23): one `kinEar` for all, sized to the head and in place of the
  animal's own (`kinEarsOf`); tint ears by `G.earAt`, never by region. No Ears chip on a dinosaur.
- **No water orb** (2026-12-23): water Kin just float, in the edge every Kin wears, and
  wear a Bow or Flower (`kinFloat`). Never bring the orb back.
- **Whales and sharks** (2026-12-22): a form's `rad` is half its box (12 for the rest); Whale, Shark, the Dolphin and the Orca are drawn at
  their size off a profile (`kinBigSwim`, `KIN_SWIM`), never scaled up.
- **The big cats' coats, redrawn** (2026-12-22): each breed its own marks on the
  grown pixels (`kinCatCoat`, `KIN_ROSE`, `KIN_DOT`); the lion's mane is lobed
  locks (`kinCatMane`). No mark on the muzzle, belly, eyes, feet or mane.
- **The big animals in detail** (2026-12-22): big cats, bears, deer, elephants,
  cows and horses are drawn at their size (`kinFine`), not doubled by `kinGrown`:
  fine edges, a one-pixel face, their own marks (`KIN_FINE`, `kinFineCoat`).
- **The eyes, each animal's own** (2026-12-28): one `kinEye`, a kind and iris per animal or breed
  (`KIN_EYE_OF`, `KIN_EYE_ART`); a new one gets its line there. Dot shows as Natural. `dir` is out (-1 left, 1 right). A near-black coat
  (`KIN_DARK`) gets the same eye lit from inside (honey, gold for `kinGoldEyed`).
- **The dock** (2026-12-22): both makers' colour rows (`crHtml`), part chips and
  tab icons (`TAB_ICO`, `KM_TAB_ICO`) sit in the foot over Done; only the pane scrolls.
- **The makers, one grammar** (2026-12-20): Mini | Kin switch in the bar, part
  chips, a colour is a row of swatches that slides (2026-12-22, was a pill raising a
  sheet), every grid wraps,
  Kin pictures cut to what changes (`kmCrop`), Find an animal, hold to see before.
- **Built 2026-12-20** in the moodboard's chibi look (`KIN_EDGE` outline): every
  species on the list, 69 since the dinosaurs were grouped and the robots left, on eight rigs (`kinRigOf`: `spider`, `quad`, `biped`, `bird`,
  `low`, `crab`, `flutter`, and water Kin afloat on `float`), in
  field-guide families (`KIN_FAMILY_LIST`). Never "pet". **A Kin needs nothing** (no meter, no
  decay, no count), is never guessed, kept by NAME. Up to three saved and named (2026-12-22, was twelve),
  one out (`home.kin` `{v, out, list}`); the Kin maker (`openKinMaker`), a Kin
  charm (`useKinAsCharm`). Rigs are parametric on the city's `painter`, faces
  and wear shared (`kinFaceSide`, `kinWearAt`); birds fly to catch up. Needs `kin.sql`
  (`Store.kinReady`) to sync and be seen; `saveHome` names `kin` only once ready.
- **Grown, no young** (2026-12-21): no hatchlings, cubs or calves; the big animals
  draw at 1.5x (`KIN_GROWN`, `KIN_GROW_BY`); only the primates are still scaled.
- **Front by default** (2026-12-20, side on for an evening): a Kin at rest is
  `f-sit` (`kinRest`), it walks side on.
- **The Kin maker is five steps** (2026-12-20): Species, Breed, Body, Face,
  Extras (`KM_TABS`), a new Kin says Next through them (`kmNext`); one grid,
  four columns on the 14px gutter (`#kinMaker` `--km-cols`). Colours are one list.
- **A Kin is never hidden behind its Mini** (2026-12-20): `kinCover` measures it
  off the sprites each frame (`F.hid`), so a new body plan is covered for free;
  stopped it settles at `KIN_SPOTS`, walking it heels out (`F.heel`).
- **Mythical** (2026-12-20, was "Mini City's own"): Dragon, Xeno, Umbra, Goblin.
  **No Farmbot, no Microduck** (2026-12-28): a kept one is a Firefly or a Duck (`KIN_RENAMED`).
- **No label line over a group in the Kin maker** (2026-12-28): `kmGroup`'s `label` is only for VoiceOver.

### Elsewhere

- **Invites** (2027-01-01, `#/i/<code>`, `renderInvite`): a link or a typed code makes you friends as they join, [docs/social-links.md](docs/social-links.md) Stage 3.
- [docs/sign-in.md](docs/sign-in.md) — email, Apple (native), Google (browser
  sheet). A provider sign-in makes no profile row; `claim_profile` picks the
  handle. Never mint a provisional handle.
- [docs/migrations.md](docs/migrations.md) — what SQL is run, what isn't, what
  needs a redeploy.
- [docs/1.7.md](docs/1.7.md) — chats, activities and the public site. Who may
  message whom is in `supabase/add-chats.sql`; the message bar is the comment bar.
- [docs/native-chrome.md](docs/native-chrome.md) — 1.4's native UIKit chrome,
  the keyboard, the fields that hold a caret.
- [docs/shipping.md](docs/shipping.md) — bump, sync, gates, git, what the web is.
- [docs/ios-shell.md](docs/ios-shell.md) — Capacitor, the three shells, haptics,
  outbound links, push and APNs, UIScene, plugins in the binary, the app icon,
  the rating pop up (Apple's own, `reviewSoon`, never a home made one).
- [docs/data.md](docs/data.md) — Supabase, the cache and its write journal,
  audiences and the two interaction gates, friends, reposts, the post page,
  dailies, Discover, activity reminders, the guest list.
- [docs/design.md](docs/design.md) — the design system: glass, the band and
  reader accents, the toolbar, dials and menus, the composer, the wash, corners.
- [docs/navigation.md](docs/navigation.md) — no page transitions, scroll memory,
  spotlights, the back gesture.
- [docs/views.md](docs/views.md) — pull-to-refresh, why a row waits for its
  photo, launch and load (`sizedSrc`, `buildInSlices`, the kept world, `KEEP_V`).

## Rules that are load-bearing

- **Bump, then sync, every time a css/js/html file changes** — in the same turn,
  without being asked. The webview loads a bundled copy, so an unsynced change is
  silently absent from the app. Verify by grepping the bundle.
- **Never edit `www/` or `ios/App/App/public/`** — generated.
- **Run the headless boot pass** for any `app.js`/`store.js` change; `node
  --check` is not enough. A simulator run is a separate gate.
- **Nothing sits uncommitted.** The gitignored bundle is not a backup, and this
  repo has lost work that way twice.
- **Every cache write goes through `write()`** ([docs/data.md](docs/data.md)), or
  a refresh in flight silently eats it.
- **Every field is 16px or more**, a field you add at runtime too: iOS zooms the
  whole page into any input, textarea or contenteditable set smaller (the
  composer's tag box did at 0.86rem, 2026-10-23). Check computed sizes in WebKit.
- **Never read `Notification.permission` in app.js** — it throws in the app. Go
  through `Store.pushPermission()`.
- **No COUNT, anywhere** — not in `aps`, not on the nav, not on a native tab.
  What the rule refuses is a NUMBER: something that climbs while you are away
  and asks to be driven back to zero. A DOT is allowed, in two places since 1.8:
  the Chats tab (chats) and the Updates tab, and each is one: it cannot climb, there is nothing to be behind on, and it clears
  by looking. Zoe's call, 2026-09-09. See `updatesAreNew` in app.js and
  `setDots` in `TriaChromePlugin.swift`; the dot wears `--dot`, the reader's
  own colour.
  Mini City's coins are a balance, shown only in the city and its sheet, never on any of those.
- **Every control that awaits the network hands itself back on *every* path**,
  rejection included.
- **Ask all three shells, not one** — `nativeShell()` vs `installedShell()`, and
  CSS reads `html[data-shell]` rather than re-deriving it.
- **Verify before repeating that a migration is pending.** This file records
  intent; the dashboard holds the truth. Check read-only over PostgREST, calling
  an RPC with its REAL signature (a wrong one answers PGRST202 whether or not it
  exists). The pending list and the record of what was confirmed is
  [docs/migrations.md](docs/migrations.md). **The push function's folder is
  `push`, its deployed slug `swift-processor`**; a GET says nothing about which
  revision is live.
- **A feature not yet backed by its SQL hides itself** behind a `Store.*Ready`
  flag read off a probe. Keep that pattern for anything new.
- **The admin Dictionary (`admin/dictionary.js`) gets a new feature's entry in
  the same commit.** Its names are the ones to use with Zoe.
- **A "Needs a new binary" change** (new Swift, a plugin method) must degrade on
  an older binary: check with `nativeHas` and say what the old one does.
- **Things kept equal by hand** (change one, change the other): `letterHtml` in
  admin.js and the nudge function's `html()`; the brand hexes in the logo SVGs,
  gen-icons.js, the splash and `TriaEdgeGlow`; `DEEPER` in gen-alt-icons.js and
  `ICON_DEEPER` in app.js; Mini City's `.ld-word` and the boot splash's wordmark;
  the web fonts and their TTF copies (`oxygen-700-latin.ttf`,
  `instrument-serif-400i-latin.ttf`); `metrics.daily_season` and app.js's
  `SEASON`; `COIN_SVG` in app.js and `COIN_I` in Mini City; `ASK_FIRST_DAY` and `ASK_EVERY` in app.js and the 157 and 7 in
  `daily-questions.sql`.

## Copy style

User-facing copy uses commas and periods, **no em dashes** (code comments are
exempt). Voice is playful but not trying-too-hard. **A circle is a circle,
a place or a space, never a room** (Zoe, 2026-11-08). The tagline is "No
algorithm, ad-free social." Users only ever see "Discover", never "town square".

## Naming traps

- **In code a circle is a `community`** (`communities`, `Store.communities()`,
  `post.communityId`, `renderCommunity`, `.community-*`), because `circle`
  already means your mutual friends (the `'circle'` audience, My Circle). Every
  word on screen says circle and `c/<slug>`. Do not rename either side.
- **CyberDefense and Triassic Park are two separate games. Never mix them up**
  (Zoe: "you keep confusing cyberdefense with triassic park"). Mini City is a
  third; its base is the city's own copy of a look, not shared code.
- **Mini City is `triacity` in code** (slug, keys, `city_homes`), and Mini
  Heights is `tower`. On screen: Mini City, Mini Heights.
- **A Moment is a flag (`posts.moment`), not a type.** A post's type is one
  word picked by `derivePostType` and only says where it's filed.
- **Updates is the tab, Chats a bar button** on My Circle and Discover (the
  desktop sidebar keeps a Chats row).
- **A like is a heart and nothing else**; `likes.reaction` is dead but still there.

