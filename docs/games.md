# Mini Games: CyberDefense and Triassic Park

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## CyberDefense's lag, the sprite queue (2026-12-30)

Zoe: "cyberdefense is laggy." It was never the drawing or the simulation (under 1 ms a
frame with 37 pieces up). It was the background queue (`BAKE`, about 680 sprites after
Start): a sprite baked whole, up to 50 ms on a Mac, and one was forced through every 12
frames. **A bake is a generator now** (`voxelizeG`, `traceG`, `paintG`, `wreckVoxG`,
yielding once a row; `whole` runs one straight through), so `bakeSome` puts a sprite down
half done and picks it up next frame: `BAKE_MS` 4 at most in play, `BAKE_MIN` 1 always.
A sprite asked for by the board (`need`) jumps the queue even if it was waiting further
back, and `warm` bakes one dark and one spent heading of each head first, to stand in.
**A new job goes in as a generator, never a plain function.** Same maths, same pixels:
all 1,719 sprites hash the same as before. The draft in `Tria Minigames/` is older and
doesn't have this.

## Your best is a charm (2026-12-30)

The CyberDefense charm wears your high score and follows it
([docs/profiles.md](profiles.md)), so `game_runs` is read again, your own best
only (`Store.bestRun`).

## CyberDefense, live on a card (2026-12-30)

My Circle has a CyberDefense card ([docs/moments.md](moments.md)), and with the Base
in Mini City it is the way in. **The game's page has a `?watch` of its own**
(`WATCH`): a built Base (`WATCH_KIT`) holding waves 6 to 10 by itself, round and
round, mending and reprinting what falls. 30 frames a second, no sound, haptics, menu
or saves, and it says only `ready` and `live`. It keeps one picture
(`cyberdefense.watch`, `keepStill`), parks on `{tria: 'watch', on}`, and under Reduce
Motion it is a still picture.

## CyberDefense opens straight away (2026-12-27)

Zoe: "remove the card for cyber def just have it open the game." **A tap on its
place, or Play on the Base in Mini City, goes to `#/games/cyberdefense`**
(`goKept`), and the game's back steps back to where you were. The card
(`openGameSheet`, `.gx-*`) and its friends' bests (`Store.gameBoard`) are gone.
Your best on this phone is still handed to the game, and runs still save to
`game_runs`, shown nowhere. Every `openGameSheet` below is history.

## No two player CyberDefense (2026-12-27)

Zoe: "remove multiplayer cyberdef, its too buggy." **CyberDefense is solo.** Gone
from Tria: the sheet's Play with a friend and code field, the lobby, the invites
(`onGameInvite`, `games-inbox`), the rooms (`Store.openRoom`, `seatOf`,
`inviteToGame`) and their styles, all in git before this date. An old `?room=`
link plays alone. The board and Your best count solo runs only; the old `duo`
rows stay in `game_runs`, unread. **The game's own half is still in its page**
(`DUO`, `Net`, THE LOCKSTEP, `S.w[seat]`), reached only by `?duo=1`, which Tria
never sends: the solo run shares that simulation, so it was left alone. Every
line below about two players, rooms, seats and invites is history.

## CyberDefense back on the Moments rail (2026-12-27)

Zoe: "add cyberdefense to places." It has two ways in, its place on the rail and
the Base in Mini City, and both raise `openGameSheet`. It was off the rail from 2026-12-23 ("remove cyberdefense").

## No game rows in the sidebar (2026-12-20)

Zoe: "remove mini city and cyberdef from the leftsidemenu". The sidebar's
`.feed-side-game` rows and their click handling are gone; the Moments rail's
places (Mini City, CyberDefense) are the way in. `openGameSheet` stays, raised
from the rail. The sidebar paragraph in the 2026-11-28 section below is history.

## CyberDefense: Share your run (2026-12-15)

Zoe: "We also need to add a way to cleanly post high scores on cyberdefense". In
Tria (`EMBED`) a run that held a wave or more ends on a card with **Share your
run** under the footnotes (`#shareBtn`, a plain `.btn2` plate its own size; the
foot keeps Field guide and Again; `rulesCard` hides it). `gameOver` keeps
`endRun` (waves, best, whether it is a NEW best, Lithium, bots) and
`shotBoard()`, a copy of the screen as the Base falls, before the menu breaks it
into mosaic. Cosmetic only: it reads the screen canvas and nothing in `S`, so
the lockstep is untouched. A tap draws `runCard`: 1080 square, the game's night,
the board dimmed under it, night falling to the foot, a plate's cut corner frame
in `--ledge`, CYBERDEFENSE in `--user` and NEW BEST in `--data`, the waves big in
Michroma, the footnotes under, a JPEG. Out as `{cd: share, card, waves, best,
mode}`; Tria's `openRunShare` (on `sendPictureSheet`, rows first) is Post (the
composer holding the card through `pendingStill`, the run in words to start
the post: "A new best: 34 waves held in CyberDefense.", "… with <partner>." in
two), More ways to share, then friends to send it to as a DM. A guest is told
"Join Tria to share your run."

## Mini Games, CyberDefense for one or two, and Triassic Park (2026-11-28)

**Zoe: "Add minigames to the sidebar menu after explore circles, and add
Cyberdefense to Tria ... implement it cleanly into Tria with users accounts and
make it a 2-sides (top bottom) multiplay or solo player endless game. We need to
make sure for multiplay that two plays are both connected at the same time.
Create a minigames page like the circles page but in the style of cyberdefense
and triassic park."** Then: "hide triassic park for now".
**There is no Mini Games page since 2026-12-02** (Zoe: "remove the mini games
page, add Mini City and CyberDefense to the sidebar menu instead of the mini
games button"). The sidebar has a row per game after Explore circles
(`.feed-side-game`, `data-game`): **Mini City** (the `city` icon, two towers)
goes straight to `#/games/triacity`; **CyberDefense** (the `games` pad) raises
THE STANDARD SHEET (`openGameSheet`): the game, your best (this phone's
`localStorage` and the account's), friends' bests, **Play**, **Play with a
friend**, and a room code field. Triassic Park has no row (hidden) and plays
at its link. An old `#/games` lands on My Circle, and a game's back
(`leaveTo`) steps back to wherever you came in from, else My Circle. The
pixel field (`renderGames`, `gamesField`, its triad of plots and grounds),
`games/plots` and `gen-game-plots.mjs` are deleted (in git before this date);
the games' `?test`/`?dev` sprite hooks that fed it are still in their pages.
**TWO SEPARATE GAMES. Never mix them up** (Zoe, 2026-11-28: "you keep
confusing cyberdefense with triassic park. fix that problem now."):
- **CyberDefense** (`games/cyberdefense/`, slug `cyberdefense`): tower defense
  against waves of bots, endless, alone or two players, scored in waves held.
  It has ONE ground and NO worlds or environments. There is no "Campus": that
  was an internal name for its ground, now gone with the `ENV` / `?env=` switch
  and its Triassic skin (all removed the same day). Don't bring worlds back.
- **Triassic Park** (`games/triassicpark/`, slug `triassicpark`): a park
  builder through deep time on the real clock. Not scored, no runs, no board,
  no multiplayer (`park`). The ONLY thing it shares with CyberDefense is the
  Michroma font. There is no way from one
  into the other. It is the draft copied VERBATIM by `./pull-triassicpark.sh`;
  Tria adds its back chevrons and the bundled fonts from outside (`dressPark`),
  so never hand edit the copy: edit the draft in `Tria Minigames/TriassicPark`,
  pull, bump, sync. A park is kept on the phone (`triassicpark.park`).
  **Its buildings are solarpunk in the Frutiger Aero hand since 2026-11-28**
  (Zoe: "more futuristic frutiger aero solarpunk and more detailed and
  microanimations"): pearl pods and shells, aqua glass with a white shine,
  living roofs, solar glass, wind turbines (the windmill is one now), the
  basecamp at every level, each biome's station, the boat and the lighthouse,
  each two lamp frames by four phases of motion (`PH_N`).
Everything below about rooms, seats, the lockstep, wallets and `game_runs` is
CyberDefense only.
**The room's lobby and the page under a loading game are YOUR PAPER** (the
game fades up over it, `.is-loading`), the games themselves stay their night.
**Every game has a way out over its menu card** too
(`#ovBack`, `#triaOvBack`: the console, which holds the back, is hidden there).
**`#/games/<slug>` plays one** (`renderGame`): the game is its own page,
`games/cyberdefense/index.html`, in a same-origin frame over everything (no bar,
no tab bar; its console leads with its own back). **The draft is untouched in
`Tria Minigames/`** (untracked); the copy in `games/` is the one that ships.
**The bridge** is postMessage, origin-checked: `{tria: init | net | peer}` in,
`{cd: ready | net | haptic | over | exit}` out. Haptics map onto Tria's
(`GAME_HAPTIC`, small impacts thinned to one per 120ms); `over` writes the run.
**Two players** (`?room=CODE`, `&host=1` for the host): a Supabase Realtime room
(`Store.openRoom`, `game:cyberdefense:<code>`), PRESENCE for who is in it and
BROADCAST for moves (`net`) and the room (`ctl`: the host's `go` with the seed,
said again each second until the guest's game is heard). Nothing stored, no
migration. **Seats**: host 0 holds the BOTTOM half, the first other person 1 the
TOP (`Store.seatOf`, by first join time kept across a reconnect); a third is
told the room is full. **Start waits for two**, and from then **THE LOCKSTEP**
(in the game) keeps them together: both phones run the same seeded simulation
and trade only orders, played DELAY (2) turns of 200ms on, so a phone runs a
turn only with both players' orders for it; one out of reach (background,
signal, closed) and the other holds still under "Waiting for X"; a partner
absent from the room 45 seconds, or one who leaves, ends the run ("X left").
**Determinism is load-bearing**: every gameplay roll is `SR()` (seeded, its
state `S.rng` in S), Math.random and `rand()` are cosmetic only, the sim reads
no wall clock and no local UI (a Warden holds still for your card only alone;
its upgrade hold is `b.upAt` on the run's clock), and `simCalm()` (Reduce
Motion's effect on the sim) is off in two. **Verified**: 34 waves through two
Megapanzers and a Borer, bit for bit equal in Chromium and WebKit; a 20 turn
digest each HASH_EVERY turns, and on a mismatch the host's state wins (`pack`,
`restore`, a ~70KB JSON snapshot; the guest replays the turns it ran past it;
timers are closures, so a resynced run starts with none and `restore` reopens
what they would have). **Each player has a wallet** (`S.w[seat]`): a refinery
or Auger pays its builder, a wave held and a bounty pay both in full; you build,
scrap and upgrade only on your half and only your own pieces (`canPlace(…, who)`,
`mine`). Each half gets the same kit and one deep well. No speed button in two.
**Accounts**: `supabase/minigames.sql` (`game_runs`: game, mode solo or duo,
score = waves held, partner, detail; read by you and mutual friends, blocks
excepted; folded into schema.sql) is **NOT run** as of 2026-11-28; until it is,
`Store.gamesReady` is false, runs aren't saved and the board is empty. **Invites**:
each session listens on `games-inbox:<user id>`; the room's friend list asks one
in (`Store.inviteToGame`, REST `httpSend`, never joining their inbox); the card
(`onGameInvite`, `.game-invite`) shows only from a mutual friend, only fresh (5
min), never over a game. **Native**: `TriaViewController` claims both screen
edges on `/games/` (`inGame`), so a drag from the edge never walks out of a run.
**Needs a new binary** for that; older ones keep the back swipe there. The
status bar isn't restyled over the dark pages (Tria has no API for it).
`ios-sync.sh` copies `games/`. Headless: `?test` on Tria's address passes the
game its handle (`window.__cd`).
