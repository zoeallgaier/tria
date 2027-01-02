/* ── Store ─────────────────────────────────────────────────────────────────
   The single source of truth at runtime, now backed by Supabase.

   The whole shared world is loaded once at boot (Store.init → loadWorld) into
   an in-memory cache shaped exactly like the old localStorage state, so every
   READ stays synchronous and the views don't change. WRITES became async
   network calls that update the cache on success. This object is still the seam
   the views talk to — they just no longer know (or care) where the data lives.
   Schema + security rules: see supabase/schema.sql. */

// The app's "now" — shared by niceDate's relative-date baseline. Real posts
// carry real timestamps from the server; every timestamp resolves to a calendar
// day in US Mountain time, so "today" flips at midnight in Denver, not UTC.
//
// ONE formatter, made once. toLocaleDateString with a timeZone builds a fresh
// Intl formatter on every call, and this runs for every post and comment each
// time the world loads: measured (2026-09-25) at 203ms of a profile's first
// paint at a quarter CPU, the single biggest thing between the data landing and
// anything drawing. A reused formatter answers identically (checked over ten
// thousand timestamps, both daylight-saving edges and Denver's midnight) and
// about fifty times faster. en-CA is what makes it YYYY-MM-DD.
const MT_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit',
});
const dayMT = (t) => MT_DAY.format(new Date(t));
const TODAY = dayMT(Date.now());

// Password-recovery landing, captured before anything else touches the URL.
// createClient() below (detectSessionInUrl, on by default) consumes the token
// from the hash and strips it *synchronously*, as part of construction — so this
// has to run before that call, not after, or the hash is already gone by the time
// we look. See the longer comment at `recovering` inside Store for why this can't
// just be an event listener either.
const cameFromRecoveryLink = /type=recovery/.test(location.hash);

const Store = (() => {
  const { url, key } = window.TRIA_CONFIG;
  const sb = window.supabase.createClient(url, key);

  // Password-recovery landing. When someone clicks the reset link in their email,
  // supabase-js consumes the token from the URL (above) and, a beat later, fires
  // PASSWORD_RECOVERY async. That's too late to gate init()'s first hydrate on —
  // init() calls getSession() and would see the recovery session as a normal login
  // before the event ever fires, dropping them straight into the app. So we gate on
  // cameFromRecoveryLink (captured synchronously above) instead; the PASSWORD_RECOVERY
  // event below just re-confirms it and re-triggers the route.
  let recovering = cameFromRecoveryLink;
  const recoveryHandlers = [];
  sb.auth.onAuthStateChange((event) => {
    if (event !== 'PASSWORD_RECOVERY') return;
    recovering = true;
    recoveryHandlers.forEach(fn => { try { fn(); } catch { /* view will re-route */ } });
  });
  const isRecovering = () => recovering;
  const onRecovery = (fn) => { recoveryHandlers.push(fn); };

  // In-memory mirror of the shared world, shaped like the old save file:
  //   users: [{id, username, name, bio, avatar?, accent?, pronouns?}]
  //   posts: [{id, author(username), type, date, tags, title?, url?, note?, image?, _ts}]
  //   comments: [{id, postId, author(username), text, date}]
  //   commentLikes: [{commentId, user(username), _ts}] — RLS-filtered like likes
  //   commentLikesReady: whether add-comment-likes.sql has run (the table answered)
  //   likes: [{postId, user(username), _ts}]
  //   songsReady: whether add-song-posts.sql has run (posts.song answered)
  //   momentsReady: whether add-moments.sql has run (posts.moment answered)
  //   friends: symmetric adjacency map keyed by username
  //   friendCounts: how many mutual ties each username actually has (see friendCount)
  //   edgeTs: when each directed edge was made, keyed "adder\nadded" (see below)
  //   declines: usernames whose request I turned down (durably — see declineRequest)
  //   session: the signed-in username, or null
  //   chats / chatMembers / messages / messageHearts: see "Chats" below
  //   chatsReady: whether add-chats.sql has run (the tables answered)
  //   communities: [{id, slug, name, about, owner(username), _ts}] — a CIRCLE in
  //     the app (the room at /c/<slug>); see "Circles" below for the naming
  //   communityMembers: [{communityId, user(username), _ts}]
  //   communitiesReady: whether add-circles.sql has run (the table answered)
  //   communityToolsReady: whether circle-photo-delete.sql has run (a circle's
  //     photo and its host's Delete)
  //   communityInvites: [{communityId, user(username), by(username)}] — mine, and
  //     those of circles I am in (circle-privacy.sql)
  //   communityPrivacyReady: whether circle-privacy.sql has run (invite only)
  //   communityAccentReady: whether circle-accent.sql has run (a circle's theme)
  const empty = () => ({ session: null, users: [], posts: [], comments: [], likes: [], songsReady: false, momentsReady: false, takesReady: false, commentLikes: [], commentLikesReady: false, headcount: [], pollVotes: [], friends: {}, friendCounts: {}, edgeTs: {}, declines: [], audience: [], blocks: [],
                         chats: [], chatMembers: [], messages: [], messageHearts: [], chatsReady: false, activityChats: [],
                         communities: [], communityMembers: [], communitiesReady: false,
                         communityToolsReady: false, communityInvites: [], communityPrivacyReady: false,
                         communityAccentReady: false, favCircles: [], favCirclesReady: false,
                         askedDailies: [], dailyAskReady: false, dailySuggestReady: false });
  let state = empty();

  /* ── A write that lands mid-load ────────────────────────────────────────────
     loadWorld REPLACES every table wholesale, with rows from reads that were
     issued before it resolved. So a write made while a pull is in the air is
     overwritten by data that predates it: you comment, the comment saves, the
     refresh that was already in flight lands, and your comment is gone from the
     cache while sitting safely in the database. Nothing errors, and refresh()
     compares the world to how it looked BEFORE both, so it reports "nothing
     changed" and nothing repaints either — the comment stays on screen until
     something else rebuilds that card, and then it quietly isn't there. Same
     for a new post, a like, an RSVP, a vote, a name change. It is intermittent
     because it needs a load in flight, and loads are silent: the app pulls the
     world every time it comes back to the foreground, which is exactly what
     picking a photo, answering a push or taking a call does.

     So every cache write goes through `write()`, which records what it did for
     as long as any load is in flight, and loadWorld REPLAYS those writes on top
     of the world it just fetched — anything written while we were waiting is
     newer than anything we read. Replay is safe because every write is
     idempotent: removals are filters, and additions go through `upsert`, which
     replaces the row of the same identity rather than appending a second. That
     matters because the read may or may not have caught the new row (its
     snapshot is taken when the statement starts, not when the request was made),
     and both outcomes have to end the same way.

         EVERY CACHE WRITE GOES THROUGH write(). Assign to state.<table>
         directly only inside loadWorld, which IS the load.

     `worldGen` is the other half: signing out replaces the whole world, so a
     load still in the air has to be dropped on arrival rather than repopulating
     the app of someone who just left. */
  let loadsInFlight = 0;
  let worldGen = 0;
  let pendingWrites = [];
  // Whether the last readWorld got a real answer out of the users table (see
  // readWorld and hydrate). Not part of the world, so clearWorld leaves it.
  let usersFresh = false;
  // A face this device just cropped, by the URL it was uploaded to. The crop IS
  // the picture, so a face drawn after the upload lands keeps drawing the bytes
  // already on screen instead of fetching the same photo back from the server
  // (a new circle's face blanked and loaded twice, under its own celebration).
  // This session only; a cold launch fetches as ever.
  const localFaces = new Map();
  const localFace = (url) => (url && localFaces.get(url)) || null;
  function write(key, fn) {
    state[key] = fn(state[key]);
    if (loadsInFlight) pendingWrites.push([key, fn]);
  }
  // The add half of every write: replace the row with this identity, or append.
  const upsert = (rows, row, same) => {
    const i = rows.findIndex(same);
    if (i < 0) return rows.concat([row]);
    const out = rows.slice();
    out[i] = row;
    return out;
  };
  // Throw the world away (sign-out, account deletion). Any load in flight is
  // answering a question that no longer has an asker.
  function clearWorld() {
    stopLive();
    gamesLive = null;
    localFaces.clear();
    worldGen++;
    pendingWrites = [];
    state = empty();
    peekSince = '';
    repostRules = null;
  }

  // ── Row → view-shape mappers ───────────────────────────────────────────────
  const dateOf = (ts) => (ts ? dayMT(ts) : TODAY);
  const idOf = (username) => (state.users.find(u => u.username === username) || {}).id || null;

  // The profile colour, mirrored per-device so a pick sticks on a DB that hasn't
  // run profile-accent.sql yet — same belt-and-braces as declines and blocks. It
  // carries its OWN owner id rather than being keyed by the session, because
  // mapUser runs inside loadWorld and `state.session` isn't set until that
  // resolves; an id in the payload needs no ordering to be correct.
  let accentMirror;                                  // undefined = not read yet
  function localAccent() {
    if (accentMirror === undefined) {
      try { accentMirror = JSON.parse(localStorage.getItem('tria:accent') || 'null'); }
      catch { accentMirror = null; }
    }
    return accentMirror;
  }
  function setLocalAccent(id, accent) {
    accentMirror = accent ? { id, accent } : null;
    try {
      if (accentMirror) localStorage.setItem('tria:accent', JSON.stringify(accentMirror));
      else localStorage.removeItem('tria:accent');
    } catch { /* private mode */ }
  }

  /* A self-reported status USED to stop being true after seven days, and it
     doesn't any more (Zoe, 2026-10-22, with circles: "remove the week long
     limit on songs"). Posting a song IS having it on repeat since 1.8, and the
     rail it feeds lost its week the same day, so a status that expired would
     leave a profile's song pin blank while Discover still showed the song.
     It stands until you change it now. add-listening-to.sql argued for the
     clock; this is that argument losing to the rail.

     Applied HERE, in the mapper, rather than at each render site: `.listening`
     then means "what to show", not "what's in the row". A row with no `at` is
     still dropped rather than trusted — every write stamps one, so its absence
     means malformed. */
  /* A song can carry a link PER SERVICE (`apple`, `spotify`, `youtube`),
     because the reader who taps it is not the reader who set it and they may
     not be on the same one. Rows written on the day the feature shipped carry a
     single `url` instead, so it is sorted into the service it belongs to on the
     way past and every reader downstream sees one shape. Nothing is rewritten
     in the database for this: a jsonb column tolerates both, and a read-time
     fold is cheaper and safer than a migration over a column that expires
     anyway. */
  function freshSong(v) {
    if (!v || typeof v !== 'object' || !v.title) return null;
    const at = Date.parse(v.at || '');
    if (!Number.isFinite(at)) return null;
    if (v.url && !v.apple && !v.spotify) {
      const key = /^https:\/\/music\.apple\.com\//i.test(v.url) ? 'apple'
        : /^https:\/\/open\.spotify\.com\//i.test(v.url) ? 'spotify' : '';
      if (key) return { ...v, [key]: v.url };
    }
    return v;
  }

  /* ── Pins ───────────────────────────────────────────────────────────────────
     Up to three cards a person holds above their own wall: a post they wrote,
     or a song. Read whole, written whole, ordered by the array itself (see
     add-pins.sql for why this is a column and not a table).

     VALIDATED ON THE WAY IN, because a jsonb column takes whatever was last
     written to it and the readers downstream index into it without asking
     twice. A malformed entry is DROPPED rather than repaired: a pin that can't
     say what it points at isn't a pin, and the owner's next write cleans the
     row. The cap is applied here as well as in the database, so a row written
     before the check constraint existed still draws three.

     A SONG PIN CARRIES NO SONG. It is `{k:'song'}` and nothing else: a pointer at
     `listening_to`, which is the one place a song lives. It was a copy of the
     track for about a day, and the copy was the mistake — two songs to keep in
     step, two places to change one, and a card on your profile that could go on
     saying "Midnight City" a month after the rail had moved on. Now the pin is a
     WINDOW on the status: change your song and the card changes, let it expire
     and the card goes with it, unpin it and the song stays in the rail. One
     entry at most, because a second window on the same thing shows the same
     thing. */
  const PIN_MAX = 4;
  let hasPinsColumn = false;
  // Whether add-charms.sql has run, by the same `in` test as hasPinsColumn: a
  // column that doesn't exist is omitted, an empty one is []. Until it is, no
  // charm shows anywhere (Store.charmsReady), the songsReady rule.
  let hasCharmsColumn = false;
  // ('santa' left on 2026-12-30: the database still allows it, and a face wearing it shows without it.)
  const CHARM_KEYS = ['word', 'mutual', 'joined', 'founder', 'sunny', 'repeat', 'bat',
    // Mini City's animals (animal-charms.sql, 2026-12-20)
    'fox', 'rabbit', 'reindeer', 'mallard', 'magpie', 'heron', 'dolphin', 'orca', 'humpback', 'gull', 'hawk', 'goose', 'starling'];
  // A sticker charm is 'i:' and the path of a PNG in the wearer's OWN media
  // folder (add-charms.sql checks the same), never a URL: a free URL would
  // have every viewer's device fetch from wherever its wearer liked.
  const isSticker = (k, uid) => typeof k === 'string' && !!uid &&
    k.startsWith(`i:${uid}/sticker-`) && /^i:[0-9a-f-]{36}\/sticker-\d+\.png$/.test(k);
  // The CyberDefense charm's key carries its score, 'cd:34' for 34 waves held
  // (cyber-charm.sql, 2026-12-30).
  const isScoreCharm = (k) => typeof k === 'string' && /^cd:[1-9]\d{0,5}$/.test(k);
  const isCharm = (k, uid) => CHARM_KEYS.includes(k) || isScoreCharm(k) || isSticker(k, uid);
  function pinsFrom(v) {
    if (!Array.isArray(v)) return [];
    const out = [];
    let song = false, home = false;
    for (const e of v) {
      if (!e || typeof e !== 'object') continue;
      if (e.k === 'post' && typeof e.id === 'string' && e.id) out.push({ k: 'post', id: e.id });
      else if (e.k === 'song' && !song) { song = true; out.push({ k: 'song' }); }
      // Their home in Mini Heights (2027-01-01): a window on `city_homes`, never a copy.
      else if (e.k === 'home' && !home) { home = true; out.push({ k: 'home' }); }
      if (out.length === PIN_MAX) break;
    }
    return out;
  }

  function mapUser(u) {
    // `private` gates whether outsiders (non-friends) can see this person's posts.
    // Defaults true where the column isn't there yet (pre-migration DB) so a fresh
    // deploy errs toward closed, not open.
    const o = { id: u.id, username: u.username, name: u.name, bio: u.bio || '',
                private: u.private !== false };
    if (u.avatar) o.avatar = u.avatar;
    if (u.pronouns) o.pronouns = u.pronouns;
    // When the account was made: the first run (needsWelcome in app.js) is
    // only offered to an account a few days old.
    if (u.created_at) o.joined = u.created_at;
    // The song, if it's still true. Absent on a DB that hasn't run
    // add-listening-to.sql — PostgREST omits a column that doesn't exist, so
    // the whole feature simply isn't there rather than erroring.
    const song = freshSong(u.listening_to);
    if (song) o.listening = song;
    // Pinned cards, in order. Absent on a DB that hasn't run add-pins.sql —
    // PostgREST omits a column that doesn't exist, so `pinned` is undefined,
    // pinsFrom answers [] and the whole feature simply isn't there.
    //
    // `'pinned' in u` is exactly "has this DB run the migration?", the same test
    // `accent` makes below and for the same reason: PostgREST returns an
    // existing-but-null column as a null KEY and omits a missing one entirely.
    // setListeningTo needs the answer, because it writes both columns in ONE
    // statement and naming a column that isn't there would fail the whole
    // update — taking the song with it, on a DB where the song works fine.
    if ('pinned' in u) hasPinsColumn = true;
    const pins = pinsFrom(u.pinned);
    if (pins.length) o.pins = pins;
    // Accent: the slug of a chosen palette colour, 'default' for Tria's own
    // brand ramp, 'none' for deliberately off (monochrome), or absent for
    // "sample it from my photo", which is still what a new account gets.
    //
    // The column is plain text with no check constraint, which is why adding
    // 'default' needed no migration — a value the DB has never seen writes and
    // reads like any other, and an older client meeting one falls through to
    // the photo, i.e. to the same brand ramp 'default' asks for.
    //
    // The test is `in`, not truthiness, and the difference is the whole fallback.
    // PostgREST returns an existing-but-null column as a null KEY and omits a
    // column that doesn't exist at all, so `'accent' in u` is exactly "has this
    // DB run the migration?". Consulting the device mirror on a null would make
    // "from my photo" unpickable on a migrated DB: clearing the choice writes
    // null, and the mirror would keep handing the old colour straight back.
    // Charms worn on the photo, at most two, unknown keys dropped (a newer
    // client's seventh charm reads as nothing here rather than a blank).
    if ('charms' in u) {
      hasCharmsColumn = true;
      const worn = (u.charms || []).filter(k => isCharm(k, u.id)).slice(0, 2);
      if (worn.length) o.charms = worn;
    }
    if ('accent' in u) { if (u.accent) o.accent = u.accent; }
    else {
      const mine = localAccent();
      if (mine && mine.id === u.id) o.accent = mine.accent;
    }
    return o;
  }
  function mapPost(p, nameById) {
    const o = {
      id: p.id, author: nameById.get(p.author), type: p.type,
      date: dateOf(p.created_at), _ts: p.created_at, tags: p.tags || [],
    };
    if (p.title)    o.title = p.title;
    if (p.url)      o.url = p.url;
    if (p.note)     o.note = p.note;
    if (p.image)    o.image = p.image;
    if (p.tint)     o.tint = p.tint;   // photo/poster's average colour → colour-up in the feed
    // A carousel's whole set, cover first. Only a real set (two or more) makes it
    // onto the post, so `post.images` present always means "draw a deck".
    if (Array.isArray(p.images) && p.images.length > 1) {
      o.images = p.images;
      if (Array.isArray(p.tints)) o.tints = p.tints;
    }
    if (p.poster)   o.poster = p.poster;   // first-frame still for a video Frame
    if (p.location) o.location = p.location;
    if (p.poll)     o.poll = p.poll;   // { q, options[] } for poll posts
    if (p.event_date) o.eventDate = p.event_date;
    if (p.event_time) o.eventTime = p.event_time;
    // A music post's track (add-song-posts.sql): the same shape as a listening
    // status, minus `at`, because a post does not expire the way a status does.
    if (p.song && typeof p.song === 'object' && p.song.title) o.song = p.song;
    // A Moment (add-moments.sql): an ordinary post that lasts a day, read on
    // the rail over My Circle and in no feed (see offFeed).
    if (p.moment) o.moment = true;
    // A Take's subject and its stars (add-takes.sql): { kind, title, year?, by?,
    // art?, link?, src?, id?, rating? }, rating in half stars, 1 to 10.
    if (p.take && typeof p.take === 'object' && p.take.title) o.take = p.take;
    // A repost points at the post it passes along. Absent on every other row, and
    // absent on ALL rows until reposts.sql has run — the client tolerates that the
    // same way it tolerates every other pending migration.
    if (p.repost_of) o.repostOf = p.repost_of;
    o.audience = p.audience || 'circle';   // 'circle' (all) or 'list' (hand-picked)
    // A post addressed to a circle (add-circles.sql): audience 'community', and
    // this names which one. The two always travel together.
    if (p.community_id) o.communityId = p.community_id;
    return o;
  }
  const mapComment = (row, nameById) => ({
    id: row.id, postId: row.post_id, author: nameById.get(row.author),
    text: row.body, image: row.image || null, date: dateOf(row.created_at), _ts: row.created_at,
    parentId: row.parent_id || null,
  });
  const nameMap = () => new Map(state.users.map(u => [u.id, u.username]));

  // ── Boot ───────────────────────────────────────────────────────────────────
  // Resolve any persisted session, then (if signed in) pull the whole world into
  // the cache. Called once before the first render. supabase-js persists the
  // session in localStorage, so a returning visitor stays logged in.
  // `guest`: with no session, read what a signed-out visitor may see anyway (the
  // public site, web only; app.js decides). RLS is what scopes it — the load is
  // the same load, answered by anon's policies (see supabase/public-site.sql).
  /* ── The last world, kept on the phone ─────────────────────────────────────
     A cold launch used to draw nothing until the whole world had come down the
     wire: a dozen paged reads, about a second and a half on a phone (measured
     2026-09-25), with only the splash to look at. So the App Store build keeps
     the last world it loaded, and a launch paints from THAT at once and loads
     the real one behind it, exactly as it always did; when the real one lands
     the app repaints whatever changed (whenFresh, and showWorld in app.js), the
     way a pull-to-refresh does.

     IT IS YOUR CIRCLE'S POSTS SITTING ON THE DEVICE, which is why it is the
     App Store build only (`keep`, nativeShell): the web can be somebody else's
     computer. It is in the app's own IndexedDB, stamped with the account it
     belongs to (a different sign-in ignores it and replaces it), and it is
     deleted on sign-out, on account deletion, and on any launch with no
     session. A password-reset launch never reads it.

     It can be a little old: whatever changed since the last load shows for a
     second and then moves, under the refresh ring, which is the app's word for
     "the world is being re-pulled". Writes made meanwhile are safe for the
     reason every write is (the journal in write()). It is saved after a load
     has settled, off the frames the paint is using, and never blocks anything:
     every failure here means only that the next launch waits like it used to. */
  const KEEP_KEY = 'world';
  const KEEP_V = 5;                    // bump when state's shape changes
  let keepOn = false;
  let fresh = Promise.resolve(false);  // true once a kept launch's real load changed anything
  const whenFresh = () => fresh;
  let keepDbP = null;
  const keepDb = () => keepDbP || (keepDbP = new Promise((ok, no) => {
    const r = indexedDB.open('tria-keep', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }).catch((err) => { keepDbP = null; throw err; }));
  const keepTx = (mode, fn) => keepDb().then(db => new Promise((ok, no) => {
    const q = fn(db.transaction('kv', mode).objectStore('kv'));
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  }));
  let keepTimer = 0;
  function keepWorld() {
    if (!keepOn || !state.session) return;
    clearTimeout(keepTimer);
    keepTimer = setTimeout(() => {
      if (!loadsInFlight) keepNow();               // a load mid-air saves when it lands
    }, 1500);
  }
  // The save itself, awaitable: a background refresh has to finish it before
  // iOS suspends the app again, and can't leave it to a timer.
  function keepNow() {
    clearTimeout(keepTimer);
    const uid = keepOn && state.session && idOf(state.session);
    if (!uid) return Promise.resolve();
    return keepTx('readwrite', s => s.put({ v: KEEP_V, uid, at: Date.now(), state }, KEEP_KEY))
      .catch(() => {});
  }
  function forgetWorld() {
    clearTimeout(keepTimer);
    if (typeof indexedDB === 'undefined') return;
    keepTx('readwrite', s => s.delete(KEEP_KEY)).catch(() => {});
  }
  async function keptWorld(uid) {
    if (typeof indexedDB === 'undefined') return null;
    try {
      const k = await keepTx('readonly', s => s.get(KEEP_KEY));
      return k && k.v === KEEP_V && k.uid === uid && k.state && k.state.session ? k : null;
    } catch { return null; }
  }

  async function init({ guest = false, keep = false } = {}) {
    keepOn = keep;
    // The OS permission read rides ALONGSIDE the world load, and boot waits for
    // it. It's a local bridge lookup with no network in it, so it costs nothing
    // next to loadWorld — and the first route paints the push UI synchronously,
    // which until now happened while the cache still said null. Null reads as
    // 'default', 'default' means "we have never asked", so a fully subscribed
    // reader got the "Stay in the loop" pre-prompt on Updates every single cold
    // launch, and nothing re-rendered when the real answer arrived behind it.
    const primed = pushPrime();
    probeCarouselMax();
    probeTakeKinds();
    probePostMix();
    probeAnimalCharms();
    probeCyberCharm();
    probeCommentReplies();
    try {
      const { data: { session } } = await sb.auth.getSession();
      // A recovery session getSession picked up from the reset link isn't a login —
      // hold it at the gate (set-new-password) instead of hydrating the world.
      if (recovering) return;
      // Somebody who was here last time: paint from their kept world now, and
      // let the real load run behind it (see "The last world" above).
      const kept = keepOn && session ? await keptWorld(session.user.id) : null;
      if (kept) {
        state = Object.assign(empty(), kept.state);
        const before = worldPrint();
        fresh = hydrate(session, guest)
          .then(() => worldPrint() !== before)
          .catch(() => false);
        return;
      }
      await hydrate(session, guest);
    } finally { await primed; }
  }

  /* ── The third state ────────────────────────────────────────────────────────
     An auth session with no public.users row: signed in to Supabase, not yet
     anybody in Tria. Apple and Google make one every time — they hand back an
     email, sometimes a name, and never an @handle, so handle_new_user writes no
     profile and there is nothing for state.session to be (see
     supabase/oauth-signin.sql). The app answers it with the handle screen
     (renderClaimHandle) and leaves it through claimProfile.

     It was always reachable — a trigger that half-ran, a row deleted by hand —
     and until now it was a login form shown to somebody already logged in, who
     could log in again as often as they liked and never get past it. */
  let needsProfile = null;   // {email, name} suggestions, or null
  const pendingProfile = () => needsProfile;

  // What we can fill the handle screen in with. Google sends a name and Apple
  // sends one exactly once, at the first authorisation, and only to the native
  // credential — never in the token — so `carry` is that one shot, passed
  // straight down from appleNative rather than read back off the user.
  function profileHint(user, carry) {
    const m = user.user_metadata || {};
    const name = String(
      (carry && carry.name) || m.full_name || m.name ||
      [m.given_name, m.family_name].filter(Boolean).join(' ') || ''
    ).trim().slice(0, 40);
    const email = String(user.email || (carry && carry.email) || '').trim();
    // A handle to offer, off the email's local part: the letters and digits of
    // it, lowercased, nothing else. Offered, not reserved. It is deliberately
    // NOT checked for availability here: a field that clears itself under the
    // person who has started typing in it is worse than a taken handle, which
    // claimProfile already names in a sentence they can act on.
    // Hide My Email's local part is Apple's random string, not the person's, so
    // it is no handle to offer.
    const relay = /@privaterelay\.appleid\.com$/i.test(email);
    const guess = relay ? '' : email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
    return { email, name, username: /^[a-z0-9_]{2,20}$/.test(guess) ? guess : '' };
  }

  // Set state.session from an auth session and load (or clear) the world.
  async function hydrate(session, guest = false, carry = null) {
    if (!session) {
      needsProfile = null;
      clearWorld();
      forgetWorld();                   // nobody signed in: nobody's world stays
      if (guest) await loadWorld();
      return;
    }
    // Signing in over a guest's world: throw that one away first, so a public
    // read still in the air can't land on top of the account's.
    if (!state.session) clearWorld();
    await loadWorld();
    const me = state.users.find(u => u.id === session.user.id);
    state.session = me ? me.username : null;
    // No row of my own. Only call that a missing profile if this load actually
    // read the table — `usersFresh` is the difference between "you are new here"
    // and "the network dropped", and they look identical from the cache.
    needsProfile = me ? null : (usersFresh ? profileHint(session.user, carry) : null);
    startLive();
    keepWorld();
  }

  // Read a whole table, however big it is.
  //
  // PostgREST answers with at most the project's "max rows" (1000 out of the
  // box) and says NOTHING about the cut — no error, no flag, just a short array.
  // Asking in ascending order, as these reads do, that means you get the OLDEST
  // 1000 rows and the table appears to stop growing: every new comment lands in
  // the database, fires its push notification, and is never seen again. That is
  // exactly how comments vanished the day that table crossed 1000 rows, with no
  // deploy to blame — so no read here may assume one request is the whole table.
  //
  // So ask the count along with the first page: `count: 'exact'` is the total
  // past RLS, which makes "have we got it all?" a fact instead of a guess. A
  // short page can't answer it — a table of 300 and a cap of 300 look identical
  // — and guessing wrong truncates in silence, which is the whole bug. A table
  // under the cap still costs exactly one request; only a full one pays for more.
  //
  // The count is not free — PostgREST spells it `COUNT(*) OVER()` in the same
  // statement, so Postgres evaluates the RLS predicate against every row rather
  // than stopping when the page fills — and dropping it was tried, by paging
  // until a page came back short. Don't: without a total, "did the page fill?"
  // can only be answered by asking for another one, so EVERY table paid a second
  // round trip on every load. On a phone the round trip is the expensive part
  // and the count is not; the version that looked cheaper on the database made
  // the app slower to open. Keep the count.
  //
  // Paging is sound only under a TOTAL order: two rows tied on a timestamp could
  // otherwise straddle a page boundary, repeating one and losing the other. So
  // every table sorts by its key, not just by date.
  const PAGE = 1000;
  async function readAll(table, order) {
    const page = (from, size) =>
      order.reduce((q, col) => q.order(col, { ascending: true }),
                   sb.from(table).select('*', { count: 'exact' }))
           .range(from, from + size - 1);

    const first = await page(0, PAGE);
    if (first.error) return first;
    const rows = first.data || [];
    const total = first.count ?? rows.length;    // everything I'm allowed to see
    const size = rows.length;                    // what this project actually serves
    while (size && rows.length < total) {
      const next = await page(rows.length, size);
      if (next.error) return next;               // partial read → caller keeps its cache
      const got = next.data || [];
      if (!got.length) break;                    // count and rows disagree — don't spin
      rows.push(...got);
    }
    return { data: rows, error: null };
  }

  // Pull every profile / post / comment / friendship into the cache. Reads are
  // RLS-gated to signed-in users, so this only returns data once authenticated.
  async function loadWorld() {
    // Where this load stands relative to everything else (see write() above):
    // which world it was asked for, and where the journal was when it started.
    const gen = worldGen;
    const mark = pendingWrites.length;
    const no = ++loadNo;
    loadsInFlight++;
    try { await readWorld(gen, mark, no); }
    finally {
      loadsInFlight--;
      // A journal entry is only ever wanted by a load that's still waiting.
      if (!loadsInFlight) pendingWrites = [];
    }
  }

  // Loads are numbered as they start, so one that was suspended with the app and
  // lands late can't put its older world over a newer one (see refresh).
  let loadNo = 0;
  let landedNo = 0;
  async function readWorld(gen, mark, no) {
    const read = await Promise.all([
      readAll('users', ['created_at', 'id']),
      readAll('posts', ['created_at', 'id']),
      readAll('comments', ['created_at', 'id']),
      // RLS only hands back the like rows we're allowed to see: our own, plus
      // every like on our own posts. So the cache literally can't compute a count
      // for someone else's post — the rows aren't here.
      readAll('likes', ['created_at', 'post_id', 'user_id']),
      // The same fence one level down: my own comment likes, plus every like on
      // a comment I wrote. A missing table (add-comment-likes.sql not run) is
      // an answer here, not a blip; see commentLikesReady below.
      readAll('comment_likes', ['created_at', 'comment_id', 'user_id']),
      // Whether a post can be a song yet (add-song-posts.sql). Asked until the
      // answer is yes, and then never again: a column that exists does not stop
      // existing, and a sign-out empties the world and asks anew.
      state.songsReady ? { data: [], error: null } : sb.from('posts').select('song').limit(1),
      // Whether a post can be a Moment yet (add-moments.sql). The same latch.
      state.momentsReady ? { data: [], error: null } : sb.from('posts').select('moment').limit(1),
      // Whether a post can be a Take yet (add-takes.sql). The same latch.
      state.takesReady ? { data: [], error: null } : sb.from('posts').select('take').limit(1),
      // Headcount is the opposite: who's in IS the point of an activity, so the
      // rows are readable by everyone (the table may not exist yet on an old DB —
      // loadWorld tolerates the error and leaves the list empty).
      readAll('headcount', ['created_at', 'post_id', 'user_id']),
      // Poll votes are public like headcount (who voted for what is the point),
      // one row per voter. Tolerates a pre-migration DB (no table yet → []).
      readAll('poll_votes', ['created_at', 'post_id', 'user_id']),
      readAll('friends', ['a', 'b']),
      // Requests I've turned down. RLS scopes these to me (nobody may learn they
      // were declined), so every row here is one I wrote. Tolerates a
      // pre-migration DB (no table → error, data null → []); app.js keeps a
      // localStorage mirror so a decline still sticks on this device meanwhile.
      readAll('friend_declines', ['decliner', 'declined']),
      // Audience allowlist for 'list' posts. RLS hands back only the rows we may
      // see: our own memberships + every row on posts we authored (enough to show
      // the author a "shared with N" count). Tolerates a pre-migration DB (→ []).
      readAll('post_audience', ['post_id', 'user_id']),
      // People I've blocked. RLS hands back only my own block rows (blocker =
      // me), so every row here is someone I blocked. Tolerates a pre-migration DB
      // (no blocks table yet → error, data null → []); the app keeps a localStorage
      // mirror so blocking still works before this migration is run.
      readAll('blocks', ['blocker', 'blocked']),
      // Chats, members, messages and hearts, as one group (see readChats).
      readChats(),
      // Circles and who is in them (add-circles.sql). A missing table is an
      // answer (communitiesReady), the same one-way reading as chatsReady. Anon
      // reads the circles and none of the rosters, which is the public site's
      // whole share of them.
      readAll('communities', ['created_at', 'id']),
      readAll('community_members', ['community_id', 'user_id']),
      // Whether a circle can wear a photo and be deleted by its host yet
      // (circle-photo-delete.sql). The songsReady latch, once more.
      state.communityToolsReady ? { data: [], error: null } : sb.from('communities').select('avatar').limit(1),
      // How many are in each circle, for a reader who can't see the rosters
      // (public-circle-counts.sql). Numbers only, never names.
      readCommunitySizes(),
      // Invites to invite-only circles (circle-privacy.sql): mine, and those of
      // the circles I am in. A missing table is the answer to whether a circle
      // can be invite only yet.
      readAll('community_invites', ['community_id', 'user_id']),
      // Whether a circle can wear a theme yet (circle-accent.sql). The same latch.
      state.communityAccentReady ? { data: [], error: null } : sb.from('communities').select('accent').limit(1),
      // My favorite circles (circle-favorites.sql), mine alone by RLS. A
      // missing table leaves the device's own list in charge.
      sb.auth.getSession().then(({ data }) => data && data.session
        ? readAll('community_favorites', ['community_id', 'user_id'])
        : null),
      // Dailies people wrote (daily-questions.sql): the ones that have run and
      // tomorrow's. A missing table is the answer to whether anyone is asked
      // for one yet. Who wrote it is only for someone signed in.
      sb.auth.getSession().then(({ data }) => sb.from('daily_questions')
        .select('slug, prompt, on_day' + (data && data.session ? ', user_id' : ''))
        .order('on_day', { ascending: false }).limit(1000)),
      // Whether a daily can be suggested yet (daily-suggest.sql): asked with
      // nothing in it, it files nothing. The same latch.
      sb.auth.getSession().then(({ data }) => !(data && data.session) ? null
        : state.dailySuggestReady ? { error: null } : sb.rpc('suggest_daily', { question: '' })),
    ]);
    // Signed out while this was in the air: the world it answers no longer has
    // an owner, so none of it may be written anywhere.
    if (gen !== worldGen || no < landedNo) return;
    landedNo = no;
    const [u, p, c, l, cl, sg, mo, tk, h, pv, f, fd, pa, bl, ch, cc, cm, ct, cs, ci, ca, cf, dq, ds] = read;
    // A read that FAILED must not read as "there's nothing there". This whole
    // load is a full replace, so one erroring table used to blank that table's
    // content everywhere — a live comment thread turning into an empty box, with
    // nothing said anywhere about why. Keep the last good copy instead, and put
    // the reason in the console.
    //
    // Note what this can and can't catch: a real error (offline, a dropped
    // table, a 400) arrives as `error` and is caught here. RLS refusing you is
    // NOT an error — Postgres answers a missing SELECT policy with zero rows and
    // a clean 200, which is indistinguishable from an empty table. Neither is a
    // truncated read: PostgREST's row cap also returns a clean 200, just with the
    // tail missing (readAll above pages past it). If content vanishes with no
    // warning below, suspect the fences and the ceiling, not the network.
    const core = (res, label, map, prev) => {
      if (!res.error) return (res.data || []).map(map);
      console.warn(`[tria] could not read ${label}, keeping the last good copy:`,
        res.error.message || res.error);
      return prev;
    };
    // Did THIS load actually see the users table? `core` keeps the last good
    // copy on an error, which is right for content and dangerous for identity:
    // hydrate reads "my row isn't here" as "this session has no profile yet"
    // and sends the person to the handle screen. On a dropped connection that
    // would meet a reader of two years with "pick a username". So the flag is
    // the fact the error swallows, and hydrate refuses to conclude without it.
    usersFresh = !u.error;
    state.users = core(u, 'users', mapUser, state.users);
    // Kept in state, not only the module flag, so a kept world paints its
    // charms on the first frame: the flag alone was false until the real load
    // landed, and a world that came back unchanged never repainted them.
    if (hasCharmsColumn) state.charmsReady = true;
    const nameById = nameMap();
    // A row whose author this reader can't see is a row nothing can draw. Signed
    // in that never happens; signed out it is every post by someone anon's users
    // policy doesn't reach (or all of them, on a database without that policy).
    state.posts = core(p, 'posts', row => mapPost(row, nameById), state.posts).filter(x => x.author);
    state.comments = core(c, 'comments', row => mapComment(row, nameById), state.comments).filter(x => x.author);
    state.likes = core(l, 'likes', row => ({
      postId: row.post_id, user: nameById.get(row.user_id),
      _ts: row.created_at,
    }), state.likes);
    // 42703 is Postgres saying the column isn't there: the migration hasn't run.
    // Anything else is a blip and changes nothing, so a flaky probe can't take
    // songs away mid-session.
    if (!sg.error) state.songsReady = true;
    else if (sg.error.code === '42703') state.songsReady = false;
    if (!mo.error) state.momentsReady = true;
    else if (mo.error.code === '42703') state.momentsReady = false;
    if (!tk.error) state.takesReady = true;
    else if (tk.error.code === '42703') state.takesReady = false;
    // Comment likes arrive in their own migration, so a MISSING table says the
    // hearts are not wired up yet, and the app draws none rather than a heart
    // that silently springs back on every tap. Any other error is a blip and
    // keeps the last good copy like everything above.
    if (isMissing(cl.error)) state.commentLikesReady = false;
    else {
      if (!cl.error) state.commentLikesReady = true;
      state.commentLikes = core(cl, 'comment likes', row => ({
        commentId: row.comment_id, user: nameById.get(row.user_id), _ts: row.created_at,
      }), state.commentLikes).filter(x => x.user);
    }
    // Guarded like the four above, and for the same reason: these tables exist
    // now, so an errored read here is a blip, not a pre-migration DB, and
    // blanking them empties every RSVP, every vote and every "shared with N" in
    // the app at once. On a DB that genuinely hasn't got the table the last good
    // copy is [] anyway, so tolerating the error still costs nothing.
    // `status` (going / maybe / cant) arrived with add-activity-chats.sql; a row
    // from before it, or a database without the column, is a yes.
    state.headcount = core(h, 'headcount', row => ({ postId: row.post_id, user: nameById.get(row.user_id), status: row.status || 'going', _ts: row.created_at }), state.headcount);
    state.pollVotes = core(pv, 'poll votes', row => ({ postId: row.post_id, user: nameById.get(row.user_id), choice: row.choice, _ts: row.created_at }), state.pollVotes);
    state.audience = core(pa, 'post audience', row => ({ postId: row.post_id, userId: row.user_id }), state.audience);
    // Directed "add" edges: a row (a, b) means a has added b. A friendship is
    // mutual only when both directions exist; a lone edge is a pending request.
    // The map keys each user to the people THEY have added (out-edges only).
    // Guarded like the rest: a failed edge read would otherwise empty everyone's
    // circle at once, which reads as "all my friends are gone" rather than as a
    // network blip.
    if (f.error) {
      console.warn('[tria] could not read friends, keeping the last good copy:',
        f.error.message || f.error);
    } else {
      const fr = {};
      const ts = {};
      const link = (a, b) => { (fr[a] || (fr[a] = [])).includes(b) || fr[a].push(b); };
      // The same graph a second time, on the raw ids, and the reason it exists
      // is the `continue` three lines below: an edge pointing at somebody this
      // reader can't NAME is an edge the adjacency map above cannot hold, and
      // dropping it silently undercounts. Signed in that never happens (the
      // users read is the whole table). Signed out it happens constantly, and a
      // friend count that shrinks when you sign out is a number the app is
      // getting wrong. So count the mutual pairs here, where nothing has been
      // dropped yet, and hand them to friendCount.
      const out = new Map();
      for (const row of f.data || []) {
        (out.get(row.a) || out.set(row.a, new Set()).get(row.a)).add(row.b);
      }
      const counts = {};
      for (const x of state.users) {
        const theirs = out.get(x.id);
        let n = 0;
        if (theirs) for (const other of theirs) if (out.get(other)?.has(x.id)) n++;
        counts[x.username] = n;
      }
      state.friendCounts = counts;
      for (const row of f.data || []) {
        const a = nameById.get(row.a), b = nameById.get(row.b);
        if (!a || !b) continue;
        link(a, b);
        // An edge's stamp is what turns "they added you" into an event that can
        // be filed and aged (see notifications). Undefined on a pre-migration DB,
        // and null on rows that predate friend-declines.sql — both read as "no
        // time", and an untimed edge is never announced.
        if (row.created_at) ts[edgeKey(a, b)] = row.created_at;
      }
      for (const x of state.users) fr[x.username] || (fr[x.username] = []);
      state.friends = fr;
      state.edgeTs = ts;
    }
    // People I turned down. Read-failure and empty are the same thing here (a
    // pre-migration DB has no table), and app.js's localStorage mirror is folded
    // in on top by declined() so the answer sticks either way.
    state.declines = (fd.data || []).map(row => nameById.get(row.declined)).filter(Boolean);
    // Usernames I've blocked (RLS already scoped these rows to me). Empty on a
    // pre-migration DB — the localStorage mirror in app.js covers that gap.
    state.blocks = (bl.data || []).map(row => nameById.get(row.blocked)).filter(Boolean);
    applyChats(ch, nameById);
    applyCommunities(cc, cm, nameById);
    applyCommunityInvites(ci, nameById);
    if (!ct.error) state.communityToolsReady = true;
    else if (ct.error.code === '42703' || isMissing(ct.error)) state.communityToolsReady = false;
    if (!ca.error) state.communityAccentReady = true;
    else if (ca.error.code === '42703' || isMissing(ca.error)) state.communityAccentReady = false;
    if (cf && !cf.error) {
      state.favCirclesReady = true;
      state.favCircles = (cf.data || []).map(row => String(row.community_id));
    } else if (cf && isMissing(cf.error)) state.favCirclesReady = false;
    if (!dq.error) {
      state.dailyAskReady = true;
      state.askedDailies = (dq.data || []).map(row => ({
        slug: row.slug, prompt: row.prompt, day: row.on_day, by: nameById.get(row.user_id) || null,
      }));
    } else if (isMissing(dq.error)) state.dailyAskReady = false;
    if (ds && !ds.error) state.dailySuggestReady = true;
    else if (ds && isMissing(ds.error)) state.dailySuggestReady = false;
    // A missing function reads as no counts, and the page draws none.
    state.communitySizes = new Map((cs && !cs.error && cs.data || [])
      .map(r => [r.community_id, Number(r.members) || 0]));

    // Everything written while we were waiting is newer than everything we just
    // read, so it goes back on top (see write()).
    for (const [key, fn] of pendingWrites.slice(mark)) state[key] = fn(state[key]);
    // Signed in before add-chats.sql ran, and it has run since: this is the
    // first pull that can open the channel.
    startLive();
    probeRepostRules();
  }

  // Re-pull the whole world on demand (nav re-taps, the app foregrounding).
  // Resolves true only when something actually changed, so callers can skip a
  // pointless re-render (and the animation replay that comes with it).
  const worldPrint = () => {
    const { session, ...world } = state;
    return JSON.stringify(world);
  };
  // One pull at a time. A tapped notification foregrounds the app, and the
  // foreground and the tap each ask for the world in the same breath: two dozen
  // reads, twice, for one answer. Whoever asks second shares the first's.
  //
  // But never an old one's. A pull still out when iOS suspends the app comes back
  // with dead sockets and can hang for a minute, and the open that followed used
  // to wait on it instead of asking for itself.
  const SHARE_MS = 10000;
  let refreshing = null;
  let refreshingAt = 0;
  function refresh() {
    if (!state.session) return Promise.resolve(false);
    if (refreshing && Date.now() - refreshingAt < SHARE_MS) return refreshing;
    refreshingAt = Date.now();
    const mine = pullWorld().finally(() => { if (refreshing === mine) refreshing = null; });
    refreshing = mine;
    return mine;
  }
  async function pullWorld() {
    const gen = worldGen;
    const before = worldPrint();
    try { await loadWorld(); } catch { return false; }   // offline — keep the cache
    // Signed out while we were pulling: the world emptying isn't a change worth
    // repainting a page that's already on its way to the gate.
    if (gen !== worldGen) return false;
    const changed = worldPrint() !== before;
    if (changed) keepWorld();
    return changed;
  }

  /* One post and its thread, on one round trip, for a page a notification has
     already opened. The world takes a second and a half; this is what the tap
     came for. Through write(), so a load in the air keeps it (see the journal).
     A bare repost whose original isn't cached yet, or a comment by somebody the
     cache hasn't met, waits for the world like everything else. */
  async function primePost(id) {
    if (!state.session) return false;
    const gen = worldGen;
    const before = threadPrint(id);
    let post, thread;
    try {
      [post, thread] = await Promise.all([
        sb.from('posts').select('*').eq('id', id).maybeSingle(),
        sb.from('comments').select('*').eq('post_id', id)
          .order('created_at', { ascending: true }).order('id', { ascending: true }),
      ]);
    } catch { return false; }
    if (gen !== worldGen || post.error || thread.error) return false;
    const names = nameMap();
    const row = post.data && mapPost(post.data, names);
    if (row && row.author) write('posts', ps => upsert(ps, row, x => x.id === row.id));
    const rows = (thread.data || []).map(c => mapComment(c, names)).filter(x => x.author);
    write('comments', cs => [...cs.filter(c => String(c.postId) !== String(id)), ...rows]);
    return threadPrint(id) !== before;
  }
  const threadPrint = (id) => JSON.stringify([
    state.posts.find(p => String(p.id) === String(id)) || null,
    state.comments.filter(c => String(c.postId) === String(id)),
  ]);

  /* Has anybody else posted since the newest post this cache holds? One row of
     one column, so it can be asked every minute a feed is open, and the whole
     world is only pulled when the answer is yes. RLS answers who may be read;
     whether it belongs in THIS feed is the feed's to say once the world is in.
     `peekSince` keeps a row the feed will never hold (a stranger's post in a
     public circle) from answering yes every time it's asked. */
  let peekSince = '';
  async function newerPosts() {
    if (!state.session || loadsInFlight) return false;
    const since = state.posts.reduce((top, p) => (p._ts > top ? p._ts : top), peekSince);
    if (!since) return false;
    const gen = worldGen;
    try {
      const { data, error } = await sb.from('posts').select('created_at')
        .gt('created_at', since).neq('author', idOf(state.session))
        .order('created_at', { ascending: false }).limit(1);
      if (gen !== worldGen || error || !data?.length) return false;
      peekSince = data[0].created_at;
      return true;
    } catch { return false; }   // offline — the next minute asks again
  }

  /* ── Derived indexes ────────────────────────────────────────────────────────
     Everything hanging off a post — comments, likes, hands-up, votes, audience —
     lives in one flat array per kind, and the obvious read is a filter. That is
     one scan of the whole table per post per render, so a screen of 40 cards
     walked the comments table 40 times; the cost is posts x comments and it goes
     up as the square as Tria fills in, which is exactly the shape of an app that
     was fine in testing and treacle a year later.

     So group each table by post once, and hand every reader the same Map. The
     cache is a WeakMap keyed on the ARRAY ITSELF, which makes it self-clearing:
     a new array is a new key, and the old index is garbage the moment the old
     array is. That works only under one rule, and it is load-bearing:

        EVERY WRITE REPLACES THE ARRAY IT TOUCHES. Nothing here mutates a state
        array in place — no push, no splice, no element assignment.

     The rule is grep-able and the alternative — an explicit invalidate call at
     every write site — fails silently the first time someone forgets one, and a
     stale like count is worse than a slow one.

     Since the write journal (top of the file) it is also the *same* rule as the
     one that keeps a mid-load write alive, and both are enforced in one place:
     every array here is replaced by a `write()` callback, and a callback that
     replaces rather than mutates is exactly a callback that can be replayed over
     the world a load just fetched. That extends the rule to row objects too —
     changing someone's poll choice regroups nothing, but a row mutated in place
     is a change with nothing to replay, so votes go through `upsert` now.

     Readers get the grouped array directly, not a copy: every caller filters or
     counts, none of them mutate what they're handed. Keep it that way. */
  const groups = new WeakMap();
  const NO_ROWS = Object.freeze([]);
  function byPost(rows) {
    let m = groups.get(rows);
    if (!m) {
      m = new Map();
      for (const r of rows) {
        const list = m.get(r.postId);
        if (list) list.push(r); else m.set(r.postId, [r]);
      }
      groups.set(rows, m);
    }
    return m;
  }
  const rowsFor = (rows, postId) => byPost(rows).get(postId) || NO_ROWS;
  const mineIn = (rows, postId) =>
    rowsFor(rows, postId).find(x => x.user === state.session) || null;

  // ── Reads (synchronous, off the cache) ─────────────────────────────────────
  const users = () => state.users;
  const user  = (username) => state.users.find(u => u.username === username) || null;
  const session = () => state.session;
  const isAuthed = () => !!state.session;
  const currentUser = () => user(state.session);

  // Is this person private — posts fenced to their friends? Unknown user → treat
  // as private (fail closed). Drives the profile's "add them to see posts" gate.
  const isPrivate = (username) => (user(username) || { private: true }).private !== false;

  // Any user's friends — mutual only: people they've added who've added them
  // back. A one-sided edge is a pending request, not a friendship.
  function friendsOf(username) {
    const theirs = state.friends[username] || [];
    return theirs.filter(u => (state.friends[u] || []).includes(username));
  }

  // The current user's friends (shorthand for friendsOf on the session).
  function friends() {
    return friendsOf(state.session);
  }

  // How many friends someone has, which has to be the SAME number for every
  // reader — it is the one piece of a circle that is public (the profile shows
  // the roster itself only to you and to a friend).
  //
  // Signed in, every edge in the cache names both of its people, so the roster
  // is the count. Signed out is the one case where it isn't: anon may read the
  // edge rows, but not the private, never-public people some of them point at
  // (supabase/public-site.sql fences users, and public-friend-counts.sql
  // deliberately doesn't widen it), so those edges arrive as ids the cache
  // can't name and the loop in readWorld drops them. That loop counts the
  // mutual pairs on the RAW ids first, before anything is dropped, and this is
  // where the number it found is used. A guest never writes, so the tally
  // behind it can't go stale under a write(); a signed-in reader, who can,
  // never reads it.
  const friendCount = (username) =>
    state.session ? friendsOf(username).length
      : (state.friendCounts[username] ?? friendsOf(username).length);

  // One-way edges I've made: people I've added who haven't added me back. The
  // SAME row means two different things depending on who it points AT, so every
  // caller below splits this list on the target's privacy:
  //   → a PUBLIC account: a follow. Nothing is pending, it already took effect.
  //   → a PRIVATE account: a request, waiting on them.
  function outgoingEdges() {
    const me = state.session;
    return (state.friends[me] || []).filter(u => !(state.friends[u] || []).includes(me));
  }
  // When a directed edge was made, keyed "adder\nadded". Newline because a
  // username can't contain one. '' when the edge doesn't exist OR predates
  // friend-declines.sql (those rows carry no stamp on purpose — see the
  // migration), and an untimed edge is one nothing may be announced about.
  const edgeKey = (a, b) => a + '\n' + b;
  const edgeTs = (a, b) => state.edgeTs[edgeKey(a, b)] || '';

  // ── Declined requests ───────────────────────────────────────────────────────
  // People whose request I turned down. Server rows (RLS-scoped to me) plus a
  // per-device localStorage mirror, so a decline sticks even on a DB that hasn't
  // run friend-declines.sql — same belt-and-braces as blocking.
  const declineKey = () => `tria:declines:${state.session}`;
  // Read once per session rather than per call. friendStatus consults this and
  // is asked per TILE on Discover and on a daily page — a JSON.parse of
  // localStorage behind the app's hottest paint is exactly the kind of cost that
  // doesn't show up until the grid is full.
  let mirror = null, mirrorFor = null;
  function localDeclines() {
    if (!state.session) return [];
    if (mirrorFor !== state.session) {
      mirrorFor = state.session;
      try { mirror = JSON.parse(localStorage.getItem(declineKey()) || '[]'); } catch { mirror = []; }
      if (!Array.isArray(mirror)) mirror = [];
    }
    return mirror;
  }
  function setLocalDeclines(list) {
    if (!state.session) return;
    mirrorFor = state.session; mirror = list;
    try { localStorage.setItem(declineKey(), JSON.stringify(list)); } catch { /* private mode */ }
  }
  const declined = () => [...new Set([...state.declines, ...localDeclines()])];
  const isDeclined = (username) =>
    state.declines.includes(username) || localDeclines().includes(username);

  // One-way edges pointing AT me: people who've added me, whom I haven't added
  // back. Same split, but on MY privacy — if my account is public they're
  // followers (nothing to approve); if it's private they're requests.
  function incomingEdges() {
    const me = state.session;
    return state.users
      .map(u => u.username)
      .filter(u => u !== me &&
        (state.friends[u] || []).includes(me) &&
        !(state.friends[me] || []).includes(u));
  }

  // Public accounts I follow. A follow is immediate and one-way — no approval —
  // and what it BUYS is their public posts in my feed (see feed() below).
  const following = () => outgoingEdges().filter(u => !isPrivate(u));
  // People following me. Only meaningful while I'm public; a private account's
  // incoming edges are requests, not follows. Note what this is NOT: the Updates
  // page used to render this list as standing rows above the ledger, which meant
  // every follower you didn't add back sat there with a button on them forever.
  // A follow is an event now (notifications(), kind 'follow') and this is just
  // the roster.
  const followers = () => isPrivate(state.session) ? [] : incomingEdges();

  // Requests I've sent that haven't been answered. Follows are NOT requests, so
  // a public target's edge doesn't belong here — it isn't pending on anyone.
  const requestsSent = () => outgoingEdges().filter(u => isPrivate(u));
  // Requests waiting on ME — answer by adding them back (→ mutual) or declining
  // (declineRequest). A public account has none: nobody needs its permission.
  // Someone I've already declined never appears again, however many times they
  // re-add me; that's what makes the answer an answer rather than a delay.
  const requestsReceived = () =>
    isPrivate(state.session) ? incomingEdges().filter(u => !isDeclined(u)) : [];

  // My relationship to `username`, as one word — drives the profile button and
  // the directory rows:
  //   'self' | 'friends' | 'following' | 'sent' | 'follower' | 'incoming' | 'none'
  // 'following'/'sent' are the same edge seen against a public/private target;
  // 'follower'/'incoming' are the same edge pointing at a public/private ME.
  function friendStatus(username) {
    const me = state.session;
    // Signed out (the public site) is NOBODY, not everybody. This answered
    // 'self' for want of a better word, and 'self' is the one answer that means
    // "there is nothing to offer here" — so a visitor reading a public profile
    // got the tie button with no word in it, and a row on Discover got a
    // chevron where the Add belongs. A guest's relationship to a stranger is
    // the same as anyone else's: none. app.js then draws no tie for a guest at
    // all, on the profile or on a Discover row.
    if (!me) return 'none';
    if (username === me) return 'self';
    const iAdded = (state.friends[me] || []).includes(username);
    const theyAdded = (state.friends[username] || []).includes(me);
    if (iAdded && theyAdded) return 'friends';
    if (iAdded) return isPrivate(username) ? 'sent' : 'following';
    // A person I declined is a stranger to me again, even if they've re-added
    // me since: their profile offers "Add friend", not "Accept request". Tapping
    // it clears the decline and, because their edge is still there, makes us
    // mutual on the spot — which is right, both of us have now asked.
    if (theyAdded) return isDeclined(username) ? 'none'
      : (isPrivate(me) ? 'incoming' : 'follower');
    return 'none';
  }

  // Home feed: your mutual friends' posts, plus your own, plus the PUBLIC posts
  // of the public accounts you follow — newest first. Following is the one way
  // into this feed that doesn't need consent on both sides, so it's deliberately
  // narrow: only their public posts ride along. Their circle posts stay circle
  // business until you're actually mutual (the DB agrees — can_view_post's
  // circle branch needs both edges, so those rows never reach this cache).
  //
  // A repost enters this filter with no special case, because it IS a post row
  // authored by the person who passed it along. What it does need is the second
  // half of its gate: `visibleRepost` drops any repost whose original isn't in
  // the cache. RLS already refuses to hand over a repost you can't see through
  // (can_view_original), so a missing original means the row shouldn't be drawn —
  // and it's also the honest answer for the window between a delete landing and
  // the next pull, when the cascade has taken the original but not yet this.
  // A post said in a CIRCLE (the room, add-circles.sql) is in this feed when you
  // or a friend wrote it (Zoe, 2026-10-23), citing its circle over the byline,
  // and only in the circles you share. RLS used to make that true by itself;
  // since a public circle's posts are readable by anyone (circle-public-posts.sql)
  // it is said here. A stranger's post in a circle stays in the circle.
  //
  // A MUSIC POST is in no feed either (Zoe, 2026-10-22: "posts for music
  // aren't needed so get rid of those"). Posting a song is putting it on
  // repeat, and On repeat over My Circle is the one place a song is read; its
  // row is still a post, so it can be liked from there. A repost of one is
  // out with it (and a song can't be reposted any more, see repostable).
  const isSongPost = (p) => p.type === 'song' || (p.repostOf && (originalOf(p) || {}).type === 'song');
  // A MOMENT is in no feed either (Zoe, 2026-11-04): it lives a day on the
  // rail beside the songs, and can't be reposted (see repostable).
  const offFeed = (p) => !!p.moment || isSongPost(p);
  //
  // ONE BARE REPOST PER PERSON PER POST. A bare repost has one place now (its
  // original's, repost-audience.sql), but the Repost to a circle row of
  // 2026-10-26 left some people holding a second; the feed draws the newest
  // and lets the rest go, so the card isn't read twice.
  function feed() {
    const circle = new Set([state.session, ...friends()]);
    const followed = new Set(following());
    const passed = new Set();
    return posts().filter(p => {
      if (!(visibleRepost(p) && !offFeed(p)
        && (!p.communityId || p.author === state.session || inCommunity(p.communityId)) && (
          circle.has(p.author) ||
          (followed.has(p.author) && p.audience === 'public')))) return false;
      if (!p.repostOf || p.note || p.title) return true;
      const k = p.author + '\n' + p.repostOf;
      if (passed.has(k)) return false;
      passed.add(k);
      return true;
    });
  }

  // ── Reposts ─────────────────────────────────────────────────────────────────
  // A repost is a post row carrying `repostOf` and, if it's a quote, a note. It
  // is NOT a sixth member of the pastel quintet — no hue, no heart, no ring dot;
  // in the cache it's just a sixth `type`.
  //
  // The original always resolves to the FIRST original: reposting a repost points
  // at what that one points at, so a chain collapses instead of nesting. The DB
  // agrees (the insert policy refuses an original whose type is 'repost'), which
  // is what makes this a fact rather than a convention.
  // Two indexes, same WeakMap-on-the-array rule as byPost above: keyed on the
  // posts ARRAY, so replacing state.posts (which every write does) drops them
  // and they cannot go stale. They exist because cardActionsHtml runs these two
  // lookups for every card in a paint — a plain .find() per card is O(n²) over
  // the whole table, on the feed's hot path.
  const postIndex = new WeakMap();
  function byId(rows) {
    let m = postIndex.get(rows);
    if (!m) { m = new Map(rows.map(p => [p.id, p])); postIndex.set(rows, m); }
    return m;
  }
  // My BARE reposts, keyed by what they point at. A quote carries a note and is
  // a separate post you delete from its own menu, so it is deliberately not here.
  // Safe to bake state.session into the index because the two can't part: signing
  // in or out goes through loadWorld / clearWorld, and both replace state.posts.
  //
  // A LIST per post: a bare repost has one place, its original's, but the
  // retired Repost to a circle row could leave a second in a circle, and Undo
  // takes back every one of them (undoRepost).
  const bareIndex = new WeakMap();
  function myBare(rows) {
    let m = bareIndex.get(rows);
    if (!m) {
      m = new Map();
      // Bare means NO WORDS OF YOUR OWN — neither a note nor a title. A quote
      // that carries only a headline is still a quote, and must not be mistaken
      // for the toggle's row or "Undo repost" would offer to delete it.
      for (const p of rows)
        if (p.repostOf && !p.note && !p.title && p.author === state.session && !repostInPlace(p))
          m.set(p.repostOf, (m.get(p.repostOf) || []).concat(p));
      bareIndex.set(rows, m);
    }
    return m;
  }

  const originalOf = (post) =>
    (post && post.repostOf) ? (byId(state.posts).get(post.repostOf) || null) : null;
  // A repost with no original in the cache is a repost we can't see through.
  const visibleRepost = (p) => !p.repostOf || !!originalOf(p);
  // A BARE repost sitting in the very circle its original was said in (Zoe,
  // 2026-11-10: "circle posts should only be repostable OUT of that feed.
  // Otherwise we get duplicate posts in the same feed"). Until that day a bare
  // repost wore its original's place, circle and all, so the circle's feed read
  // the post twice. None are made any more (createRepost sends a circle's post
  // out to your friends); the ones already made are let go everywhere by
  // posts(), and myBare leaves them out so the glyph isn't lit for a repost
  // nobody can see. A quote into its own circle has words of its own and stays.
  const repostInPlace = (p) => !!(p.repostOf && p.communityId && !p.note && !p.title &&
    (originalOf(p) || {}).communityId === p.communityId);

  // Can I pass this along? Two rules, and there used to be three. Not
  // hand-addressed (that allowlist belongs to its author and isn't mine to
  // reproduce), and there has to be something there to point at.
  //
  // YOUR OWN POSTS ARE REPOSTABLE. The no-self rule toggleLike has was copied
  // here on the reading that passing your own thing along is talking to
  // yourself, and that reading was wrong about what a repost is FOR here: a
  // circle post reaches the intersection of two circles, so bringing one of your
  // own back up is the one move that reaches the people who joined since. A
  // quote of your own post is the same act with a sentence on it — the thought
  // you had about the thing you wrote a month ago — and there was never an
  // argument for allowing that and refusing the bare form.
  //
  // Nothing downstream needed loosening to allow it, which is the sign it was
  // only ever a client opinion: reposts.sql never had a no-self arm (the insert
  // policy checks the audience, the allowlist and the chain, not the author),
  // the derived ledger already skips `p.author !== me`, and the push function
  // already refuses to buzz you about yourself (`orig.author !== rec.author`).
  /* WHO MAY LIKE, COMMENT AND VOTE (Zoe, 2026-11-05: "I should be able to like
     and comment on anything posted publicly on town square"). Your own post,
     a friend's, any post to Anyone, a post in a circle you're in, and a post
     in a PUBLIC circle, which anyone can read and which the square shows to
     everyone (until today a reader had to join to take part). The one rule
     behind app.js's canSocial and every write here; RLS signs the row as you
     and nothing more, so this is the product rule. An invite-only circle's
     posts stay with its members, and a friends-only or hand-picked post with
     the author's friends. */
  function canReact(post) {
    const me = state.session;
    if (!me || !post) return false;
    if (post.author === me || isFriend(post.author) || post.audience === 'public') return true;
    if (!post.communityId) return false;
    if (inCommunity(post.communityId)) return true;
    const c = community(post.communityId);
    return !!c && !c.inviteOnly;
  }

  function repostable(post) {
    if (!post || !state.session) return false;
    const target = originalOf(post) || post;
    // A PRIVATE account's post is never passed along by anyone else (Zoe,
    // 2026-11-05: "no reposts for private users to keep things secure and safe
    // feeling"), public or not, bare or quoted: you can like it and answer it
    // where it stands, and it goes no further than they sent it. Their own
    // repost of it still bumps it for their friends.
    if (target.author !== state.session && isPrivate(target.author)) return false;
    // A song stays in On repeat (see isSongPost). A circle's post waits on
    // repost-audience.sql, which is what lets a repost land in a circle.
    if ((target.audience || 'circle') === 'list' || target.type === 'song' || target.moment) return false;
    // Someone else's friends-only post goes nowhere new (Zoe, 2026-10-26): the
    // read gate holds a repost or a quote of it to the author's own friends, so
    // a private account's circle is never widened, and a glyph would promise a
    // reach it can't have. Your own still bumps it for your friends.
    if (!target.communityId && (target.audience || 'circle') === 'circle' &&
        target.author !== state.session) return false;
    return !target.communityId || repostRulesReady();
  }
  // Can I pass it along BARE? A bare repost wears its original's place, EXCEPT
  // a circle's post, which goes OUT of its circle to your friends (Zoe,
  // 2026-11-10): the circle is already its feed, so a repost there only read it
  // twice. Out of the circle it needs no membership, only that you can read it;
  // the read gate (can_view_original) still holds it to the people who can.
  const canRepost = (post) => repostable(post);
  // Where a bare repost of `target` lands: its original's place, or your
  // friends for a circle's post.
  const bareRepostPlace = (target) => target.communityId
    ? { mode: 'circle', community: null }
    : { mode: target.audience || 'circle', community: null };
  // Where may a QUOTE of this go? null when it can't be quoted at all. `open`
  // says the composer offers every audience (Zoe, 2026-10-26: "I should be able
  // to choose the audience on quotes"), which it does once repost-audience.sql
  // has run; before, a quote wears `place`, the original's own, as a bare
  // repost does. `narrow` says the original reaches fewer people than an
  // audience might: a friends-only post, or one in an invite-only circle (a
  // missing circle row reads as invite only, the closed answer). The read gate
  // holds a quote of one to the people who can read the original, whatever
  // was picked, and the composer says so.
  function quoteAudience(post) {
    if (!repostable(post)) return null;
    const target = originalOf(post) || post;
    // A circle's post is quoted OUT of its circle, never back into it, so its
    // starting place is your friends (bareRepostPlace).
    const place = bareRepostPlace(target);
    const c = target.communityId && community(target.communityId);
    const narrow = target.communityId ? !(c && !c.inviteOnly) : place.mode !== 'public';
    return { open: repostRulesReady(), place, narrow };
  }
  function myRepostOf(postId) {
    const seed = byId(state.posts).get(postId);
    const rows = myBare(state.posts).get((seed && seed.repostOf) || postId);
    return (rows && rows[0]) || null;
  }
  const repostedByMe = (postId) => !!myRepostOf(postId);

  // Has repost-audience.sql run? Asked once a session, of the function the
  // insert policy itself calls, about a public post the cache holds: a quote to
  // a hand-picked list over it answers false before the file and true after.
  // Kept off `state` (it is a question about the server, not part of the
  // world) and cleared with it.
  let repostRules = null;
  let repostRulesAsking = false;
  function probeRepostRules() {
    if (repostRules !== null || repostRulesAsking || !state.session) return;
    const p = state.posts.find(x => x.audience === 'public' && !x.repostOf && !x.communityId);
    if (!p) return;
    repostRulesAsking = true;
    sb.rpc('repost_insert_ok', { p_repost_of: p.id, p_audience: 'list' })
      .then(({ data, error }) => { if (!error) repostRules = data === true; })
      .catch(() => {})
      .finally(() => { repostRulesAsking = false; });
  }
  const repostRulesReady = () => repostRules === true;

  // A carousel's most photos: six, or ten once carousels-ten.sql has run
  // (Zoe, 2026-11-11). Asked once of carousel_max(), which answers PGRST202
  // before the file, so the composer never offers a seventh photo the
  // database would refuse at Share. A question about the server, not the world.
  let carouselCap = null, carouselAsking = false;
  function probeCarouselMax() {
    if (carouselCap !== null || carouselAsking) return;
    carouselAsking = true;
    sb.rpc('carousel_max')
      .then(({ data, error }) => {
        if (!error && Number.isInteger(data) && data >= 6) carouselCap = data;
        else if (error && isMissing(error)) carouselCap = 6;
      })
      .catch(() => {})
      .finally(() => { carouselAsking = false; });
  }
  const carouselMax = () => carouselCap || 6;

  // Whether a Take can be about a place (place-takes.sql, 2026-11-12). Asked
  // once of take_kinds(), which answers PGRST202 before the file, so the
  // composer's search never offers a place the database would refuse.
  let placeTakes = null, kindsAsking = false;
  function probeTakeKinds() {
    if (placeTakes !== null || kindsAsking) return;
    kindsAsking = true;
    sb.rpc('take_kinds')
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) placeTakes = data.includes('place');
        else if (error && isMissing(error)) placeTakes = false;
      })
      .catch(() => {})
      .finally(() => { kindsAsking = false; });
  }
  const placeTakesReady = () => placeTakes === true;

  // Whether a post may carry more than one thing (post-mix.sql, 2026-12-12:
  // a clip with a poll, a photo with a link). Asked once of post_mix(), which
  // answers PGRST202 before the file; until then the composer keeps one
  // attachment at a time, so a vote on a photo's poll is never refused.
  let postMix = null, mixAsking = false;
  function probePostMix() {
    if (postMix !== null || mixAsking) return;
    mixAsking = true;
    sb.rpc('post_mix')
      .then(({ data, error }) => {
        if (!error) postMix = data === true;
        else if (isMissing(error)) postMix = false;
      })
      .catch(() => {})
      .finally(() => { mixAsking = false; });
  }
  const postMixReady = () => postMix === true;

  // Whether Mini City's animal charms may be worn (animal-charms.sql,
  // 2026-12-20). charms_valid is the database's own list of keys, so ask it of
  // 'fox': false before the file, true after. Until then the picker leaves
  // them out and a tap on an animal in the city earns nothing.
  let animalCharms = null, animalAsking = false;
  function probeAnimalCharms() {
    if (animalCharms !== null || animalAsking) return;
    animalAsking = true;
    sb.rpc('charms_valid', { c: ['fox'], uid: '00000000-0000-0000-0000-000000000000' })
      .then(({ data, error }) => { if (!error) animalCharms = data === true; })
      .catch(() => {})
      .finally(() => { animalAsking = false; });
  }
  const animalCharmsReady = () => animalCharms === true;
  // Whether the CyberDefense charm may be worn (cyber-charm.sql, 2026-12-30),
  // asked the same way of 'cd:1'.
  let cyberCharm = null, cyberAsking = false;
  function probeCyberCharm() {
    if (cyberCharm !== null || cyberAsking) return;
    cyberAsking = true;
    sb.rpc('charms_valid', { c: ['cd:1'], uid: '00000000-0000-0000-0000-000000000000' })
      .then(({ data, error }) => { if (!error) cyberCharm = data === true; })
      .catch(() => {})
      .finally(() => { cyberAsking = false; });
  }
  const cyberCharmReady = () => cyberCharm === true;

  // Discover: everything on Tria you're allowed to see that isn't yours, newest
  // first. This used to mean "public posts only", which was the right shape
  // while Discover was strictly a stranger-meeting page. It's now the whole room
  // in one grid (see renderDiscover), so a friend's circle post belongs here
  // too: you can already read it in your feed, and browsing your own people in
  // that format is half of why the page stays worth opening once your circle
  // fills in.
  //
  // This widens NOTHING about who may see what. The cache only ever holds rows
  // RLS handed over, so a stranger still contributes public posts and nothing
  // else, and audience stays per-post authoritative — a private account's one
  // public thought is here, a public account's circle post is not (unless we're
  // mutual, in which case it was always mine to read).
  //
  // `addressed` folds in 'list' posts, the ones hand-sent to named people. They
  // stay out of the browse grid, because a letter shouldn't be re-shelved as
  // something to browse, and they come back for SEARCH on the same principle
  // that lifts the per-person cap there: never hide the thing someone is
  // actively looking for. Your own posts are out either way (you aren't
  // discovering yourself), and blocked authors are filtered in the view.
  //
  // The audience test mirrors can_view_post's rather than trusting the cache to
  // have been filtered: RLS is the real gate, but a browse surface that shows
  // everything it happens to be holding is one stale row away from showing it to
  // the wrong person, and the client already knows enough to check. Missing
  // audience reads as 'circle', which is the column's default.
  //
  // Reposts are out entirely, and that's editorial rather than technical.
  // Discover is the room's own work, chronological and capped per person; a wall
  // of passed-along posts is the infinite feed this app is built against. A
  // masonry tile also has nowhere to carry a byline that isn't the tile's.
  function discover({ addressed = false } = {}) {
    const circle = new Set(friends());
    return posts().filter(p => {
      if (p.author === state.session) return false;
      if (p.repostOf) return false;
      if (p.communityId) return false;          // read in its circle (see feed)
      const aud = p.audience || 'circle';
      if (aud === 'public') return true;
      if (aud === 'list') return addressed;
      return circle.has(p.author);
    });
  }

  /* THE SQUARE (Zoe, 2026-11-05: "include peoples posts if they are public ...
     like a town square"). Discover's posts, under its circles and people: what
     was said in public in the last two weeks (Zoe, 2026-11-11: "2 weeks not
     1"; it was a week). Public means one of two things: a post set
     to Anyone ("Everyone on Tria, friend or not", the audience sheet's own
     promise), or a post in a PUBLIC circle, which anyone can already read
     (circle-public-posts.sql) and which is the square's way into that circle.
     An invite-only circle's posts stay in it.
     It ENDS: two weeks, and at most SQUARE_EACH posts a person, each one's
     newest, so a busy fortnight from one person can't fill it. Friends are in it (a square
     without your neighbours in it is not a square); you are not, since your
     own posts are already in My Circle and on your profile. No reposts (it is
     people's own words), and nothing offFeed (a Moment or a song).
     Newest first, never ranked, as posts() is. Blocks are app.js's (Blocks). */
  const SQUARE_MS = 14 * 24 * 60 * 60 * 1000;
  const SQUARE_EACH = 2;
  function square(now = Date.now()) {
    const from = now - SQUARE_MS;
    const each = new Map();
    return posts().filter(p => {
      if (p.author === state.session || p.repostOf || offFeed(p)) return false;
      if (Date.parse(p._ts || 0) < from) return false;
      if (p.communityId) {
        const c = community(p.communityId);
        if (!c || c.inviteOnly) return false;
      } else if (p.audience !== 'public') return false;
      const n = each.get(p.author) || 0;
      if (n >= SQUARE_EACH) return false;
      each.set(p.author, n + 1);
      return true;
    });
  }

  // All posts, newest first, by real server timestamp (stable). Sorted once per
  // version of the array rather than once per caller — feed(), discover(),
  // postsBy() and half a dozen lookups in app.js all come through here, and a
  // single paint used to re-sort the whole table for each of them. Same WeakMap
  // rule as the indexes above: replace state.posts, never mutate it, and this
  // can't go stale.
  const sorted = new WeakMap();
  // A Moment lasts a day (MOMENT_MS). RLS stops handing one to anyone but its
  // author after that (add-moments.sql); this lets go of it everywhere at the
  // next paint, the author's copy too.
  const MOMENT_MS = 24 * 60 * 60 * 1000;
  const momentLive = (p, now = Date.now()) => !p.moment || (now - Date.parse(p._ts || 0)) < MOMENT_MS;
  function posts() {
    let list = sorted.get(state.posts);
    if (!list) {
      const now = Date.now();
      list = state.posts.filter(p => momentLive(p, now) && !repostInPlace(p)).sort((a, b) => (a._ts < b._ts ? 1 : a._ts > b._ts ? -1 : 0));
      sorted.set(state.posts, list);
    }
    return list;
  }
  // A profile is everything someone has said that you can read, circle posts
  // included (Zoe, 2026-10-23), each citing its circle the way a repost cites
  // its reposter. RLS hands a circle's posts only to its members, so on someone
  // else's profile that means the circles you share. My Circle still leaves
  // them out (see feed).
  // YOUR OWN Moment past its day: RLS still hands it to you, posts() lets go
  // of it, and Updates still lists what happened on it, so its row can open it.
  const ownMoment = (id) => state.posts.find(p =>
    p.moment && p.author === state.session && String(p.id) === String(id)) || null;
  const postsBy = (username) => posts().filter(p => p.author === username && !offFeed(p));

  // How many people a targeted post is shared with. Accurate for posts you
  // authored (RLS gives you all their allowlist rows); 0 for others' posts.
  const audienceCount = (postId) => rowsFor(state.audience, postId).length;

  // WHO a post is addressed to, by username. audienceCount above answers "how
  // many" off the allowlist alone; this answers "which people", and for the two
  // audiences that name no rows at all it has to derive the set.
  //
  // The rule is COPIED from the reminder sweep (supabase/activity-reminders.sql,
  // resolved in supabase/functions/push/index.ts), deliberately and not by
  // coincidence: the people a reminder wakes up and the people this list names
  // have to be the same set, or one of the two is lying to the host. So 'list' is
  // the hand-picked allowlist, and 'circle' AND 'public' are the author's mutual
  // friends PLUS the allowlist. Public is the case worth understanding: its
  // audience is technically every account on Tria, but canJoin is friends-only,
  // so anyone outside the circle would be reading about a plan the app will not
  // let them answer. Same friends-only line, one more place.
  //
  // THE ALLOWLIST IS ADDED TO EVERY AUDIENCE, not read for one of them, since
  // chat-roster.sql made it a floor: a guest can bring a friend into a plan's
  // chat and the row that grants them the reading is the same row that says they
  // are invited. On a hand-picked plan the union is the allowlist anyway, which
  // is why that arm stays written out rather than folded in.
  //
  // AUTHOR-ONLY, and that is a data fact rather than a courtesy. RLS hands you the
  // post_audience rows for posts you wrote plus your own membership rows and
  // nothing else, so on somebody else's 'list' post this could only ever answer
  // with the fragment it happens to be holding. A partial guest list is worse than
  // no guest list, so it refuses instead.
  function audienceOf(postId) {
    const post = byId(state.posts).get(postId);
    if (!post || post.author !== state.session) return [];
    const names = nameMap();
    const listed = rowsFor(state.audience, postId).map(r => names.get(r.userId)).filter(Boolean);
    if ((post.audience || 'circle') === 'list') return listed;
    // A CIRCLE'S PLAN (add-circles.sql) is read by the circle, which can be a
    // room of strangers, so its invited are whoever ANSWERED going or maybe and
    // is still in it, plus anyone brought into its chat. The same set the
    // reminder sweep wakes (circleAnswers in the push function), for this
    // function's reason: the two must name the same people.
    if (post.communityId) {
      const answered = rowsFor(state.headcount, postId)
        .filter(h => (h.status === 'going' || h.status === 'maybe')
          && communityMembers(post.communityId).includes(h.user))
        .map(h => h.user);
      return [...new Set(answered.concat(listed))];
    }
    return [...new Set(friendsOf(post.author).concat(listed))];
  }

  // ── Auth (async writes) ────────────────────────────────────────────────────
  // Create an account: Supabase Auth owns the email + password; the username and
  // name ride along as metadata, and a DB trigger turns them into a public
  // profile row (see schema.sql). With "Confirm email" on, signUp returns NO
  // session until the link is clicked (see the !data.session branch below); with
  // it off, signUp hands back a live session and we're straight in.
  // `invite` is the form's Invite code field; without it, the link they followed.
  async function signup({ name, username, email, password, invite }) {
    username = String(username || '').trim().toLowerCase();
    // Signup asks for the handle only; the name is set on the first run's
    // Create your profile, and until then it is the handle (users.name is
    // not null).
    name = String(name || '').trim() || username;
    email = String(email || '').trim();
    if (!/^[a-z0-9_]{2,20}$/.test(username))
      return { ok: false, error: 'Username: 2–20 letters, numbers or _.' };
    if (!/^\S+@\S+\.\S+$/.test(email))
      return { ok: false, error: 'Enter a valid email address.' };
    if (String(password || '').length < 6)
      return { ok: false, error: 'Password needs at least 6 characters.' };

    // Friendly "taken" check *before* creating the login. Uses an anon-callable
    // RPC (anon can't read the users table directly); if it isn't installed yet,
    // fall through and let the unique constraint be the backstop.
    try {
      const { data: free, error } = await sb.rpc('username_available', { u: username });
      if (!error && free === false) return { ok: false, error: 'That username is taken.' };
    } catch { /* RPC absent — rely on the DB constraint below */ }

    const held = heldInvite();
    const code = invite === undefined ? (held ? held.code : '') : inviteCodeOf(invite);
    const from = code ? { invite: code, invite_source: held && held.code === code ? held.source : 'code' } : {};
    const { data, error } = await sb.auth.signUp({
      email, password, options: { data: { username, name, ...from } },
    });
    if (error) {
      const m = /already|registered/i.test(error.message) ? 'That email already has an account.'
        : /duplicate|unique|username|database error/i.test(error.message) ? 'That username is taken.'
        : error.message;
      return { ok: false, error: m };
    }
    dropInvite();   // it's with the account now, which redeems it once the email is confirmed
    // Confirm-email on: no session yet. Signal the view to show a positive "check
    // your inbox" screen (with resend), not a red error — the account was created.
    if (!data.session) return { ok: false, pending: true, email };
    await hydrate(data.session);
    return { ok: true };
  }

  async function login(email, password) {
    email = String(email || '').trim();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      // Confirm-email gate: the credentials are right, they just haven't clicked
      // the link yet. Flag it so the view can offer a friendly resend instead of
      // the generic "wrong email or password" (which would be misleading here).
      if (/confirm/i.test(error.message))
        return { ok: false, error: 'Confirm your email to log in. Check your inbox for the link.', needsConfirm: true };
      return { ok: false, error: 'Wrong email or password.' };
    }
    await hydrate(data.session);
    return { ok: true };
  }

  // Signing out hands this device's push address back FIRST, while the session
  // is still live enough for RLS to allow the delete. The row is the only thing
  // the sender consults, so leaving it behind meant the account that had just
  // signed out went on having its comments and requests read out on the lock
  // screen of a phone somebody else was now using. The OS permission and the
  // local "push is on" marker both stay — whoever signs in next inherits a
  // device that is willing, and pushResume claims it for them.
  async function logout() {
    imHere(false).catch(() => {});   // out of the city too, while there is still a session to say it with
    await releaseEndpoint();
    await sb.auth.signOut();
    recovering = false;
    needsProfile = null;
    clearWorld();
    forgetWorld();
  }
  // The public site's world, for a visitor with no session (after a sign-out or
  // an account deletion, where init's own guest read is long gone).
  async function loadGuest() {
    if (state.session) return;
    try { await loadWorld(); } catch { /* offline: the site is just empty */ }
  }

  async function requestPasswordReset(email) {
    email = String(email || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email))
      return { ok: false, error: 'Enter a valid email address.' };
    // No app hash on redirectTo: supabase-js appends the recovery token as its OWN
    // hash fragment, and a second '#' would collide with our hash router and hide
    // the token. We land on the bare origin, the client fires PASSWORD_RECOVERY,
    // and route() shows set-new-password off the `recovering` flag (not the URL).
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}${location.pathname}`,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async function updatePassword(password) {
    if (String(password || '').length < 6)
      return { ok: false, error: 'Password needs at least 6 characters.' };
    const { data, error } = await sb.auth.updateUser({ password });
    if (error) return { ok: false, error: error.message };
    // Password set: the recovery session is now a normal login. Clear the flag and
    // hydrate the world so we can drop them straight into the app, signed in.
    recovering = false;
    const { data: { session } } = await sb.auth.getSession();
    await hydrate(session || (data && data.user ? { user: data.user } : null));
    return { ok: true };
  }

  async function resendConfirmation(email) {
    email = String(email || '').trim();
    const { error } = await sb.auth.resend({ type: 'signup', email });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  /* ── Sign in with Apple / Google ────────────────────────────────────────────
     One door, three ways through it, and which one you get is the shell you are
     standing in:

       Apple, in the app   → the system sheet. ASAuthorization hands back an
                             identity token and we trade it for a session with
                             signInWithIdToken. No browser opens at all: Face ID,
                             and you are in.
       Google, in the app  → ASWebAuthenticationSession over Supabase's own
                             /authorize. Google is not our OAuth client, Supabase
                             is, so Google never sees `tria://` and the app needs
                             no client id of its own, no SDK, and nothing in
                             package.json. The session comes back in the callback
                             URL's fragment and setSession takes it from there.
       Either, on the web  → signInWithOAuth's full-page redirect, and the page
                             leaves. Nothing after that call runs.

     Apple's is the one that is worth native and not just nicer. The web flow
     would work — Apple is a provider like any other — but it is a browser sheet
     asking for an Apple ID password on a device already signed in to one, which
     is the thing Sign in with Apple exists to abolish, and review has refused it
     before. It is also the ONLY place Apple ever tells us the person's name: not
     in the token, not on the second authorisation, once, to the native
     credential. That name is the display name we can offer on the next screen,
     so if it isn't caught here it is gone for good.

     IMPLICIT, not PKCE, and not by preference: the client is built implicit
     (createClient's default) and the password-recovery link is built on that
     shape. So the callback carries #access_token, which is also why redirectTo
     never has an app hash on it — see requestPasswordReset for the longer note
     on the '#' collision with our own router. */

  // Where Supabase sends the app back to. The scheme is declared in
  // ios/App/App/Info.plist (CFBundleURLTypes) and this exact URL has to be in
  // the project's Redirect URLs allow list, or Supabase drops the callback on
  // the floor and ASWebAuthenticationSession just sits there. See OAUTH-SETUP.md.
  const NATIVE_SCHEME = 'tria';
  const NATIVE_REDIRECT = 'tria://auth-callback';

  // Every provider path ends here, so every one of them reads the same. The
  // dressed-up cases are the two that are somebody's *setup* rather than their
  // mistake, and both of them are silent failures otherwise.
  function providerError(error) {
    const m = String((error && error.message) || error || '');
    // The trigger refusing a null username: oauth-signin.sql has not been run.
    // GoTrue names neither the column nor the trigger, so we have to.
    if (/database error saving new user/i.test(m))
      return 'Tria can’t finish setting up new accounts right now. (The database is missing supabase/oauth-signin.sql.)';
    // The provider is off in the dashboard, or this build's redirect URL isn’t
    // on the allow list. Both land as a 400 from /authorize.
    if (/provider is not enabled|unsupported provider|validation_failed/i.test(m))
      return 'That way in isn’t switched on yet.';
    return m || 'Couldn’t reach Tria, try again.';
  }

  // Native only. Rejections carry a marker the plugin sets (see TriaAuthPlugin);
  // a cancel is not a failure and must not paint anything red.
  const wasCancelled = (e) => /cancell?ed/i.test(String((e && e.message) || e || ''));

  /* Is TriaAuth actually in this binary?
     ASK, don't call and hope. A bridge call to a plugin Capacitor cannot find
     is not an error: it logs one line to the device console and RETURNS, so the
     promise never settles, ever. Measured on the simulator, not assumed. The
     button that awaited it would sit on "Opening…", disabled, for the life of
     the page — the one failure the "hand yourself back on every path" rule
     cannot catch, because there is no path.

     `registerPluginInstance` does put the plugin in `Capacitor.Plugins`, so
     `isPluginAvailable` answers truthfully for a plugin registered by hand from
     capacitorDidLoad (also measured; it is not obvious, since nothing on the JS
     side ever registered it). The optional call is for a Capacitor old enough
     not to have it, where "no" is the safe answer. */
  const nativeAuth = () => {
    try { return !!window.Capacitor?.isPluginAvailable?.('TriaAuth'); }
    catch { return false; }
  };

  async function signInWithProvider(provider) {
    if (provider !== 'apple' && provider !== 'google')
      return { ok: false, error: 'Unknown sign-in.' };
    try {
      if (nativeShell()) {
        // In the app with no plugin: say so and stop. There is no web fallback
        // to offer here — signInWithOAuth's redirect would navigate the webview
        // off its own bundle and land it on the WEBSITE, out of the app, with
        // no way back but a relaunch. The email form is still right underneath.
        if (!nativeAuth())
          return { ok: false, error: 'This version of Tria can’t sign in that way yet. Use your email below.' };
        return provider === 'apple' ? await appleNative() : await webAuthNative(provider);
      }
      return await providerWeb(provider);
    } catch (e) {
      if (wasCancelled(e)) return { ok: false, cancelled: true };
      return { ok: false, error: providerError(e) };
    }
  }

  // The system sheet. The plugin makes a random nonce, gives Apple its SHA-256
  // and gives US the raw one — which is the half signInWithIdToken wants, since
  // the token carries only the hash and Supabase does the comparing.
  async function appleNative() {
    const cred = await window.Capacitor.nativePromise('TriaAuth', 'appleSignIn', {});
    if (!cred || !cred.idToken) return { ok: false, error: 'Apple didn’t hand back a sign-in.' };
    const { data, error } = await sb.auth.signInWithIdToken({
      provider: 'apple', token: cred.idToken, nonce: cred.nonce,
    });
    if (error) return { ok: false, error: providerError(error) };
    // The one shot at the name (see the block comment): carried into hydrate so
    // the handle screen can offer it, and dropped after that.
    await hydrate(data.session, false, { name: cred.name || '', email: cred.email || '' });
    return { ok: true, pending: !!needsProfile };
  }

  // Google in the app: Supabase builds the /authorize URL, native runs it in
  // ASWebAuthenticationSession, and the callback comes back as a URL string.
  async function webAuthNative(provider) {
    const { data, error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true },
    });
    if (error || !data || !data.url) return { ok: false, error: providerError(error) };

    const res = await window.Capacitor.nativePromise('TriaAuth', 'webAuth', {
      url: data.url, scheme: NATIVE_SCHEME,
    });
    const back = new URL(String((res && res.url) || ''));
    // Supabase reports a refusal in the QUERY (?error=…), a success in the
    // FRAGMENT (#access_token=…). Read both, and read the query first — a
    // callback that carries an error carries no tokens to be confused by.
    const q = back.searchParams;
    if (q.get('error') || q.get('error_description'))
      return { ok: false, error: providerError(q.get('error_description') || q.get('error')) };

    const frag = new URLSearchParams(back.hash.replace(/^#/, ''));
    if (frag.get('error_description') || frag.get('error'))
      return { ok: false, error: providerError(frag.get('error_description') || frag.get('error')) };
    const access_token = frag.get('access_token');
    const refresh_token = frag.get('refresh_token');
    if (!access_token || !refresh_token)
      return { ok: false, error: 'That sign-in came back empty, try again.' };

    const { data: sd, error: se } = await sb.auth.setSession({ access_token, refresh_token });
    if (se) return { ok: false, error: providerError(se) };
    await hydrate(sd.session);
    return { ok: true, pending: !!needsProfile };
  }

  // The web: this navigates away. `redirecting` tells the caller to leave the
  // button spinning rather than hand it back — there is no "back" to hand it to.
  async function providerWeb(provider) {
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${location.origin}${location.pathname}` },
    });
    if (error) return { ok: false, error: providerError(error) };
    return { ok: false, redirecting: true };
  }

  // Leaving the third state: the handle screen's commit. The checks here are the
  // same three the signup form makes, in the same words, because this IS signup
  // with the identity half moved after the password half. claim_profile re-makes
  // all of them server-side (see supabase/oauth-signin.sql) — these are only so
  // a typo costs no round trip.
  /* Is this @handle free? true, false, or null when nobody can say (the RPC
     missing, the network down). The signup form asks as you type so a taken
     name is known before the password is; the submit still asks again, and the
     unique constraint is the real fence. */
  async function usernameFree(username) {
    username = String(username || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{2,20}$/.test(username)) return null;
    try {
      const { data, error } = await sb.rpc('username_available', { u: username });
      return error || typeof data !== 'boolean' ? null : data;
    } catch { return null; }
  }

  /* Whether this account is on Tria's team (supabase/admin-dashboard.sql's
     public.admins), so Edit profile can offer the admin page. Anyone else, or a
     database without the file, answers false; asked once a session. */
  // Kept per account, so a sign out and in as someone else asks again.
  let adminAsked = null, adminFor = null;
  function isAdmin() {
    const who = state.session || null;
    if (!who) return Promise.resolve(false);
    if (!adminAsked || adminFor !== who) {
      adminFor = who;
      adminAsked = sb.rpc('is_admin').then(({ data, error }) => !error && data === true, () => false);
    }
    return adminAsked;
  }

  async function claimProfile({ name, username, invite }) {
    username = String(username || '').trim().toLowerCase();
    name = String(name || '').trim() || username;   // the handle stands in, as at signup
    if (!/^[a-z0-9_]{2,20}$/.test(username))
      return { ok: false, error: 'Username: 2–20 letters, numbers or _.' };

    try {
      const { data: free, error } = await sb.rpc('username_available', { u: username });
      if (!error && free === false) return { ok: false, error: 'That username is taken.' };
    } catch { /* the RPC is the courtesy; claim_profile is the fence */ }

    const { error } = await sb.rpc('claim_profile', { p_username: username, p_name: name });
    if (error) {
      // PGRST202 is "no function of that name and signature" — the migration
      // hasn't been run. Say which one, or this is a dead button with a shrug.
      if (String(error.code || '') === 'PGRST202')
        return { ok: false, error: 'Tria can’t finish your profile right now. (The database is missing supabase/oauth-signin.sql.)' };
      return { ok: false, error: error.message || 'Couldn’t save that, try again.' };
    }

    // A friend's link or code, now there is somebody to befriend. Best effort, and
    // before the world is read, so their friend is in it.
    const held = heldInvite();
    const code = invite === undefined ? (held ? held.code : '') : inviteCodeOf(invite);
    if (code) try {
      await sb.rpc('redeem_invite_code', { p_code: code, p_source: held && held.code === code ? held.source : 'code' });
    } catch { /* the account is made either way */ }
    dropInvite();

    // The row exists now, so re-read the world as its owner: the same hydrate
    // the password path runs, which is what fills state.session and clears
    // needsProfile. Straight from the RPC would leave the cache one profile short.
    const { data: { session } } = await sb.auth.getSession();
    await hydrate(session);
    return { ok: true };
  }

  // Permanently deletes the signed-in user's account: their Storage folder
  // (avatars + post photos + videos, which sit outside the DB) and their
  // auth.users row, which cascades through public.users to every post, comment,
  // like, headcount row, poll vote, friend edge, block, and push subscription
  // (see schema.sql's `on delete cascade` chain).
  //
  // Storage goes FIRST, and not just for tidiness: those files are the one thing
  // the cascade can't reach, and storage.objects carries its own reference back
  // to the owner, so a leftover file can refuse the row delete outright. The row
  // itself goes through the delete_account() RPC — a SECURITY DEFINER function
  // that deletes the caller's own row and nobody else's (supabase/delete-account-rpc.sql).
  // This used to be an Edge Function; that needed a deploy step that never
  // happened, so every tap 404'd. Postgres needs no deploy.
  async function deleteAccount() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return { ok: false, error: 'You need to be signed in.' };

    // Best effort — a file we can't clear shouldn't strand someone in an account
    // they've asked to leave. `list` pages at 100, so keep asking until it runs dry.
    try {
      for (;;) {
        const { data: files, error } = await sb.storage.from('media')
          .list(user.id, { limit: 100 });
        if (error || !files || !files.length) break;
        const { error: rmErr } = await sb.storage.from('media')
          .remove(files.map((f) => `${user.id}/${f.name}`));
        if (rmErr) break;
        if (files.length < 100) break;
      }
    } catch { /* fall through to the row delete */ }

    const { error } = await sb.rpc('delete_account');
    if (error) {
      console.error('delete_account failed', error);
      return { ok: false, error: 'Couldn’t delete your account. Try again in a moment.' };
    }

    // Local scope only: the account this session belonged to no longer exists, so
    // asking the server to revoke its token would just 403 on the way out.
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    recovering = false;
    needsProfile = null;
    clearWorld();
    forgetWorld();
    return { ok: true };
  }

  // ── Friends (async writes) ──────────────────────────────────────────────────
  const isFriend = (username) => friends().includes(username);

  // Whether two users are (mutual) friends — used to validate @mentions at
  // render time: a tag only counts if the tagged person was the author's friend.
  const areFriends = (a, b) =>
    (state.friends[a] || []).includes(b) && (state.friends[b] || []).includes(a);

  const linkCache = (a, b) => write('friends', fr => {
    const l = fr[a] || (fr[a] = []);
    if (!l.includes(b)) l.push(b);
    return fr;
  });
  const unlinkCache = (a, b) => {
    write('edgeTs', ts => { delete ts[edgeKey(a, b)]; return ts; });
    write('friends', fr => {
      const l = fr[a];
      if (l) { const i = l.indexOf(b); if (i > -1) l.splice(i, 1); }
      return fr;
    });
  };

  // Add someone: create MY directed edge (me → them). If they'd already added
  // me this second edge makes us mutual; otherwise it stands as a pending
  // request until they add me back. Accepting a request I received is the very
  // same write — I add the person who added me. Stored as one directed row.
  async function addFriend(username) {
    const me = state.session;
    if (!me || username === me) return;
    const mine = idOf(me), theirs = idOf(username);
    if (!mine || !theirs) return;
    const { error } = await sb.from('friends').insert({ a: mine, b: theirs });
    if (error && !/duplicate|unique/i.test(error.message)) return;  // already added → fine
    linkCache(me, username);
    const stamp = new Date().toISOString();
    write('edgeTs', ts => { ts[edgeKey(me, username)] = stamp; return ts; });
    // Reaching out to someone I once declined withdraws the decline — otherwise
    // a change of heart leaves them permanently muted on a tie I just made.
    if (isDeclined(username)) await undecline(username);
  }

  // Turn down a request. The edge goes (removeFriend, same as cancelling or
  // unfriending) AND the answer is remembered, which is the half that was
  // missing: a deleted edge stops nothing, so the same person re-adding you put
  // the request straight back at the top of Updates. With the row here they can
  // add you as often as they like and you never hear about it again — no row, no
  // push, nothing on their profile. Silent on their end by design: being
  // declined is not news anyone is owed, exactly like a block.
  async function declineRequest(username) {
    const me = state.session;
    if (!me || username === me) return;
    await removeFriend(username);
    write('declines', d => (d.includes(username) ? d : d.concat([username])));
    // The mirror is written FIRST and unconditionally: it's what carries the
    // decline on a DB that hasn't run friend-declines.sql, and it costs nothing
    // when the insert below does work.
    setLocalDeclines([...new Set([...localDeclines(), username])]);
    const mine = idOf(me), theirs = idOf(username);
    if (!mine || !theirs) return;
    await sb.from('friend_declines').insert({ decliner: mine, declined: theirs });
  }

  // Withdraw a decline (I've added them after all, or cleared it by hand).
  async function undecline(username) {
    const me = state.session;
    if (!me) return;
    write('declines', d => d.filter(u => u !== username));
    setLocalDeclines(localDeclines().filter(u => u !== username));
    const mine = idOf(me), theirs = idOf(username);
    if (!mine || !theirs) return;
    await sb.from('friend_declines').delete().eq('decliner', mine).eq('declined', theirs);
  }

  // Remove the tie in BOTH directions — one call covers cancelling a request I
  // sent, declining one sent to me, and unfriending a mutual friend. RLS lets me
  // delete any row I'm part of, so the filtered delete clears whichever edges
  // exist. (`accept` above and this are the only two friend writes the UI needs.)
  async function removeFriend(username) {
    const me = state.session;
    if (!me) return;
    const mine = idOf(me), theirs = idOf(username);
    if (!mine || !theirs) return;
    const { error } = await sb.from('friends').delete()
      .or(`and(a.eq.${mine},b.eq.${theirs}),and(a.eq.${theirs},b.eq.${mine})`);
    if (error) return;
    unlinkCache(me, username); unlinkCache(username, me);
  }

  // ── Blocking ────────────────────────────────────────────────────────────────
  // Server-backed once blocks.sql is run: the row hides posts BOTH ways at the
  // data layer (can_view_post excludes blocked pairs), so a stale client mirror
  // can't leak content. Before the migration, these writes no-op on the missing
  // table and app.js's localStorage mirror carries the block on its own.
  const isBlocked = (username) => state.blocks.includes(username);

  async function block(username) {
    const me = state.session;
    if (!me || username === me) return;
    const mine = idOf(me), theirs = idOf(username);
    if (!mine || !theirs) return;
    // Blocking a friend severs the tie too, so RLS stops handing them your posts.
    await removeFriend(username);
    const { error } = await sb.from('blocks').insert({ blocker: mine, blocked: theirs });
    if (error && !/duplicate|unique/i.test(error.message)) return;  // table missing / already blocked → localStorage covers it
    write('blocks', b => (b.includes(username) ? b : b.concat([username])));
  }

  async function unblock(username) {
    const me = state.session;
    if (!me) return;
    const mine = idOf(me), theirs = idOf(username);
    if (mine && theirs) await sb.from('blocks').delete().eq('blocker', mine).eq('blocked', theirs);
    write('blocks', b => b.filter(u => u !== username));
  }

  // ── Compose (async writes) ──────────────────────────────────────────────────
  // Upload a data: URI or a Blob/File (native video capture hands back a Blob —
  // it must never be inflated to a base64 data-URI first) into the public 'media'
  // bucket under the user's own {uid}/ folder, and hand back its public URL. This
  // is why photos/videos no longer bloat the database — the column just stores
  // the URL. `contentType`/`ext` come from the caller (the recorder's mimeType on
  // web, the native file's type on device) — never assumed to be JPEG.
  async function uploadMedia(source, kind, { contentType, ext, dims, clip, onProgress, sizes } = {}) {
    const me = currentUser();
    if (!me) throw new Error('Not signed in.');
    let blob, type = contentType, extension = ext;
    if (typeof source === 'string') {
      if (!/^data:/.test(source)) return source;      // already a URL → pass through
      blob = await (await fetch(source)).blob();
      type = type || blob.type || 'image/jpeg';
      extension = extension || 'jpg';
    } else {
      blob = source;
      type = type || blob.type || 'application/octet-stream';
      extension = extension || (type.split('/')[1] || 'bin').split(';')[0];
    }
    // Stamp the pixel size into the filename (…-WxH.ext) so the feed can reserve
    // the photo/video's space before it loads (see imageDimsFromUrl) — no extra
    // column, no metadata round-trip. Avatars (fixed-size tiles) skip this.
    const dim = dims && dims.w && dims.h ? `-${dims.w}x${dims.h}` : '';
    // A trimmed clip carries its play-window (start/end, in ms) stamped the same
    // way — before the -WxH segment so imageDimsFromUrl still matches at the end.
    // The feed/lightbox loop just this window (clipWindowFromUrl); no DB column.
    const win = clip && clip.end > clip.start
      ? `-t${Math.round(clip.start * 1000)}-${Math.round(clip.end * 1000)}` : '';
    // Smaller copies sit beside a photo (see uploadPhoto and app.js's
    // sizedSrc): `-hd` in the name says a 640 is there at `.sm.jpg`, `-hm`
    // a 1280 at `.md.jpg` as well. They go up first, so a reader never meets
    // the mark without its copies.
    const mark = sizes?.md ? '-hm' : sizes?.sm ? '-hd' : '';
    const path = `${me.id}/${kind}-${Date.now()}${mark}${win}${dim}.${extension}`;
    for (const k of ['sm', 'md']) {
      if (!sizes?.[k]) continue;
      const copy = typeof sizes[k] === 'string' ? await (await fetch(sizes[k])).blob() : sizes[k];
      const { error: copyErr } = await sb.storage.from('media')
        .upload(path.replace(/\.jpg$/, `.${k}.jpg`), copy, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
      if (copyErr) throw copyErr;
    }
    // Real byte-level progress (videos are the big upload) needs XHR — supabase-js's
    // .upload() runs on fetch with no progress events. We POST straight to the same
    // Storage REST endpoint it would hit, streaming xhr.upload.onprogress to the
    // caller, and fall back to sb.storage.upload() if anything about XHR fails.
    if (onProgress) {
      try {
        await xhrUpload(path, blob, type, onProgress);
        return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
      } catch (e) {
        if (e && e._httpStatus) throw e;   // a real server rejection — don't mask it
        // XHR plumbing failed (offline shim, blocked, etc.) → fall through to fetch.
      }
    }
    const { error } = await sb.storage.from('media')
      // Filenames are versioned (a fresh timestamp each save), so the bytes at a
      // URL never change — cache them for a year to make repeat loads instant.
      .upload(path, blob, { contentType: type, upsert: false, cacheControl: '31536000' });
    if (error) throw error;
    return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
  }

  // POST a blob to Storage with progress. Mirrors supabase-js's own upload request
  // (bucket 'media', the user's bearer token + publishable apikey) so RLS applies
  // identically; the only reason we hand-roll it is xhr.upload.onprogress.
  async function xhrUpload(path, blob, type, onProgress) {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) throw new Error('No session for upload.');
    const endpoint = `${url}/storage/v1/object/media/${path.split('/').map(encodeURIComponent).join('/')}`;
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', endpoint);
      xhr.setRequestHeader('authorization', `Bearer ${token}`);
      xhr.setRequestHeader('apikey', key);
      xhr.setRequestHeader('cache-control', 'max-age=31536000');
      xhr.setRequestHeader('x-upsert', 'false');
      if (type) xhr.setRequestHeader('content-type', type);
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) onProgress(ev.loaded / ev.total);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) { onProgress(1); resolve(); }
        else { const err = new Error(`Upload failed (${xhr.status}).`); err._httpStatus = xhr.status; reject(err); }
      };
      xhr.onerror = () => reject(new Error('Upload network error.'));
      xhr.onabort = () => reject(new Error('Upload aborted.'));
      xhr.send(blob);
    });
  }
  function uploadImage(dataURI, kind, dims) {
    // Already up (a composer photo goes up as it's picked, uploadPhoto).
    if (!/^data:/.test(dataURI || '')) return Promise.resolve(dataURI);
    // Cropped/re-encoded photos, posters, and avatars are always canvas JPEGs —
    // but a Frame GIF rides through untouched (see initPhotoPreview), so read
    // its real MIME off the data URI rather than assuming JPEG.
    const m = /^data:([^;]+);/.exec(dataURI);
    const type = m ? m[1] : 'image/jpeg';
    const ext = type === 'image/gif' ? 'gif' : 'jpg';
    return smallCopy(dataURI, type, dims).then(sm =>
      uploadMedia(dataURI, kind, { contentType: type, ext, dims, sizes: sm ? { sm } : null }));
  }

  /* A composer photo, its files already made (2026-11-07: natively by
     TriaPhotoSizes, else by app.js's photoFiles): `{ full, md?, sm?, dims }`,
     each a Blob or a URL to fetch one from (a native file), or `{ gif, dims }`.
     The composer calls this the moment a photo lands, so by Share it's up. */
  async function uploadPhoto(p, { kind = 'photo', onProgress } = {}) {
    const blob = async (x) => (typeof x === 'string' ? (await fetch(x)).blob() : x);
    if (p.gif) return uploadMedia(await blob(p.gif), kind, { contentType: 'image/gif', ext: 'gif', dims: p.dims, onProgress });
    const sizes = {};
    if (p.sm) sizes.sm = await blob(p.sm);
    if (p.md) sizes.md = await blob(p.md);
    return uploadMedia(await blob(p.full), kind, { contentType: 'image/jpeg', ext: 'jpg', dims: p.dims, sizes, onProgress });
  }

  /* Every picture is served as its own file (2026-11-06, Zoe: "higher res images
     WITHOUT expensive load times"); Supabase's image renderer is gone, it was
     billed per picture and ran out of its quota. A composer photo arrives
     with its own copies (uploadPhoto); anything else sent as a data URI (a
     comment's or a message's photo, a clip's poster) gets a SMALL_EDGE copy
     here, for every place it is drawn small. Only a JPEG with its size known;
     a face is already small. */
  const SMALL_EDGE = 640;
  async function smallCopy(dataURI, type, dims) {
    if (type !== 'image/jpeg' || !dims || Math.max(dims.w, dims.h) <= SMALL_EDGE * 1.25) return null;
    try {
      const img = new Image();
      img.src = dataURI;
      await img.decode();
      const k = SMALL_EDGE / Math.max(img.naturalWidth, img.naturalHeight);
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = cv.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', 0.8);
    } catch { return null; }
  }

  // Best-effort removal of files a refused post already uploaded, so a failed
  // carousel doesn't leave its photos in the bucket with nothing pointing at them.
  function dropUploads(urls) {
    const paths = [];
    for (const u of urls || []) {
      const p = /\/object\/public\/media\/(.+)$/.exec(u || '')?.[1];
      if (!p) continue;
      paths.push(p);   // and its copies (uploadMedia's marks)
      if (/-h[dm][^/]*\.jpg$/.test(p)) paths.push(p.replace(/\.jpg$/, '.sm.jpg'));
      if (/-hm[^/]*\.jpg$/.test(p)) paths.push(p.replace(/\.jpg$/, '.md.jpg'));
    }
    if (paths.length) sb.storage.from('media').remove(paths).catch(() => {});
  }

  /* DAILIES PEOPLE WRITE (daily-questions.sql). An answer to "What should the
     next daily be?" is a note tagged `daily-next`, and the database reads it: a
     question that isn't PG is refused along with its post, and these are the
     words for that. `askedDaily` is the question running on a day, if one is. */
  const dailyAskReady = () => state.dailyAskReady === true;
  const askedDaily = (day) => state.askedDailies.find(q => q.day === day) || null;
  const askedDailyBySlug = (slug) => state.askedDailies.find(q => q.slug === slug) || null;
  const dailyRefusal = (error) => {
    const m = String((error && error.message) || '');
    if (/daily_not_pg/.test(m)) return 'That looks like it breaks our community guidelines, or has a link in it. Try asking it another way.';
    if (/daily_length/.test(m)) return 'A daily is one question, 8 to 120 characters.';
    return null;
  };
  /* A daily suggested any day (daily-suggest.sql): straight into the same
     queue, no post. The database answers a word, and these are its sentences. */
  const dailySuggestReady = () => state.dailySuggestReady === true && !!state.session;
  const SUGGEST_SAID = {
    length: dailyRefusal({ message: 'daily_length' }),
    not_pg: dailyRefusal({ message: 'daily_not_pg' }),
    asked: 'Someone already thought of that one. Got another?',
    full: 'You have three in already. Send more in a few days.',
  };
  async function suggestDaily(question) {
    if (!state.session) return { ok: false, error: 'You need to be signed in.' };
    const { data, error } = await sb.rpc('suggest_daily', { question });
    if (error) return { ok: false, error: null };
    return data === 'ok' ? { ok: true } : { ok: false, error: SUGGEST_SAID[data] || null };
  }

  async function createPost(data, { onProgress } = {}) {
    const me = state.session;
    if (!me) return { ok: false, error: 'You need to be signed in.' };
    const row = { author: idOf(me), type: data.type, tags: data.tags || [] };
    // Three audience levels: 'public' (Anyone, discoverable), 'list' (hand-picked
    // people via post_audience), or 'circle' (mutual friends, the default).
    // Targeted only when the composer picked 'list' AND named at least one person;
    // "choose people" with nobody picked falls back to the whole circle.
    const targetIds = (data.audience === 'list' ? (data.audienceUsers || []) : [])
      .map(idOf).filter(Boolean);
    row.audience = data.audience === 'public'
      ? 'public'
      : (targetIds.length ? 'list' : 'circle');
    // A fourth: a circle you're in (add-circles.sql). The pair goes together or
    // the row is refused (posts_community_shape), and a circle you have left
    // since the composer opened falls back to your friends rather than failing.
    if (data.audience === 'community' && data.communityId && inCommunity(data.communityId)) {
      row.audience = 'community';
      row.community_id = data.communityId;
    }
    if (data.title)    row.title = data.title;
    if (data.url)      row.url = data.url;
    if (data.note)     row.note = data.note;
    if (data.location) row.location = data.location;
    if (data.poll)     row.poll = data.poll;   // { q, options[] }
    if (data.eventDate) row.event_date = data.eventDate;
    if (data.eventTime) row.event_time = data.eventTime;
    if (data.song)     row.song = data.song;   // { title, artist?, art?, apple?, spotify?, youtube?, kind? }
    if (data.moment)   row.moment = true;
    if (data.take)     row.take = data.take;   // { kind, title, year?, by?, art?, link?, src?, id?, rating? }
    if (data.video) {
      try {
        const vExt = /mp4/i.test(data.video.type) ? 'mp4' : /webm/i.test(data.video.type) ? 'webm' : 'mov';
        row.image = await uploadMedia(data.video, 'video', { contentType: data.video.type || 'video/mp4', ext: vExt, dims: data.imageDims, clip: data.clip, onProgress });
        // Best-effort: the feed's #t=0.001 fragment self-paints a first frame even
        // without a stored poster, so a failed/skipped poster upload isn't fatal.
        if (data.poster) row.poster = await uploadImage(data.poster, 'poster', data.imageDims);
      } catch { return { ok: false, error: 'Couldn’t upload the video, try again.' }; }
      // The poster's average colour rides along in the row (no upload) so the feed
      // settles it over its own colour. Best-effort: without it, the neutral box.
      if (data.imageTint) row.tint = data.imageTint;
    } else if (data.images && data.images.length > 1) {
      // A carousel: `data.images` is [{ src, dims, tint }], in the order they deal.
      // One at a time, so a slow connection shows honest progress across the set
      // and a failure part-way leaves the fewest files behind to clean up.
      const set = data.images.slice(0, carouselMax());
      const urls = [];
      try {
        for (let i = 0; i < set.length; i++) {
          urls.push(await uploadImage(set[i].src, 'photo', set[i].dims));
          onProgress?.((i + 1) / set.length);
        }
      } catch {
        dropUploads(urls);
        return { ok: false, error: 'Couldn’t upload the photos, try again.' };
      }
      row.image = urls[0];     // the cover, for every reader that only knows one
      row.images = urls;
      const tints = set.map(s => s.tint || '');
      if (tints[0]) row.tint = tints[0];
      if (tints.some(Boolean)) row.tints = tints;
    } else if (data.image) {
      try { row.image = await uploadImage(data.image, 'photo', data.imageDims); }
      catch { return { ok: false, error: 'Couldn’t upload the photo, try again.' }; }
      // The photo's average colour rides along in the row (no upload) so the feed
      // settles it over its own colour. Best-effort: without it, the neutral box.
      if (data.imageTint) row.tint = data.imageTint;
    }

    const { data: inserted, error } = await sb.from('posts').insert(row).select().single();
    const notDaily = dailyRefusal(error);
    if (notDaily) return { ok: false, error: notDaily };
    if (error && row.moment) {
      // A DB without add-moments.sql refuses the column by name.
      dropUploads([row.image, row.poster, ...(row.images || [])]);
      console.warn('[tria] moment refused:', error.code, error.message);
      const missing = error.code === '42703' || error.code === 'PGRST204';
      // A song Moment before moment-songs.sql: the shape check refuses it.
      if (error.code === '23514' && row.song)
        return { ok: false, error: 'Songs in moments aren’t switched on yet. Share it as Music for now.' };
      return { ok: false, error: missing
        ? 'Moments aren’t switched on yet.'
        : 'Couldn’t share that, try again.' };
    }
    if (error && row.images) {
      // A DB without add-carousels.sql refuses the column by name. Say that rather
      // than "try again", which would only fail the same way, and take the files back.
      dropUploads(row.images);
      console.warn('[tria] carousel refused:', error.code, error.message);
      const missing = error.code === '42703' || error.code === 'PGRST204';
      return { ok: false, error: missing
        ? 'Carousels aren’t switched on yet. Share one photo for now.'
        : 'Couldn’t publish, try again.' };
    }
    if (error && row.take) {
      // A DB without add-takes.sql refuses the column or the type.
      console.warn('[tria] take refused:', error.code, error.message);
      const missing = error.code === '42703' || error.code === 'PGRST204' || error.code === '23514';
      return { ok: false, error: missing
        ? 'Takes aren’t switched on yet.'
        : 'Couldn’t publish, try again.' };
    }
    if (error && row.song) {
      // Same answer as a carousel's: a DB without add-song-posts.sql refuses the
      // column or the type, and "try again" would only fail the same way.
      console.warn('[tria] song post refused:', error.code, error.message);
      const missing = error.code === '42703' || error.code === 'PGRST204' || error.code === '23514';
      return { ok: false, error: missing
        ? 'Music posts aren’t switched on yet.'
        : 'Couldn’t publish, try again.' };
    }
    if (error) return { ok: false, error: 'Couldn’t publish, try again.' };

    // Lock down the audience for a targeted post. If this write fails we undo the
    // post rather than leave it half-shared (a 'list' post with no allowlist would
    // be visible to the author only, which is confusing, not private-as-intended).
    if (targetIds.length) {
      const { error: aerr } = await sb.from('post_audience')
        .insert(targetIds.map(uid => ({ post_id: inserted.id, user_id: uid })));
      if (aerr) {
        await sb.from('posts').delete().eq('id', inserted.id);
        return { ok: false, error: 'Couldn’t set who can see it, try again.' };
      }
      const rows = targetIds.map(uid => ({ postId: inserted.id, userId: uid }));
      write('audience', a => a.filter(x => x.postId !== inserted.id).concat(rows));
    }

    const post = mapPost(inserted, nameMap());
    write('posts', ps => upsert(ps, post, x => x.id === post.id));
    return { ok: true, post };
  }

  // Pass a post along. `note` and `title` empty is a bare repost, either set
  // is a quote.
  //
  // A BARE repost's audience is COPIED from the original and never chosen,
  // except a circle's post, which goes OUT to your friends (bareRepostPlace,
  // Zoe 2026-11-10: in its own circle it was the same post twice in one feed).
  // Nothing widens: the read gate (can_view_original) still decides who reads it. A QUOTE may choose (`audience`,
  // `audienceUsers`, `communityId`, the composer's own answer) when its
  // original is open to everyone (quoteAudience); otherwise it is copied too.
  // repost-audience.sql holds the same rule, so a hand-rolled request can't
  // do better. Worth knowing before a bug report: a 'circle' post's repost
  // reaches only the INTERSECTION of your circle and theirs, because the
  // reader still has to pass can_view_original on the original. That can be
  // nobody. It is the correct answer rather than something to route around.
  async function createRepost(postId, { note, title, audience, audienceUsers, communityId } = {}) {
    const me = state.session;
    if (!me) return { ok: false, error: 'Sign in first.' };
    const seed = byId(state.posts).get(postId);
    const target = originalOf(seed) || seed;      // a chain collapses to its first
    if (!target) return { ok: false, error: 'That post isn’t here any more.' };

    const body = String(note || '').trim();
    const head = String(title || '').trim();
    const quote = !!(body || head);
    const q = quoteAudience(target);
    if (quote ? !q : !canRepost(target)) return { ok: false, error: 'That post can’t be reposted.' };

    const row = { author: idOf(me), type: 'repost', repost_of: target.id, tags: [] };
    let targetIds = [];
    let place = q ? q.place : bareRepostPlace(target);
    if (quote && q.open && audience) {
      // createPost's coercions: "Choose people" with nobody chosen is your
      // circle, and a circle you've left since the composer opened is too.
      targetIds = (audience === 'list' ? (audienceUsers || []) : []).map(idOf).filter(Boolean);
      place = audience === 'public' ? { mode: 'public' }
        : targetIds.length ? { mode: 'list' }
        : audience === 'community' && communityId && inCommunity(communityId)
          ? { mode: 'community', community: communityId }
          : { mode: 'circle' };
    }
    // Never back into the circle it was said in (Zoe, 2026-11-10): that is
    // the same feed twice. The composer doesn't offer it; this is the rule.
    if (place.mode === 'community' && place.community === target.communityId)
      place = { mode: 'circle' };
    if (place.mode === 'community' && !inCommunity(place.community))
      return { ok: false, error: 'Join the circle to post in it.' };
    row.audience = place.mode;
    if (place.mode === 'community') row.community_id = place.community;
    if (body) row.note = body;
    if (head) row.title = head;

    const { data: inserted, error } = await sb.from('posts').insert(row).select().single();
    if (error) {
      // The unique index on bare rows: a double tap, or two devices. Not a
      // failure, the repost they wanted already exists.
      if (!quote && /duplicate|unique/i.test(error.message || ''))
        return { ok: true, post: null };
      // The toast can only say "try again", which is the right words for a reader
      // and useless for anyone debugging. The real Postgres message is the whole
      // diagnosis — 42703 means reposts.sql hasn't run, a policy violation means
      // it has but the audience or the target is wrong — so log it, the same way
      // core() logs a failed read rather than swallowing it.
      console.warn('[tria] repost failed:', error.code || '', error.message || error);
      return { ok: false, error: 'Couldn’t repost, try again.' };
    }
    // A quote to hand-picked people: the allowlist, or no quote at all, for
    // createPost's reason (a 'list' row with no list is visible to its author only).
    if (targetIds.length) {
      const { error: aerr } = await sb.from('post_audience')
        .insert(targetIds.map(uid => ({ post_id: inserted.id, user_id: uid })));
      if (aerr) {
        await sb.from('posts').delete().eq('id', inserted.id);
        return { ok: false, error: 'Couldn’t set who can see it, try again.' };
      }
      const rows = targetIds.map(uid => ({ postId: inserted.id, userId: uid }));
      write('audience', a => a.filter(x => x.postId !== inserted.id).concat(rows));
    }
    const post = mapPost(inserted, nameMap());
    write('posts', ps => upsert(ps, post, x => x.id === post.id));
    return { ok: true, post };
  }

  // Take back a BARE repost, from everywhere it was passed (see myBare). A
  // quote is an ordinary post of yours and comes out through deletePost, from
  // its own ••• menu, like anything else you wrote.
  async function undoRepost(postId) {
    const seed = byId(state.posts).get(postId);
    const mine = myBare(state.posts).get((seed && seed.repostOf) || postId) || [];
    if (!mine.length) return { ok: true };
    const ids = mine.map(p => p.id);
    const { error } = await sb.from('posts').delete().in('id', ids);
    if (error) return { ok: false, error: 'Couldn’t undo that, try again.' };
    write('posts', ps => ps.filter(p => !ids.includes(p.id)));
    return { ok: true };
  }

  async function deletePost(id) {
    const me = state.session;
    const i = state.posts.findIndex(p => p.id === id);
    if (i < 0 || state.posts[i].author !== me)
      return { ok: false, error: 'That post isn’t yours to delete.' };
    const { error } = await sb.from('posts').delete().eq('id', id);
    if (error) return { ok: false, error: 'Couldn’t delete, try again.' };
    // The reposts of this post go too. The DB does this itself (repost_of
    // cascades), so this is the cache catching up rather than a second policy —
    // but without it the world holds reposts pointing at nothing until the next
    // pull, and `visibleRepost` would be the only thing hiding them.
    write('posts', ps => ps.filter(p => p.repostOf !== id));
    write('posts', ps => ps.filter(p => p.id !== id));
    // Read the thread's ids BEFORE the comments go: a comment like knows its
    // comment and not its post, so this is the only moment the link exists.
    const thread = new Set(commentsFor(id).map(c => c.id));
    write('commentLikes', xs => xs.filter(x => !thread.has(x.commentId)));
    write('comments', cs => cs.filter(c => c.postId !== id));
    write('likes', xs => xs.filter(x => x.postId !== id));
    write('headcount', xs => xs.filter(x => x.postId !== id));
    write('pollVotes', xs => xs.filter(x => x.postId !== id));
    write('audience', xs => xs.filter(x => x.postId !== id));
    // And the pin, if this post was one. A pin at a post that no longer exists
    // draws nothing (the readers drop what they can't resolve), but leaving it
    // in the row silently spends a slot: you'd be at four pins with three cards
    // showing and no way to see which one is the ghost. Only your own posts
    // reach this function, so the pin being pruned is always your own.
    const mine = currentUser();
    if (mine && (mine.pins || []).some(e => e.k === 'post' && e.id === id))
      await setPins(mine.pins.filter(e => !(e.k === 'post' && e.id === id)));
    return { ok: true };
  }

  // Point a post's allowlist at exactly `userIds`, expressed against the DATABASE
  // rather than against the cache: `.not(user_id, in, ...)` drops whoever is no
  // longer chosen even if the cache never held their row, so a partial read can't
  // leave somebody reading a post they were just taken off.
  //
  // REMOVALS LAND FIRST, and that is the whole ordering argument. The one request
  // that can fail between the two leaves the list too NARROW (someone you meant
  // to add can't see it yet) instead of too WIDE (someone you meant to remove
  // still can), and the caller returns the error with the editor still open on
  // the pick, so a retry finishes it. The upsert is what lets the delete be
  // surgical: the names you kept are still there and are not churned.
  async function setAudienceRows(postId, userIds) {
    let del = sb.from('post_audience').delete().eq('post_id', postId);
    if (userIds.length) del = del.not('user_id', 'in', `(${userIds.join(',')})`);
    const { error: derr } = await del;
    if (derr) return { ok: false, error: 'Couldn’t set who can see it, try again.' };
    const keep = new Set(userIds);
    write('audience', a => a.filter(x => x.postId !== postId || keep.has(x.userId)));
    if (!userIds.length) return { ok: true };
    const { error } = await sb.from('post_audience')
      .upsert(userIds.map(uid => ({ post_id: postId, user_id: uid })),
              { onConflict: 'post_id,user_id', ignoreDuplicates: true });
    if (error) return { ok: false, error: 'Couldn’t set who can see it, try again.' };
    write('audience', a => a.filter(x => x.postId !== postId)
      .concat(userIds.map(uid => ({ postId, userId: uid }))));
    return { ok: true };
  }

  /* An activity's chat and its invite list are ONE THING (add-activity-chats.sql),
     under two different rules: a hand-picked plan's chat is everyone invited, a
     circle or public plan's is whoever answered going or maybe.

     The post_audience triggers keep the first rule in step by themselves — put a
     name on a 'list' plan and they join the chat, take one off and they leave —
     so an edit that only changes WHO is picked needs nothing here. What the
     triggers cannot see is the RULE ITSELF moving, because no row says which one
     applies: dropping a plan's allowlist deletes every audience row and so empties
     the chat down to the host, taking the people who are going with it, and
     picking a list on a circle plan leaves whoever had answered sitting in a chat
     for a plan they can no longer open.

     So this reconciles the crossing, and only the crossing, through the two
     host-only RPCs the chat's own member screen already uses. BEST EFFORT on
     purpose: the visibility this follows has already landed, a roster is the one
     thing the host can put right by hand in that screen, and failing the save over
     it would be the tail wagging the dog. */
  async function syncActivityChat(post, wasList, nowList) {
    if (!post || post.type !== 'activity' || wasList === nowList) return;
    const c = state.chats.find(x => x.kind === 'activity' && x.postId === post.id);
    if (!c) return;                       // posted before the migration: no chat
    const me = state.session;
    // Read the roster BEFORE deciding what to do to it, and again after. The
    // allowlist writes above have already moved it by trigger, and a cache that
    // has been sitting since boot would work off a list the server has moved on
    // from — which on the removing branch means quietly leaving somebody in.
    await reloadChats();
    if (nowList) {
      // The allowlist is the roster now. Whoever had answered but wasn't picked
      // comes out (remove_chat_member clears an audience row too; they have none).
      const invited = new Set(audienceOf(post.id));
      for (const m of chatMembers(c.id)) {
        if (m.user === me || invited.has(m.user)) continue;
        const { error } = await sb.rpc('remove_chat_member', { p_chat: c.id, p_user: m.userId });
        if (error) console.warn('[tria] chat reconcile (remove):', error.message || error);
      }
    } else {
      // The answers are the roster now, and the allowlist's delete trigger has
      // just emptied the chat down to the host — so everyone going or maybe goes
      // back in. Filtered to friends: add_chat_members refuses the whole call if
      // one name isn't mutual, and a guest can be unfriended and still coming.
      const ids = rsvpsFor(post.id)
        .filter(h => (h.status === 'going' || h.status === 'maybe') && h.user !== me && isFriend(h.user))
        .map(h => idOf(h.user)).filter(Boolean);
      if (ids.length) {
        const { error } = await sb.rpc('add_chat_members', { p_chat: c.id, p_members: ids });
        if (error) console.warn('[tria] chat reconcile (add):', error.message || error);
      }
    }
    await reloadChats();
  }

  // Edit one of your own posts: the TEXT (title / url / note / tags) and, since
  // the editor grew the composer's lock, WHO CAN SEE IT. Type and image are fixed.
  // An empty value clears the field; an omitted field is left — and an omitted
  // `audience` leaves both the column and the allowlist entirely alone, which is
  // what every save that didn't touch the lock sends.
  async function updatePost(id, data) {
    const me = state.session;
    const i = state.posts.findIndex(p => p.id === id);
    if (i < 0 || state.posts[i].author !== me)
      return { ok: false, error: 'That post isn’t yours to edit.' };
    const before = state.posts[i];
    const patch = {};
    const COLS = { title: 'title', url: 'url', note: 'note', location: 'location',
                   eventDate: 'event_date', eventTime: 'event_time' };
    for (const k of Object.keys(COLS)) {
      if (k in data) patch[COLS[k]] = data[k] || null;
    }
    if ('tags' in data) patch.tags = data.tags || [];
    // A Take's subject and stars are written whole, like the song's shape.
    if ('take' in data && before.take && data.take && data.take.title) patch.take = data.take;

    // The same coercion createPost states, and it has to be stated twice because
    // both doors write the column: "choose people" with nobody chosen is your
    // circle, since an empty allowlist is a post only you can read.
    let targetIds = null;
    // A circle's post stays in its circle: the editor shows no lock for one, and
    // an audience that arrives anyway is not this door's to move.
    if (before.communityId) delete data.audience;
    if ('audience' in data) {
      targetIds = (data.audience === 'list' ? (data.audienceUsers || []) : [])
        .map(idOf).filter(Boolean);
      patch.audience = data.audience === 'public' ? 'public'
        : (targetIds.length ? 'list' : 'circle');
    }
    const wasList = (before.audience || 'circle') === 'list';
    const nowList = targetIds ? patch.audience === 'list' : wasList;

    /* THE TWO WRITES ARE ORDERED BY DIRECTION, so a save that dies half-way is
       never a post nobody can read.

       Narrowing TO a list writes the allowlist FIRST: until the column flips the
       rows are inert (can_view_post only consults them for 'list'), and if the
       post was already a list they ARE the change, so a failed column write has
       still landed the right thing. Widening OFF a list writes the column FIRST
       and drops the rows after: a failure before the column leaves everything as
       it was, and stray rows under 'circle' or 'public' are read by nothing and
       are cleared the next time the lock moves.

       The other way round is the one arrangement that bites: 'list' with an empty
       allowlist is the post silently gone for everyone but you — the same state
       createPost rolls a whole insert back to avoid. */
    if (targetIds && nowList) {
      const res = await setAudienceRows(id, targetIds);
      if (!res.ok) return res;
    }

    const { data: updated, error } = await sb.from('posts').update(patch).eq('id', id).select().single();
    if (error) return { ok: false, error: dailyRefusal(error) || 'Couldn’t save, try again.' };
    const fresh = mapPost(updated, nameMap());
    // map, not upsert: if the post isn't in the world we just read it was
    // deleted somewhere else, and an edit shouldn't resurrect it.
    write('posts', ps => ps.map(p => (p.id === id ? fresh : p)));
    if (targetIds && !nowList) await setAudienceRows(id, []);
    if (targetIds) await syncActivityChat(fresh, wasList, nowList);
    return { ok: true, post: fresh };
  }

  // ── Comments (async writes) ─────────────────────────────────────────────────
  const commentsFor = (postId) => rowsFor(state.comments, postId);

  // `photo` is optional: { src, dims } off the comment bar, where `src` is a
  // data URI — a JPEG the bar already re-encoded, or a GIF's original bytes —
  // and `dims` its pixel size, stamped into the filename like a post photo's.
  // `parentId` makes it a reply (comment-replies.sql): the comment it answers,
  // on the same post. Sent only when there is one, so a database without the
  // column still takes every comment.
  async function addComment(postId, text, photo = null, parentId = null) {
    const me = state.session;
    if (!me) return { ok: false, error: 'You need to be signed in.' };
    text = String(text || '').trim();
    if (!text && !photo) return { ok: false, error: 'Say something first.' };
    const post = state.posts.find(p => p.id === postId);
    if (!post) return { ok: false, error: 'That post no longer exists.' };
    // Comments open on a PUBLIC post to anyone who can see it (canReact) —
    // Discover only builds relationships if strangers can say something.
    // (RLS permits the insert either way; this is the product rule.)
    if (!canReact(post))
      return { ok: false, error: 'You can only comment on friends’ posts.' };

    // The picture goes up FIRST, so the row is never written pointing at a file
    // that isn't there. `image` is only sent when there is one: a DB without the
    // column (add-comment-images.sql) still takes every text comment.
    const row = { post_id: postId, author: idOf(me), body: text };
    if (parentId) {
      if (!state.comments.some(c => c.id === parentId && c.postId === postId))
        return { ok: false, error: 'That comment is gone.' };
      row.parent_id = parentId;
    }
    if (photo) {
      try { row.image = await uploadImage(photo.src, 'comment', photo.dims); }
      catch { return { ok: false, error: 'Couldn’t upload the photo, try again.' }; }
    }
    const { data: c, error } = await sb.from('comments').insert(row).select().single();
    if (error) {
      if (row.image) {
        console.warn('[tria] comment with a photo refused:', error.code, error.message);
        // Don't leave the upload behind with nothing pointing at it.
        const path = /\/object\/public\/media\/(.+)$/.exec(row.image);
        if (path) sb.storage.from('media').remove([decodeURIComponent(path[1])]).catch(() => {});
      }
      return { ok: false, error: 'Couldn’t post your comment, try again.' };
    }
    const added = { id: c.id, postId, author: me, text, image: c.image || null,
                    date: dateOf(c.created_at), _ts: c.created_at, parentId: c.parent_id || null };
    write('comments', cs => upsert(cs, added, x => x.id === added.id));
    return { ok: true, comment: added };
  }

  async function deleteComment(id) {
    const me = state.session;
    const i = state.comments.findIndex(c => c.id === id);
    if (i < 0 || state.comments[i].author !== me)
      return { ok: false, error: 'That comment isn’t yours to delete.' };
    const { error } = await sb.from('comments').delete().eq('id', id);
    if (error) return { ok: false, error: 'Couldn’t delete, try again.' };
    // What answered it now answers what it answered (comments_reparent).
    const up = state.comments[i].parentId || null;
    write('comments', cs => cs.filter(c => c.id !== id)
      .map(c => (c.parentId === id ? { ...c, parentId: up } : c)));
    write('commentLikes', xs => xs.filter(x => x.commentId !== id));
    return { ok: true };
  }

  // ── Editing your own comment (supabase/comment-edit.sql, 2026-10-29) ────────
  // Holding your comment offers Edit beside Delete, and only once the function
  // is live: asked once a session with a comment that cannot exist, which the
  // live function refuses in its own words (42501) and a database without it
  // answers PGRST202. Until then the hold offers Delete alone.
  let commentEdit = null, commentEditAsking = false;
  function probeCommentEdit() {
    if (commentEdit !== null || commentEditAsking || !state.session) return;
    commentEditAsking = true;
    sb.rpc('edit_comment', { p_comment: '00000000-0000-0000-0000-000000000000', p_body: 'x' })
      .then(({ error }) => { commentEdit = !error || !isMissing(error); })
      .catch(() => {})
      .finally(() => { commentEditAsking = false; });
  }
  const commentEditReady = () => commentEdit === true;

  // ── Replies in comments (supabase/comment-replies.sql, 2026-12-12) ──────────
  // Asked once a session of comment_replies(), which answers PGRST202 before
  // the file; until then a comment has no Reply.
  let commentReplies = null, repliesAsking = false;
  function probeCommentReplies() {
    if (commentReplies !== null || repliesAsking) return;
    repliesAsking = true;
    sb.rpc('comment_replies')
      .then(({ data, error }) => {
        if (!error) commentReplies = data === true;
        else if (isMissing(error)) commentReplies = false;
      })
      .catch(() => {})
      .finally(() => { repliesAsking = false; });
  }
  const commentRepliesReady = () => commentReplies === true;

  async function editComment(id, text) {
    const me = state.session;
    const c = state.comments.find(x => x.id === id);
    if (!c || c.author !== me) return { ok: false, error: 'That comment isn’t yours to edit.' };
    text = String(text || '').trim();
    if (!text && !c.image) return { ok: false, error: 'Say something first.' };
    if (text === c.text) return { ok: true, comment: c };
    const { error } = await sb.rpc('edit_comment', { p_comment: id, p_body: text });
    if (error) {
      if (isMissing(error)) commentEdit = false;
      return { ok: false, error: 'Couldn’t save your edit, try again.' };
    }
    const edited = { ...c, text };
    write('comments', cs => cs.map(x => (x.id === id ? edited : x)));
    return { ok: true, comment: edited };
  }

  // ── Comment likes (the same private signal, to whoever wrote the comment) ────
  // Every rule a post like has, one level down. RLS hands me every like on a
  // comment I wrote and only my own row on anyone else's, so the count is
  // meaningful to the comment's author alone — not to the post's author, who
  // owns the post and not the replies under it.
  const commentLikesReady = () => !!state.commentLikesReady;
  const commentLikesFor = (commentId) => groupOf(state.commentLikes, 'commentId').get(commentId) || NO_ROWS;
  const commentLikeCount = (commentId) => commentLikesFor(commentId).length;
  const commentLikedByMe = (commentId) => commentLikesFor(commentId).some(x => x.user === state.session);

  // Toggle my like on a comment. Open to exactly the people who may comment on
  // the post (a friend's, or any public one) and never on your own comment,
  // which is also refused by the insert policy.
  async function toggleCommentLike(commentId) {
    const me = state.session;
    if (!me || !state.commentLikesReady) return { ok: false };
    const c = state.comments.find(x => x.id === commentId);
    if (!c || c.author === me) return { ok: false };
    const post = state.posts.find(p => p.id === c.postId);
    if (!post) return { ok: false };
    if (!canReact(post)) return { ok: false };
    const mine = idOf(me);
    const same = x => x.commentId === commentId && x.user === me;
    const has = commentLikedByMe(commentId);
    if (has) {
      const { error } = await sb.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', mine);
      if (error) return { ok: false };
      write('commentLikes', xs => xs.filter(x => !same(x)));
    } else {
      const { error } = await sb.from('comment_likes').insert({ comment_id: commentId, user_id: mine });
      if (error && !/duplicate|unique/i.test(error.message)) return { ok: false };
      const row = { commentId, user: me, _ts: new Date().toISOString() };
      write('commentLikes', xs => upsert(xs, row, same));
    }
    return { ok: true, liked: !has };
  }

  // ── Likes (a private signal to the author) ──────────────────────────────────
  // likesFor only ever returns what the cache holds, which RLS has already
  // filtered: for your own post that's the full set (count + who); for anyone
  // else's it's at most your own row. So likeCountFor is meaningful only to the
  // author — exactly the point.
  const likesFor = (postId) => rowsFor(state.likes, postId);
  const likeCountFor = (postId) => likesFor(postId).length;
  const likedByMe = (postId) => !!mineIn(state.likes, postId);

  // Toggle my like. You can't like your own post (the heart is the author's
  // window onto who liked, not a self-like). Open on a friend's post AND on any
  // public post — a like leaks nothing to the room either way, since RLS shows
  // the count only to the author.
  async function toggleLike(postId) {
    const me = state.session;
    if (!me) return { ok: false };
    const post = state.posts.find(p => p.id === postId);
    if (!post || post.author === me) return { ok: false };
    if (!canReact(post)) return { ok: false };
    const mine = idOf(me);
    const has = likedByMe(postId);
    if (has) {
      const { error } = await sb.from('likes').delete().eq('post_id', postId).eq('user_id', mine);
      if (error) return { ok: false };
      write('likes', xs => xs.filter(x => !(x.postId === postId && x.user === me)));
    } else {
      const { error } = await sb.from('likes').insert({ post_id: postId, user_id: mine });
      if (error && !/duplicate|unique/i.test(error.message)) return { ok: false };
      const row = { postId, user: me, _ts: new Date().toISOString() };
      write('likes', xs => upsert(xs, row, x => x.postId === postId && x.user === me));
    }
    return { ok: true, liked: !has };
  }

  // ── A like, as the post card's heart writes it ──────────────────────────────
  // A like is a heart and nothing else since 2026-10-22 (Zoe: "remove the other
  // types of reactions other than liking"). add-reactions.sql's `reaction`
  // column is still in the table and is never read or written, so a row left as
  // a thumbs up before then reads as the like it also was.
  // Whether a post can carry a song (add-song-posts.sql). Until then the
  // compose dial offers no Music row and the composer no song button.
  const songsReady = () => !!state.songsReady;
  // Whether a post can be a Moment (add-moments.sql). Until then the New
  // sheet keeps its Music row and offers no Moment.
  const momentsReady = () => !!state.momentsReady;
  // Whether a post can be a Take (add-takes.sql). Until then the composer has
  // no Take button.
  const takesReady = () => !!state.takesReady;
  const reactionOf = (postId) => mineIn(state.likes, postId) ? 'heart' : null;

  // Like a post ('heart') or take the like back (null).
  async function setReaction(postId, reaction) {
    const me = state.session;
    if (!me) return { ok: false };
    const post = state.posts.find(p => p.id === postId);
    if (!post || post.author === me) return { ok: false };
    if (!canReact(post)) return { ok: false };
    const mine = idOf(me);
    const same = x => x.postId === postId && x.user === me;
    const had = mineIn(state.likes, postId);
    if (!reaction) {
      if (!had) return { ok: true, reaction: null };
      const { error } = await sb.from('likes').delete().eq('post_id', postId).eq('user_id', mine);
      if (error) return { ok: false };
      write('likes', xs => xs.filter(x => !same(x)));
      return { ok: true, reaction: null };
    }
    if (had) return { ok: true, reaction: 'heart' };
    const { error } = await sb.from('likes').insert({ post_id: postId, user_id: mine });
    // Already liked from another device, which this cache hasn't heard yet.
    if (error && !/duplicate|unique/i.test(error.message)) return { ok: false };
    write('likes', xs => upsert(xs, { postId, user: me, _ts: new Date().toISOString() }, same));
    return { ok: true, reaction: 'heart' };
  }


  // ── Headcount (who's in, on an activity) ────────────────────────────────────
  // The public counterpart to likes: every row is readable, so anyone who can
  // see the activity sees the count and the names. You can raise or lower only
  // your own hand, and — like commenting — it's a friends-only gesture. The
  // author hosts rather than RSVPs, so their own hand stays out of the list.
  // The HEADCOUNT is the yeses. A maybe or a "can't go" is an answer, not a
  // head, so it is in rsvpsFor and never in the number on the card.
  const headcountFor = (postId) => rowsFor(state.headcount, postId).filter(h => h.status === 'going');
  const rsvpsFor = (postId) => rowsFor(state.headcount, postId);
  const myRsvp = (postId) => { const r = mineIn(state.headcount, postId); return r ? r.status : null; };

  // The one gesture deliberately NOT opened to public posts (likes, comments and
  // poll votes all were): a public activity carries a place and a time, and
  // joining it is a real-world act, not a signal. Anyone may SEE a public
  // activity; only the circle shows up to it.
  // Answer, change your answer, or take it back (status null). Since 1.7 the
  // answer also decides a circle or public activity's chat, which the database
  // does on its own (add-activity-chats.sql) and the channel reports back.
  async function setRsvp(postId, status) {
    const me = state.session;
    if (!me) return { ok: false };
    const post = state.posts.find(p => p.id === postId);
    if (!post || post.author === me || !isFriend(post.author)) return { ok: false };
    const mine = idOf(me);
    const had = mineIn(state.headcount, postId);
    const same = x => x.postId === postId && x.user === me;
    if (!status) {
      if (!had) return { ok: true, status: null };
      const { error } = await sb.from('headcount').delete().eq('post_id', postId).eq('user_id', mine);
      if (error) return { ok: false };
      write('headcount', xs => xs.filter(x => !same(x)));
      return { ok: true, status: null };
    }
    let error = null;
    if (had) {
      ({ error } = await sb.from('headcount').update({ status }).eq('post_id', postId).eq('user_id', mine));
    } else {
      ({ error } = await sb.from('headcount').insert({ post_id: postId, user_id: mine, status }));
      // A database without the column still takes a plain yes.
      if (error && error.code === '42703' && status === 'going')
        ({ error } = await sb.from('headcount').insert({ post_id: postId, user_id: mine }));
      if (error && /duplicate|unique/i.test(error.message)) error = null;
    }
    if (error) return { ok: false };
    const row = { postId, user: me, status, _ts: had ? had._ts : new Date().toISOString() };
    write('headcount', xs => upsert(xs, row, same));
    // The answer may have put me in (or out of) the activity's chat. The channel
    // would say so too; asking now is what makes the page follow without a wait.
    if (state.chatsReady && state.activityChats.includes(postId)) queueChatReload();
    return { ok: true, status };
  }

  // ── Polls ────────────────────────────────────────────────────────────────────
  // A poll's choices live on the post (post.poll = { q, options[] }); the votes
  // live in state.pollVotes, public like headcount. A poll closes 24h after it's
  // posted — closedAt is the single source of truth, mirrored by the RLS write
  // guard so a closed poll rejects votes at the database too.
  const POLL_MS = 24 * 60 * 60 * 1000;
  const pollClosesAt = (post) => new Date(new Date(post._ts).getTime() + POLL_MS);
  const pollClosed = (post) => Date.now() >= pollClosesAt(post).getTime();
  const pollVotesFor = (postId) => rowsFor(state.pollVotes, postId);
  // My choice on a poll, or null if I haven't voted.
  function myPollVote(postId) {
    const v = mineIn(state.pollVotes, postId);
    return v ? v.choice : null;
  }

  // Cast or change my vote. Single-select: upsert on (post_id, user_id) so a
  // second pick overwrites the first. Blocked once the poll has closed (the RLS
  // guard is the real fence; this is the fast local one). Unlike RSVPs, the
  // author may vote in their own poll.
  async function votePoll(postId, choice) {
    const me = state.session;
    if (!me) return { ok: false };
    const post = state.posts.find(p => p.id === postId);
    if (!post || !post.poll) return { ok: false };
    // Voting sits with likes and comments, not with RSVPs: a poll made public is
    // asking the wider room, so anyone who can see it can answer it. A circle
    // poll stays friends-only. Unlike an RSVP, the author may vote in their own.
    if (!canReact(post))
      return { ok: false };
    const n = (post.poll && post.poll.options || []).length;
    if (!(choice >= 0 && choice < n)) return { ok: false };
    if (pollClosed(post)) return { ok: false, error: 'This poll has closed.' };
    const mine = idOf(me);
    const { error } = await sb.from('poll_votes')
      .upsert({ post_id: postId, user_id: mine, choice }, { onConflict: 'post_id,user_id' });
    if (error) return { ok: false };
    // One row per voter, so changing a vote and casting one are the same write.
    const row = { postId, user: me, choice, _ts: new Date().toISOString() };
    write('pollVotes', xs => upsert(xs, row, x => x.postId === postId && x.user === me));
    return { ok: true };
  }

  // ── Notifications (derived, no table) ───────────────────────────────────────
  // Everything notification-worthy is already in the cache: comments, likes and
  // hands-up on MY posts (RLS hands the author every like row on their own
  // posts, and the rest is world-readable). So the tab is a pure read — newest
  // first — with no extra storage and nothing to mark, sync or badge.
  function notifications() {
    const me = state.session;
    if (!me) return [];
    const mine = new Set(state.posts.filter(p => p.author === me).map(p => p.id));
    const evts = [];
    // "@me" in someone's text counts as a mention only when it would render as
    // one (same rule as the app's richText: the author must be my friend).
    const mentionRe = new RegExp(`(^|[^\\w@])@${me}\\b`);
    const mentionsMe = (text, author) =>
      author !== me && mentionRe.test(text || '') && areFriends(author, me);
    // A reply to something I said is a reply first, wherever it is.
    const saidByMe = new Set(state.comments.filter(c => c.author === me).map(c => c.id));
    for (const c of state.comments) {
      if (c.parentId && saidByMe.has(c.parentId) && c.author !== me)
        evts.push({ kind: 'reply', postId: c.postId, commentId: c.id, user: c.author, text: c.text, image: c.image, _ts: c._ts || '' });
      else if (mine.has(c.postId) && c.author !== me)
        evts.push({ kind: 'comment', postId: c.postId, commentId: c.id, user: c.author, text: c.text, image: c.image, _ts: c._ts || '' });
      else if (mentionsMe(c.text, c.author))
        evts.push({ kind: 'mention', postId: c.postId, commentId: c.id, user: c.author, text: c.text, _ts: c._ts || '' });
    }
    for (const p of state.posts)
      if (mentionsMe(p.note, p.author))
        evts.push({ kind: 'mention', postId: p.id, user: p.author, text: p.note, _ts: p._ts || '' });
    for (const l of state.likes)
      if (mine.has(l.postId) && l.user !== me)
        evts.push({ kind: 'like', postId: l.postId, user: l.user, _ts: l._ts || '' });
    // Likes on MY comments, which RLS hands me in full. Filed against the post
    // the comment sits under, so the row walks to that thread, and carrying the
    // comment's words so the row says which of your replies it was.
    if (state.commentLikes.length) {
      const said = new Map(state.comments.filter(c => c.author === me).map(c => [c.id, c]));
      for (const l of state.commentLikes) {
        const c = said.get(l.commentId);
        if (c && l.user !== me)
          evts.push({ kind: 'commentlike', postId: c.postId, commentId: c.id, user: l.user, text: c.text, _ts: l._ts || '' });
      }
    }
    // A yes and a maybe are news for the host; a "can't go" waits on the guest list.
    for (const h of state.headcount)
      if (mine.has(h.postId) && h.user !== me && h.status !== 'cant')
        evts.push({ kind: h.status === 'maybe' ? 'maybe' : 'going', postId: h.postId, user: h.user, _ts: h._ts || '' });
    // Poll votes on MY polls (public like headcount). Updates-only, no push —
    // a vote is quieter than a comment, so it lands in the ledger but never
    // buzzes a device.
    for (const v of state.pollVotes)
      if (mine.has(v.postId) && v.user !== me)
        evts.push({ kind: 'vote', postId: v.postId, user: v.user, _ts: v._ts || '' });
    // Someone passed one of my posts along. The event is filed against the
    // ORIGINAL, not against their repost row, so tapping it spotlights my own
    // post on my own profile the way a like or a comment does. A quote reads the
    // same in the ledger and carries its sentence, the way a comment does.
    for (const p of state.posts)
      if (p.repostOf && mine.has(p.repostOf) && p.author !== me)
        evts.push({ kind: 'repost', postId: p.repostOf, user: p.author,
                    // A quote is its own post with its own words, so the row
                    // opens the quote; a bare repost has nothing but the original.
                    quoteId: p.note ? p.id : null,
                    text: p.note || '', _ts: p._ts || '' });
    // Someone adding you is news, and news belongs in the ledger — dated, ageing
    // down the list like everything else here. It used to be drawn as a standing
    // row pinned above this list with an "Add back" button on it, which never
    // left: on a public account, where nothing is pending and there is nothing to
    // answer, that put a permanent chore on the page for the crime of being
    // followed. Three things stay out:
    //   · a PENDING request (private account, waiting on my answer) — it's still
    //     pinned above with Accept / Ignore, and one event mustn't sit in two
    //     places at once. It files itself here once it's settled.
    //   · anyone I've DECLINED, forever, however often they re-add me.
    //   · an edge with no stamp — every row that predates friend-declines.sql.
    //     Announcing history nobody was told about at the time would dump your
    //     whole circle at the top of Updates the day the migration ran.
    // Adding someone back does NOT retract their row: a ledger is a record, and a
    // line that deletes itself the moment you answer it is the pinned-forever bug
    // wearing the opposite coat.
    const pending = new Set(requestsReceived());
    const turnedDown = new Set(declined());
    for (const u of Object.keys(state.friends)) {
      if (u === me || pending.has(u) || turnedDown.has(u)) continue;
      const theirs = edgeTs(u, me);
      if (!theirs) continue;
      // `back` when THEY were the one answering — their edge is the later of the
      // pair. It is only a wording difference, so it rides on the event rather
      // than being re-derived in the view.
      const ours = edgeTs(me, u);
      evts.push({ kind: 'follow', user: u, back: !!ours && theirs > ours, _ts: theirs });
    }
    // Someone joining a circle I host (Zoe, 2026-10-23). The whole roster is in
    // the cache with its joined_at, so this is a read like everything above. My
    // own row is the circle being started, not news.
    if (state.communities.length) {
      const rosters = groupOf(state.communityMembers, 'communityId');
      for (const c of state.communities) {
        if (c.owner !== me) continue;
        for (const m of rosters.get(c.id) || NO_ROWS)
          if (m.user !== me && m._ts)
            evts.push({ kind: 'circlejoin', communityId: c.id, user: m.user, _ts: m._ts });
      }
    }
    return evts.sort((a, b) => (a._ts < b._ts ? 1 : a._ts > b._ts ? -1 : 0));
  }

  /* ── Chats (1.7) ────────────────────────────────────────────────────────────
     Direct messages, groups and (from stage 2) activity chats. Every rule about
     who may talk to whom lives in supabase/add-chats.sql; RLS hands this cache
     only the chats I am in, so like posts, the cache IS the permission.

     They load with the world and then stay LIVE on one Realtime channel while
     signed in: a message or a heart is applied straight from the change feed,
     and anything about membership (a new chat, someone joining, a request
     answered) re-reads the four chat tables rather than being patched by hand.
     Every one of those paths goes through write(), including the re-read, which
     takes part in the journal exactly the way loadWorld does.

     A pre-migration database answers these reads with an error, which leaves
     `chatsReady` false and every list empty. The Chats page says so rather than
     offering a new-chat button that can only fail. */
  const isMissing = (error) => !!error &&
    (error.code === 'PGRST205' || error.code === 'PGRST202' || error.code === '42P01');

  async function readChats() {
    // A signed-out read (the public site) has no chats to be in, and anon can't
    // call the RPC at all (a 404 in the console on every visit). Asked of the
    // auth client rather than state.session, which a sign-in's own load hasn't
    // set yet.
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      const none = { data: [], error: null };
      return [none, none, none, none, none];
    }
    return Promise.all([
      readAll('chats', ['created_at', 'id']),
      readAll('chat_members', ['chat_id', 'user_id']),
      readAll('messages', ['created_at', 'id']),
      readAll('message_hearts', ['message_id', 'user_id']),
      // Which activities have a chat (add-activity-chats.sql), members or not.
      sb.rpc('activity_chat_posts'),
    ]);
  }
  const mapMessage = (row, nameById) => ({
    id: row.id, chatId: row.chat_id, author: nameById.get(row.author),
    text: row.body || '', image: row.image || null, replyTo: row.reply_to || null,
    _ts: row.created_at,
  });
  function applyChats([c, m, msg, hr, ac], nameById) {
    // A database from before stage 2 answers this with an error: no activity
    // has a chat, and every activity page keeps its comments.
    if (ac && !ac.error) state.activityChats = (ac.data || []).map(r => (typeof r === 'string' ? r : Object.values(r)[0]));
    else if (ac && isMissing(ac.error)) state.activityChats = [];
    // One error for the group decides readiness: the four tables arrive in one
    // migration, so either they are all there or none of them are.
    if (c.error) {
      if (isMissing(c.error)) state.chatsReady = false;
      else console.warn('[tria] could not read chats, keeping the last good copy:', c.error.message || c.error);
      return;
    }
    state.chatsReady = true;
    // A circle is just a feed since 2026-10-23 (Zoe). Its old chat is never
    // read, so no list, dot or thread can find one, whether or not
    // drop-circle-chats.sql has run.
    state.chats = (c.data || []).filter(row => row.kind !== 'community').map(row => ({
      id: row.id, kind: row.kind, title: row.title || '', postId: row.post_id || null,
      communityId: row.community_id || null,
      directKey: row.direct_key || '', createdBy: nameById.get(row.created_by) || null,
      _ts: row.created_at, lastAt: row.last_at || row.created_at,
    }));
    if (!m.error) state.chatMembers = (m.data || []).map(row => ({
      chatId: row.chat_id, user: nameById.get(row.user_id), userId: row.user_id,
      status: row.status, muted: !!row.muted, lastReadAt: row.last_read_at || '',
      clearedAt: row.cleared_at || '', _ts: row.joined_at,
    }));
    if (!msg.error) state.messages = (msg.data || []).map(row => mapMessage(row, nameById));
    if (!hr.error) state.messageHearts = (hr.data || []).map(row => ({
      messageId: row.message_id, user: nameById.get(row.user_id), _ts: row.created_at,
    }));
  }

  // Only the chat tables, for a change on the channel that isn't a message.
  // A load in its own right, so it keeps the journal's promise: a message sent
  // while this is in the air is replayed on top of what it reads.
  async function reloadChats() {
    const gen = worldGen;
    const mark = pendingWrites.length;
    loadsInFlight++;
    try {
      const res = await readChats();
      if (gen !== worldGen) return;
      applyChats(res, nameMap());
      for (const [key, fn] of pendingWrites.slice(mark)) state[key] = fn(state[key]);
    } finally {
      loadsInFlight--;
      if (!loadsInFlight) pendingWrites = [];
    }
  }

  // Grouped once per array, under the rule at "Derived indexes": every write
  // replaces the array, so a new array is a new key and the old index is garbage.
  const chatGroups = new WeakMap();
  function groupOf(rows, key) {
    let g = chatGroups.get(rows);
    if (!g) {
      g = new Map();
      for (const r of rows) {
        const k = r[key];
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(r);
      }
      for (const list of g.values()) list.sort((a, b) => (a._ts < b._ts ? -1 : a._ts > b._ts ? 1 : 0));
      chatGroups.set(rows, g);
    }
    return g;
  }

  const chatsReady = () => !!state.chatsReady;
  // Does this activity have a chat (whether or not I'm in it)?
  const hasActivityChat = (postId) => state.activityChats.includes(postId);
  // The activity's chat, if I'm in it: archived ones included.
  const activityChat = (postId) => {
    const c = state.chats.find(x => x.kind === 'activity' && x.postId === postId);
    return c ? chatView(c) : null;
  };
  const myChatRow = (chatId) =>
    (groupOf(state.chatMembers, 'chatId').get(chatId) || []).find(m => m.user === state.session) || null;
  // Full members only. A pending or denied row never shows as someone "in" it.
  const chatMembers = (chatId) =>
    (groupOf(state.chatMembers, 'chatId').get(chatId) || []).filter(m => m.status === 'member' && m.user);

  // Oldest first, from the point I cleared the chat, without anyone I've blocked.
  function messagesFor(chatId) {
    const mine = myChatRow(chatId);
    const from = (mine && mine.clearedAt) || '';
    return (groupOf(state.messages, 'chatId').get(chatId) || [])
      .filter(m => m.author && m._ts > from && !isBlocked(m.author));
  }
  const heartsFor = (messageId) => groupOf(state.messageHearts, 'messageId').get(messageId) || [];
  const heartedByMe = (messageId) => heartsFor(messageId).some(h => h.user === state.session);

  function chatView(c) {
    const me = state.session;
    const mine = myChatRow(c.id);
    if (!mine || mine.status === 'denied') return null;
    const members = chatMembers(c.id).map(m => m.user);
    // A direct chat names the other person off its key, which a requester can
    // read even while the other member row is fenced from them.
    let other = null;
    if (c.kind === 'direct') {
      const myId = idOf(me);
      const theirs = c.directKey.split(':').find(id => id && id !== myId);
      const u = theirs && state.users.find(x => x.id === theirs);
      other = u ? u.username : null;
    }
    const msgs = messagesFor(c.id);
    const last = msgs[msgs.length - 1] || null;
    // An activity's chat knows its host, and goes quiet three days after the day
    // (the same rule can_send_message enforces).
    let host = null;
    let archived = false;
    if (c.kind === 'activity') {
      const act = state.posts.find(p => p.id === c.postId);
      host = act ? act.author : c.createdBy;
      if (act && act.eventDate) {
        const d = new Date(act.eventDate + 'T12:00:00Z');
        d.setUTCDate(d.getUTCDate() + 3);
        archived = d.toISOString().slice(0, 10) < dayMT(Date.now());
      }
    }
    return {
      id: c.id, kind: c.kind, title: c.title, postId: c.postId, createdBy: c.createdBy,
      communityId: c.communityId || null,
      host, archived,
      other, members, last, status: mine.status, muted: mine.muted,
      unread: !!last && last.author !== me && last._ts > mine.lastReadAt,
      lastAt: last ? last._ts : (mine.clearedAt || c._ts),
      // Deleted on my side and nothing said since: off the list until someone speaks.
      cleared: !!mine.clearedAt && !last,
    };
  }
  const newestFirst = (a, b) => (a.lastAt < b.lastAt ? 1 : a.lastAt > b.lastAt ? -1 : 0);
  function chats() {
    return state.chats.map(chatView)
      .filter(v => v && v.status === 'member' && !v.cleared && !(v.other && isBlocked(v.other)))
      .sort(newestFirst);
  }
  function chatRequests() {
    return state.chats.map(chatView)
      .filter(v => v && v.status === 'request' && v.last && !(v.other && isBlocked(v.other)))
      .sort(newestFirst);
  }
  function chat(id) {
    const c = state.chats.find(x => x.id === id);
    return c ? chatView(c) : null;
  }
  // The tab's half of the dot. A muted chat never lights it; a request does.
  const chatsAreNew = () =>
    chats().some(c => c.unread && !c.muted) || chatRequests().some(c => c.unread);

  // The words add-chats.sql raises are written for people, so they pass through.
  function chatError(error, fallback) {
    if (isMissing(error)) return 'Chats aren’t set up on this server yet.';
    if (error && (error.code === '42501' || error.code === '22023') && error.message) return error.message;
    return fallback;
  }

  async function startDirectChat(username) {
    const other = idOf(username);
    if (!state.session || !other) return { ok: false, error: 'You need to be signed in.' };
    const { data, error } = await sb.rpc('start_direct_chat', { p_other: other });
    if (error) return { ok: false, error: chatError(error, 'Couldn’t start that chat, try again.') };
    await reloadChats();
    return { ok: true, id: data };
  }

  async function startGroupChat(usernames, title = '') {
    if (!state.session) return { ok: false, error: 'You need to be signed in.' };
    const ids = usernames.map(idOf).filter(Boolean);
    const { data, error } = await sb.rpc('start_group_chat', { p_members: ids, p_title: title || null });
    if (error) return { ok: false, error: chatError(error, 'Couldn’t start that group, try again.') };
    await reloadChats();
    return { ok: true, id: data };
  }

  async function addChatMembers(chatId, usernames) {
    const ids = usernames.map(idOf).filter(Boolean);
    const { error } = await sb.rpc('add_chat_members', { p_chat: chatId, p_members: ids });
    if (error) return { ok: false, error: chatError(error, 'Couldn’t add them, try again.') };
    // A PLAN'S INVITE LIST GREW WITH ITS CHAT, whatever its audience (see the
    // RPC). It used to be written here only for a hand-picked plan, because a
    // hand-picked plan was the only one whose allowlist meant anything and the
    // host was the only one who could add. chat-roster.sql changed both: any
    // guest may bring a friend, and the row is what lets that friend open the
    // plan for the details, since the allowlist is a floor under every audience
    // now rather than the key to one of them.
    const c = state.chats.find(x => x.id === chatId);
    const act = c && c.kind === 'activity' && state.posts.find(p => p.id === c.postId);
    if (act) write('audience', a => ids.filter(userId => userId !== idOf(act.author))
      .reduce((acc, userId) =>
        upsert(acc, { postId: act.id, userId }, x => x.postId === act.id && x.userId === userId), a));
    await reloadChats();
    return { ok: true };
  }

  // The host taking a guest off their activity (chat and invite list both).
  async function removeChatMember(chatId, username) {
    const userId = idOf(username);
    const { error } = await sb.rpc('remove_chat_member', { p_chat: chatId, p_user: userId });
    if (error) return { ok: false, error: chatError(error, 'Couldn’t remove them, try again.') };
    const c = state.chats.find(x => x.id === chatId);
    if (c && c.postId) write('audience', a => a.filter(x => !(x.postId === c.postId && x.userId === userId)));
    write('chatMembers', ms => ms.filter(x => !(x.chatId === chatId && x.user === username)));
    return { ok: true };
  }

  // The subscribable calendar's address (see calendarFeed in the push function).
  async function calendarLink(reset = false) {
    const { data, error } = await sb.rpc('calendar_token', { p_reset: !!reset });
    if (error || !data) return { ok: false, error: isMissing(error)
      ? 'The calendar isn’t set up on this server yet.'
      : 'Couldn’t get your calendar link, try again.' };
    return { ok: true, url: `${url}/functions/v1/swift-processor?calendar=${data}` };
  }

  async function renameChat(chatId, title) {
    const { error } = await sb.rpc('rename_chat', { p_chat: chatId, p_title: title || '' });
    if (error) return { ok: false, error: chatError(error, 'Couldn’t rename the group, try again.') };
    const clean = String(title || '').trim();
    write('chats', cs => cs.map(c => (c.id === chatId ? Object.assign({}, c, { title: clean }) : c)));
    return { ok: true };
  }

  async function sendMessage(chatId, text, photo = null, replyTo = null) {
    const me = state.session;
    if (!me) return { ok: false, error: 'You need to be signed in.' };
    text = String(text || '').trim();
    if (!text && !photo) return { ok: false, error: 'Say something first.' };
    const row = { chat_id: chatId, author: idOf(me), body: text };
    if (replyTo) row.reply_to = replyTo;
    if (photo) {
      try { row.image = await uploadImage(photo.src, 'message', photo.dims); }
      catch { return { ok: false, error: 'Couldn’t upload the photo, try again.' }; }
    }
    const { data, error } = await sb.from('messages').insert(row).select().single();
    if (error) {
      if (row.image) {
        const path = /\/object\/public\/media\/(.+)$/.exec(row.image);
        if (path) sb.storage.from('media').remove([decodeURIComponent(path[1])]).catch(() => {});
      }
      return { ok: false, error: chatError(error, 'Couldn’t send that, try again.') };
    }
    const added = mapMessage(data, nameMap());
    write('messages', ms => upsert(ms, added, x => x.id === added.id));
    // The insert trigger moved my own read mark to this message; say so here too.
    write('chatMembers', ms => ms.map(x =>
      (x.chatId === chatId && x.user === me && x.lastReadAt < added._ts
        ? Object.assign({}, x, { lastReadAt: added._ts }) : x)));
    return { ok: true, message: added };
  }

  async function deleteMessage(id) {
    const { error } = await sb.from('messages').delete().eq('id', id);
    if (error) return { ok: false, error: 'Couldn’t unsend that, try again.' };
    write('messages', ms => ms.filter(m => m.id !== id));
    write('messageHearts', hs => hs.filter(h => h.messageId !== id));
    return { ok: true };
  }

  async function toggleMessageHeart(messageId) {
    const me = state.session;
    if (!me) return { ok: false };
    const had = heartedByMe(messageId);
    const row = { messageId, user: me, _ts: new Date().toISOString() };
    const same = h => h.messageId === messageId && h.user === me;
    write('messageHearts', hs => (had ? hs.filter(h => !same(h)) : upsert(hs, row, same)));
    const q = had
      ? sb.from('message_hearts').delete().eq('message_id', messageId).eq('user_id', idOf(me))
      : sb.from('message_hearts').insert({ message_id: messageId, user_id: idOf(me) });
    const { error } = await q;
    if (error) {
      write('messageHearts', hs => (had ? upsert(hs, row, same) : hs.filter(h => !same(h))));
      return { ok: false };
    }
    return { ok: true, hearted: !had };
  }

  // Patch my own member row, optimistically, and put it back on a refusal.
  async function patchMyChatRow(chatId, local, remote) {
    const me = state.session;
    const before = myChatRow(chatId);
    if (!me || !before) return { ok: false };
    const mine = x => x.chatId === chatId && x.user === me;
    write('chatMembers', ms => ms.map(x => (mine(x) ? Object.assign({}, x, local) : x)));
    const { error } = await sb.from('chat_members').update(remote)
      .eq('chat_id', chatId).eq('user_id', idOf(me));
    if (error) {
      write('chatMembers', ms => ms.map(x => (mine(x) ? before : x)));
      return { ok: false, error: chatError(error, 'Couldn’t save that, try again.') };
    }
    return { ok: true };
  }

  // Read up to the newest message. Stamped with THAT message's time rather than
  // the device clock, so a phone running slow can't leave its own chat unread.
  function markChatRead(chatId) {
    const mine = myChatRow(chatId);
    const msgs = messagesFor(chatId);
    const last = msgs[msgs.length - 1];
    if (!mine || !last || last._ts <= mine.lastReadAt) return Promise.resolve({ ok: true });
    return patchMyChatRow(chatId, { lastReadAt: last._ts }, { last_read_at: last._ts });
  }
  const setChatMuted = (chatId, muted) =>
    patchMyChatRow(chatId, { muted: !!muted }, { muted: !!muted });
  const answerChatRequest = (chatId, accept) => {
    const status = accept ? 'member' : 'denied';
    return patchMyChatRow(chatId, { status }, { status });
  };
  // "Delete chat" on a direct chat: history up to now goes, for me only, and the
  // chat leaves my list until one of us says something. The mark is the newest
  // message's own time for markChatRead's reason.
  function clearChat(chatId) {
    const msgs = messagesFor(chatId);
    const at = msgs.length ? msgs[msgs.length - 1]._ts : new Date().toISOString();
    return patchMyChatRow(chatId, { clearedAt: at, lastReadAt: at }, { cleared_at: at, last_read_at: at });
  }
  async function leaveChat(chatId) {
    const me = state.session;
    const { error } = await sb.from('chat_members').delete()
      .eq('chat_id', chatId).eq('user_id', idOf(me));
    if (error) return { ok: false, error: chatError(error, 'Couldn’t leave, try again.') };
    write('chatMembers', ms => ms.filter(x => !(x.chatId === chatId && x.user === me)));
    return { ok: true };
  }

  /* THE CHANNEL. One per signed-in session, opened once the tables are known to
     exist and closed on sign-out. What arrives while the app is in the
     background is simply missed, and that is fine: coming back to the
     foreground pulls the whole world, chats included. */
  let liveChannel = null;
  let chatReloadTimer = 0;
  const chatListeners = [];
  const onChats = (fn) => { chatListeners.push(fn); };
  const tellChats = () => chatListeners.forEach(fn => {
    try { fn(); } catch (e) { console.warn('[tria] chat listener failed:', e); }
  });
  // Several membership changes land together (a group is created as one chat
  // row and N member rows), so they share one re-read.
  function queueChatReload() {
    clearTimeout(chatReloadTimer);
    chatReloadTimer = setTimeout(() => { reloadChats().then(tellChats, () => {}); }, 250);
  }
  function startLive() {
    if (liveChannel || !state.session || !state.chatsReady) return;
    const gen = worldGen;
    const here = () => gen === worldGen;
    liveChannel = sb.channel('tria-chats')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: row }) => {
        if (!here() || !row) return;
        const m = mapMessage(row, nameMap());
        // A chat or an author the cache hasn't met yet: re-read rather than
        // file a message under nothing.
        if (!m.author || !state.chats.some(c => c.id === m.chatId)) { queueChatReload(); return; }
        write('messages', ms => upsert(ms, m, x => x.id === m.id));
        tellChats();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, ({ old }) => {
        if (!here() || !old || !old.id) return;
        write('messages', ms => ms.filter(m => m.id !== old.id));
        tellChats();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_hearts' }, ({ eventType, new: row, old }) => {
        if (!here()) return;
        const r = eventType === 'DELETE' ? old : row;
        if (!r || !r.message_id) return;
        const user = nameMap().get(r.user_id);
        const same = h => h.messageId === r.message_id && h.user === user;
        if (eventType === 'DELETE') write('messageHearts', hs => hs.filter(h => !same(h)));
        else if (user) write('messageHearts', hs => upsert(hs, { messageId: r.message_id, user, _ts: r.created_at }, same));
        tellChats();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_members' }, () => { if (here()) queueChatReload(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, () => { if (here()) queueChatReload(); })
      .subscribe();
  }
  function stopLive() {
    clearTimeout(chatReloadTimer);
    if (!liveChannel) return;
    const ch = liveChannel;
    liveChannel = null;
    sb.removeChannel(ch).catch(() => {});
  }

  /* ── Circles ────────────────────────────────────────────────────────────────
     A CIRCLE is a room for an interest that anyone can start and anyone can
     join, at /c/<slug> (add-circles.sql). IN CODE IT IS A "COMMUNITY", in the
     database and here alike, because `circle` already means your mutual friends
     (posts.audience = 'circle', My Circle) and a post carrying both words would
     be a trap. Every word a reader sees says circle.

     It is a thing Tria already had, an AUDIENCE: a post's audience
     'community' plus `communityId`, readable by the members, decided by
     can_view_post. It had a group chat too until 2026-10-23, when it became
     just a feed (applyChats drops the old ones; drop-circle-chats.sql).

     Every write is an RPC, because every write has a rule behind it (who may
     rename, who may remove, the ten-circle cap, a block with the owner). The
     words those raise are written for people and pass straight through. */
  function applyCommunities(cc, cm, nameById) {
    if (cc.error) {
      if (isMissing(cc.error)) state.communitiesReady = false;
      else console.warn('[tria] could not read circles, keeping the last good copy:', cc.error.message || cc.error);
      return;
    }
    state.communitiesReady = true;
    state.communities = (cc.data || []).map(row => ({
      id: row.id, slug: row.slug, name: row.name || row.slug, about: row.about || '',
      avatar: row.avatar || null, inviteOnly: !!row.invite_only,
      // Its theme, a profile's accent values exactly (circle-accent.sql):
      // a palette key, 'default', 'none', or null for its photo's colour.
      accent: row.accent || null,
      owner: nameById.get(row.owner) || null, _ts: row.created_at,
    }));
    if (!cm.error) state.communityMembers = (cm.data || []).map(row => ({
      communityId: row.community_id, user: nameById.get(row.user_id), _ts: row.joined_at,
    })).filter(x => x.user);
  }
  // The communityToolsReady latch, read off the invites table itself.
  function applyCommunityInvites(ci, nameById) {
    if (!ci) return;
    if (ci.error) {
      if (isMissing(ci.error)) state.communityPrivacyReady = false;
      return;
    }
    state.communityPrivacyReady = true;
    state.communityInvites = (ci.data || []).map(row => ({
      communityId: row.community_id, user: nameById.get(row.user_id),
      by: nameById.get(row.invited_by) || null,
    })).filter(x => x.user);
  }
  const communitiesReady = () => !!state.communitiesReady;
  const communityToolsReady = () => !!state.communityToolsReady;
  const communityPrivacyReady = () => !!state.communityPrivacyReady;
  const communityAccentReady = () => !!state.communityAccentReady;
  // Favorite circles, kept on the account so they follow the reader
  // (circle-favorites.sql). Until it runs, app.js keeps them on the device.
  const favCirclesReady = () => !!state.favCirclesReady && !!state.session;
  const favCircleIds = () => (state.favCircles || []).slice();
  async function setFavCircle(id, on) {
    const me = idOf(state.session);
    if (!me) return { ok: false };
    id = String(id);
    const flip = (want) => write('favCircles', xs => want
      ? (xs.includes(id) ? xs : xs.concat([id])) : xs.filter(x => x !== id));
    flip(on);
    const { error } = on
      ? await sb.from('community_favorites').upsert({ user_id: me, community_id: id }, { ignoreDuplicates: true })
      : await sb.from('community_favorites').delete().eq('user_id', me).eq('community_id', id);
    if (error) { flip(!on); return { ok: false }; }
    return { ok: true };
  }

  /* ── Drafts (2026-11-11) ─────────────────────────────────────────────────
     Zoe: "Draft posts and autosave ... I want people to be able to come back
     to thoughts or not worry about losing one." Substack's shape: the
     composer keeps what you write as you write it, with no button and no
     question on the way out, and the drafts wait at the composer's own door.

     THE DEVICE FIRST. Every save lands in localStorage at once
     (`tria:drafts:<me>`), so a crash, a flat battery or no signal never
     costs a word. Then THE ACCOUNT, where drafts.sql has run: a row a draft,
     read and written by its owner alone, so a thought begun on the phone is
     there on the laptop. Until it runs (`draftsReady` false) they stay on
     the device that wrote them.

     A draft is `{ id, at, body }`: a uuid made here, the last edit in ms,
     and the composer's own snapshot (app.js's `draftOf`), which the store
     never reads. The newest edit wins, a whole draft at a time. Two marks
     make the sync honest: `dirty`, an edit the account hasn't taken yet, and
     `synced`, a draft the account has held, so one that has since gone from
     the account was deleted on another device and goes here too, where one
     never synced is carried up. A delete is kept as a tombstone
     (`tria:drafts-gone:<me>`) until the account has taken it, so a draft
     deleted offline never comes back from the account. Kept apart from the
     world's `state`: nothing else reads them, and no refresh may eat one. */
  const draftsKey = () => 'tria:drafts:' + state.session;
  const draftsGoneKey = () => 'tria:drafts-gone:' + state.session;
  const readLs = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch { return d; } };
  const keepLs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full, or private mode */ } };
  let draftsLive = null;   // null until the account has been asked; then true or false
  const draftsReady = () => draftsLive === true && !!state.session;
  const localDrafts = () => (state.session ? readLs(draftsKey(), []) : []);
  const drafts = () => localDrafts().slice().sort((a, b) => b.at - a.at);
  const draftById = (id) => localDrafts().find(d => d.id === id) || null;
  const newDraftId = () => (crypto.randomUUID ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        return (c === 'x' ? r : (r & 3 | 8)).toString(16);
      }));
  let draftsPush = 0;
  function saveDraft(id, body) {
    if (!state.session || !id) return;
    const list = localDrafts();
    const had = list.find(d => d.id === id);
    const next = { id, at: Date.now(), body, synced: !!(had && had.synced), dirty: true };
    keepLs(draftsKey(), had ? list.map(d => (d.id === id ? next : d)) : list.concat([next]));
    clearTimeout(draftsPush);
    draftsPush = setTimeout(() => { syncDrafts().catch(() => {}); }, 1500);
  }
  function dropDraft(id) {
    if (!state.session || !id) return;
    const list = localDrafts();
    const had = list.find(d => d.id === id);
    if (!had) return;
    keepLs(draftsKey(), list.filter(d => d.id !== id));
    if (had.synced || draftsLive !== false) {
      keepLs(draftsGoneKey(), readLs(draftsGoneKey(), []).filter(x => x !== id).concat([id]));
      clearTimeout(draftsPush);
      draftsPush = setTimeout(() => { syncDrafts().catch(() => {}); }, 400);
    }
  }
  // One pull in flight at a time; a second ask while one runs rides it.
  let draftsSyncing = null;
  function syncDrafts() {
    if (!state.session) return Promise.resolve(false);
    if (draftsSyncing) return draftsSyncing;
    draftsSyncing = (async () => {
      const me = idOf(state.session);
      if (!me) return false;
      const got = await sb.from('drafts').select('id, body, updated_at').eq('user_id', me);
      if (got.error) {
        if (isMissing(got.error)) {
          draftsLive = false;
          keepLs(draftsGoneKey(), []);   // nothing on the account to take them
        }
        return false;
      }
      draftsLive = true;
      // Tombstones first, so a delete made offline is never read back in.
      const gone = readLs(draftsGoneKey(), []);
      if (gone.length) {
        const { error } = await sb.from('drafts').delete().eq('user_id', me).in('id', gone);
        if (!error) keepLs(draftsGoneKey(), []);
      }
      const away = new Set(gone);
      const theirs = new Map((got.data || []).filter(r => !away.has(r.id))
        .map(r => [r.id, { id: r.id, at: Date.parse(r.updated_at) || 0, body: r.body }]));
      // Read the device's list only now, after the awaits, so a save made
      // meanwhile is part of the merge rather than written over.
      const mine = localDrafts();
      const merged = [];
      for (const d of mine) {
        const t = theirs.get(d.id);
        theirs.delete(d.id);
        if (!t) { if (!d.synced) merged.push(d); continue; }   // synced and gone: deleted elsewhere
        merged.push(t.at > d.at ? { ...t, synced: true, dirty: false } : d);
      }
      for (const t of theirs.values()) merged.push({ ...t, synced: true, dirty: false });
      keepLs(draftsKey(), merged);
      // Up with what the account hasn't taken.
      const up = merged.filter(d => d.dirty || !d.synced);
      if (up.length) {
        const { error } = await sb.from('drafts').upsert(up.map(d => ({
          id: d.id, user_id: me, body: d.body, updated_at: new Date(d.at).toISOString(),
        })));
        if (!error) {
          const sent = new Map(up.map(d => [d.id, d.at]));
          // Only what is still the version that went up: an edit made during
          // the upsert stays dirty for the next one.
          keepLs(draftsKey(), localDrafts().map(d => (sent.get(d.id) === d.at
            ? { ...d, synced: true, dirty: false } : sent.has(d.id) ? { ...d, synced: true } : d)));
        }
      }
      return true;
    })().catch(() => false).finally(() => { draftsSyncing = null; });
    return draftsSyncing;
  }

  // Holds an invite to this circle: me by default, or one of my friends (the
  // Invite sheet's question, answerable for the circles I am in).
  const invitedTo = (id, username) => {
    const who = username || state.session;
    return !!who && state.communityInvites.some(x => x.communityId === id && x.user === who);
  };
  // May I walk in? An open circle, or an invite-only one I hold an invite to.
  const canJoinCommunity = (c) => !!c && (!c.inviteOnly || invitedTo(c.id) || c.owner === state.session);
  const communities = () => state.communities;
  // By id or by slug: a route carries the slug, a post carries the id.
  const community = (key) => {
    if (!key) return null;
    const k = String(key).toLowerCase();
    return state.communities.find(c => c.id === key || c.slug === k) || null;
  };
  // Oldest first: the founder leads, and the order is the one ownership passes in.
  const communityMembers = (id) =>
    (groupOf(state.communityMembers, 'communityId').get(id) || NO_ROWS).map(m => m.user);
  // How many are in a circle. A signed-in reader counts the roster it holds;
  // a signed-out one (the public site) holds no rosters and reads the count
  // public-circle-counts.sql hands anon instead, 0 until that is run.
  const communitySize = (id) => (state.session
    ? communityMembers(id).length
    : (state.communitySizes && state.communitySizes.get(id)) || 0);
  async function readCommunitySizes() {
    // Asked of the auth client, like readChats: a sign-in's own load hasn't
    // set state.session yet, and a signed-in reader has the rosters.
    const { data: { session } } = await sb.auth.getSession();
    if (session) return { data: [], error: null };
    return sb.rpc('community_sizes');
  }
  const inCommunity = (id) => !!state.session && !!id &&
    (groupOf(state.communityMembers, 'communityId').get(id) || NO_ROWS).some(m => m.user === state.session);
  const myCommunities = () => state.communities.filter(c => inCommunity(c.id));
  // The circles someone is in, as the reader's rosters say (signed in only).
  const communitiesOf = (username) => {
    const ids = new Set(state.communityMembers.filter(m => m.user === username).map(m => m.communityId));
    return state.communities.filter(c => ids.has(c.id));
  };
  // Newest first, through posts() so it shares the one sort.
  const communityPosts = (id) => posts().filter(p => p.communityId === id && visibleRepost(p) && !offFeed(p));
  // The last sign of life in a circle that this reader can see: a post (only
  // members are handed those), a join, or the day it was started. Discover
  // orders its circles by it.
  const communityPulse = (id) => {
    const c = community(id);
    const ms = groupOf(state.communityMembers, 'communityId').get(id) || NO_ROWS;
    const p = communityPosts(id)[0];
    return [c ? c._ts : '', ms.length ? ms[ms.length - 1]._ts : '', p ? p._ts : '']
      .filter(Boolean).sort().pop() || '';
  };
  const SLUG_RE = /^[a-z0-9][a-z0-9_]{2,23}$/;
  const KEPT_SLUGS = new Set(['new', 'edit', 'tria', 'admin', 'help', 'about', 'settings', 'support', 'official']);
  // The handle a name suggests: lowercase, words joined by underscores, clipped.
  const slugFrom = (name) => String(name || '').toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24).replace(/_+$/, '');
  // The client's half of the handle rule, for the field's own line. The
  // database decides for real (create_community), including a race for a name.
  function slugProblem(slug) {
    if (!slug) return 'Pick a handle for its link.';
    if (!SLUG_RE.test(slug)) return 'Use 3 to 24 lowercase letters, numbers or underscores.';
    if (KEPT_SLUGS.has(slug) || community(slug)) return 'That handle is taken.';
    return '';
  }
  function communityError(error, fallback) {
    if (isMissing(error)) return 'Circles aren’t switched on yet.';
    if (error && error.code === '23505') return 'That handle is taken.';
    if (error && ['42501', '22023', '28000'].includes(error.code) && error.message) return error.message;
    return fallback;
  }
  // Circles and their rosters, re-read after a write.
  async function reloadCommunities() {
    const gen = worldGen;
    const mark = pendingWrites.length;
    loadsInFlight++;
    try {
      const [cc, cm, ci] = await Promise.all([
        readAll('communities', ['created_at', 'id']),
        readAll('community_members', ['community_id', 'user_id']),
        readAll('community_invites', ['community_id', 'user_id']),
      ]);
      if (gen !== worldGen) return;
      const names = nameMap();
      applyCommunities(cc, cm, names);
      applyCommunityInvites(ci, names);
      for (const [key, fn] of pendingWrites.slice(mark)) state[key] = fn(state[key]);
    } finally {
      loadsInFlight--;
      if (!loadsInFlight) pendingWrites = [];
    }
  }
  async function afterCommunityWrite() {
    await reloadCommunities().catch(() => {});
  }

  // An invite-only circle is started and then switched, in the one tap
  // (circle-privacy.sql keeps create_community's signature). A switch that
  // fails leaves the circle open, and `privacyError` says so.
  async function createCommunity({ slug, name, about, inviteOnly = false }) {
    if (!state.session) return { ok: false, error: 'You need to be signed in.' };
    const { data, error } = await sb.rpc('create_community',
      { p_slug: slug, p_name: name, p_about: about || '' });
    if (error) return { ok: false, error: communityError(error, 'Couldn’t start that circle, try again.') };
    let privacyError = null;
    if (inviteOnly && communityPrivacyReady()) {
      const { error: pe } = await sb.rpc('set_community_privacy', { p_community: data, p_invite_only: true });
      if (pe) privacyError = communityError(pe, 'Couldn’t make it invite only. It’s open for now.');
    }
    await afterCommunityWrite();
    return { ok: true, id: data, slug, privacyError };
  }
  // The host's switch, optimistic, put back on a refusal.
  async function setCommunityPrivacy(id, inviteOnly) {
    const before = community(id);
    if (!before) return { ok: false, error: 'That circle has closed.' };
    const patch = (v) => write('communities', cs => cs.map(c =>
      (c.id === id ? Object.assign({}, c, { inviteOnly: v }) : c)));
    patch(!!inviteOnly);
    const { error } = await sb.rpc('set_community_privacy', { p_community: id, p_invite_only: !!inviteOnly });
    if (error) {
      patch(before.inviteOnly);
      return { ok: false, error: communityError(error, 'Couldn’t change who can join, try again.') };
    }
    return { ok: true };
  }
  // A member inviting a friend to an invite-only circle: the fact the join
  // gate checks. The DM that carries the link is the app's, after this.
  async function inviteToCommunity(id, username) {
    const me = state.session;
    if (!me) return { ok: false, error: 'You need to be signed in.' };
    const { error } = await sb.rpc('invite_to_community', { p_community: id, p_user: idOf(username) });
    if (error) return { ok: false, error: communityError(error, 'Couldn’t invite them, try again.') };
    const row = { communityId: id, user: username, by: me };
    write('communityInvites', xs => upsert(xs, row, x => x.communityId === id && x.user === username));
    return { ok: true };
  }
  async function updateCommunity(id, { name, about }) {
    const { error } = await sb.rpc('update_community',
      { p_community: id, p_name: name, p_about: about || '' });
    if (error) return { ok: false, error: communityError(error, 'Couldn’t save that, try again.') };
    write('communities', cs => cs.map(c => (c.id === id
      ? Object.assign({}, c, { name: String(name).trim(), about: String(about || '').trim() }) : c)));
    return { ok: true };
  }
  // Optimistic both ways, so the button answers on the tap; the re-read after
  // brings the chat row (and, on a leave, a new owner or a closed circle).
  async function joinCommunity(id) {
    const me = state.session;
    if (!me) return { ok: false, error: 'You need to be signed in.' };
    const row = { communityId: id, user: me, _ts: new Date().toISOString() };
    const same = m => m.communityId === id && m.user === me;
    write('communityMembers', ms => upsert(ms, row, same));
    const { error } = await sb.rpc('join_community', { p_community: id });
    if (error) {
      write('communityMembers', ms => ms.filter(m => !same(m)));
      return { ok: false, error: communityError(error, 'Couldn’t join, try again.') };
    }
    // The invite that let me in is used up (circle-privacy.sql).
    write('communityInvites', xs => xs.filter(x => !(x.communityId === id && x.user === me)));
    await afterCommunityWrite();
    // Its posts were fenced from this reader until a moment ago.
    await loadWorld().catch(() => {});
    return { ok: true };
  }
  async function leaveCommunity(id) {
    const me = state.session;
    const before = state.communityMembers;
    write('communityMembers', ms => ms.filter(m => !(m.communityId === id && m.user === me)));
    const { error } = await sb.rpc('leave_community', { p_community: id });
    if (error) {
      write('communityMembers', () => before);
      return { ok: false, error: communityError(error, 'Couldn’t leave, try again.') };
    }
    // What I could read only as a member goes with me; my own posts stay. A
    // public circle's are anyone's to read (circle-public-posts.sql), so they stay.
    const shut = !!(community(id) || {}).inviteOnly;
    if (shut) write('posts', ps => ps.filter(p => p.communityId !== id || p.author === me));
    await afterCommunityWrite();
    return { ok: true };
  }
  // The host giving the circle a photo (a cropped square, as a data URI) or
  // taking it off (null). Optimistic like updateAvatar: the head repaints under
  // the editor while the upload goes out, and a refusal puts the old one back.
  async function setCommunityPhoto(id, dataURI) {
    const before = community(id);
    if (!before) return { ok: false, error: 'That circle has closed.' };
    const patch = (avatar) => write('communities', cs => cs.map(c =>
      (c.id === id ? Object.assign({}, c, { avatar }) : c)));
    patch(dataURI || null);
    let url = null;
    if (dataURI) {
      try { url = await uploadImage(dataURI, 'circle'); }
      catch { patch(before.avatar); return { ok: false, error: 'Couldn’t upload, try again.' }; }
    }
    const { error } = await sb.rpc('set_community_photo', { p_community: id, p_avatar: url });
    if (error) {
      patch(before.avatar);
      if (url) dropUploads([url]);
      return { ok: false, error: communityError(error, 'Couldn’t save the photo, try again.') };
    }
    if (url) localFaces.set(url, dataURI);
    patch(url);
    return { ok: true };
  }
  // The host's theme for the circle, a profile's accent values (circle-accent.sql).
  // Optimistic, put back on a refusal, like the privacy switch.
  async function setCommunityAccent(id, accent) {
    const before = community(id);
    if (!before) return { ok: false, error: 'That circle has closed.' };
    accent = accent || null;
    const patch = (v) => write('communities', cs => cs.map(c =>
      (c.id === id ? Object.assign({}, c, { accent: v }) : c)));
    patch(accent);
    const { error } = await sb.rpc('set_community_accent', { p_community: id, p_accent: accent });
    if (error) {
      patch(before.accent);
      return { ok: false, error: communityError(error, 'Couldn’t save its theme, try again.') };
    }
    return { ok: true };
  }
  // The host closing a circle outright. Its posts and roster go with it (the
  // cascades in add-circles.sql), so the cache lets go of both.
  async function deleteCommunity(id) {
    const { error } = await sb.rpc('delete_community', { p_community: id });
    if (error) return { ok: false, error: communityError(error, 'Couldn’t delete it, try again.') };
    write('communities', cs => cs.filter(c => c.id !== id));
    write('communityMembers', ms => ms.filter(m => m.communityId !== id));
    write('posts', ps => ps.filter(p => p.communityId !== id));
    return { ok: true };
  }

  async function removeCommunityMember(id, username) {
    const { error } = await sb.rpc('remove_community_member', { p_community: id, p_user: idOf(username) });
    if (error) return { ok: false, error: communityError(error, 'Couldn’t remove them, try again.') };
    write('communityMembers', ms => ms.filter(m => !(m.communityId === id && m.user === username)));
    await afterCommunityWrite();
    return { ok: true };
  }

  // ── Profile (async writes) ──────────────────────────────────────────────────
  // Edit my row in the cache. Goes through write() like every other cache change
  // (see the top of the file), so an edit made while a load is in flight isn't
  // overwritten by the version of me that load started out reading. A key set to
  // null is removed, because that's how the mappers spell "no avatar".
  const patchUser = (id, patch) => write('users', us => us.map(x => {
    if (x.id !== id) return x;
    const o = Object.assign({}, x, patch);
    for (const k of Object.keys(patch)) if (o[k] == null) delete o[k];
    return o;
  }));

  // The charms worn on your photo, in order (the first sits at ten thirty, the
  // second at four thirty). Optimistic and synchronous before the first await,
  // like updateAccent, so the face repaints under the sheet as you pick.
  const charmsReady = () => hasCharmsColumn || !!state.charmsReady;
  // A sticker charm's picture (app.js's stickerPng), uploaded like any photo
  // and handed back as its charm key. Old ones stay, like old avatars; the
  // account's delete clears the folder.
  async function uploadSticker(dataURI) {
    const url = await uploadMedia(dataURI, 'sticker', { contentType: 'image/png', ext: 'png' });
    const path = /\/object\/public\/media\/(.+)$/.exec(url)?.[1];
    if (!path) throw new Error('No sticker path.');
    return 'i:' + decodeURIComponent(path);
  }
  const stickerUrl = (key) => sb.storage.from('media').getPublicUrl(key.slice(2)).data.publicUrl;
  // Your sticker charms are the sticker files in your own folder (storage.sql's
  // public read lets you list it). null when Storage couldn't be asked, so a
  // failed list never reads as "you have none".
  async function myStickers() {
    const u = currentUser();
    if (!u) return [];
    try {
      const { data, error } = await sb.storage.from('media')
        .list(u.id, { search: 'sticker-', limit: 100, sortBy: { column: 'name', order: 'asc' } });
      if (error || !data) return null;
      return data.map(f => `i:${u.id}/${f.name}`).filter(k => isSticker(k, u.id));
    } catch { return null; }
  }
  // A deleted sticker's file, best effort ("media delete own" scopes it to yours).
  function dropSticker(key) {
    const u = currentUser();
    if (!u || !isSticker(key, u.id)) return;
    sb.storage.from('media').remove([key.slice(2)]).catch(() => {});
  }
  async function updateCharms(list) {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    const id = u.id;
    const prev = u.charms || null;
    const value = [...new Set((list || []).filter(k => isCharm(k, id)))].slice(0, 2);
    patchUser(id, { charms: value.length ? value : null });
    const { error } = await sb.from('users').update({ charms: value }).eq('id', id);
    if (!error) return { ok: true };
    patchUser(id, { charms: prev });
    return { ok: false, error: 'Couldn\u2019t save your charms.' };
  }

  // Set (or clear) the signed-in user's avatar — a cropped square that gets
  // uploaded to Storage (see uploadImage), or null to fall back to the initial tile.
  // Optimistic: the cache is updated to the local crop synchronously (before the
  // first await), so a caller can re-render and show the new photo instantly while
  // the upload + save happen in the background. On any failure we revert the cache.
  async function updateAvatar(dataURI) {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    const id = u.id;
    const prev = u.avatar || null;
    patchUser(id, { avatar: dataURI || null });               // optimistic, synchronous
    const revert = () => patchUser(id, { avatar: prev });

    let url = null;
    if (dataURI) {
      // A Mini's face (app.js miniFace) is the one PNG face: it goes up as a
      // .png, so app.css can draw it with hard pixels; photos stay JPEGs.
      try {
        url = /^data:image\/png;/.test(dataURI)
          ? await uploadMedia(dataURI, 'avatar', { contentType: 'image/png', ext: 'png' })
          : await uploadImage(dataURI, 'avatar');
      }
      catch { revert(); return { ok: false, error: 'Couldn’t upload, try again.' }; }
    }
    const { error } = await sb.from('users').update({ avatar: url }).eq('id', id);
    if (error) { revert(); return { ok: false, error: 'Couldn’t save your photo.' }; }
    if (url) localFaces.set(url, dataURI);
    patchUser(id, { avatar: url });
    return { ok: true };
  }

  // The profile's colour: a palette slug, 'default' for the brand ramp, 'none'
  // for deliberately off, or null for "sample it from my photo". Optimistic and synchronous before the first
  // await, like updateAvatar, so the card can repaint under the picker while the
  // save goes out — the whole point of the picker is watching the colour land.
  //
  // A missing column is NOT an error here. Until profile-accent.sql is run the
  // choice lives only in the device mirror, which means you see your own colour
  // and nobody else does; that is a thinner feature, not a broken one, and it
  // must not surface as "couldn't save". Every other failure reverts both.
  async function updateAccent(accent) {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    const id = u.id;
    const prev = u.accent || null;
    accent = accent || null;
    patchUser(id, { accent });                            // optimistic, synchronous
    setLocalAccent(id, accent);

    const { error } = await sb.from('users').update({ accent }).eq('id', id);
    if (!error) return { ok: true };
    if (/accent|column|schema/i.test(error.message || '')) return { ok: true, local: true };
    patchUser(id, { accent: prev });
    setLocalAccent(id, prev);
    return { ok: false, error: 'Couldn\u2019t save your color.' };
  }

  /* Set (or clear, with null) the signed-in user's song. Optimistic and
     synchronous before the first await, like updateAvatar and updateAccent, so
     the rail repaints under the sheet while the save goes out.

     Everything is normalized rather than trusted. Most of the time these keys
     come straight off a search result, but the paste path is a person typing
     into a box, and this is the LAST place a URL is ours before it becomes
     something every other reader's page loads (`art`) and opens (`url`). So
     both are https-only: that rules out `javascript:` and `data:` in one test
     rather than blacklisting schemes one at a time, and http would be a mixed-
     content image that silently fails to load anyway. */
  const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const httpsOnly = (v) => (/^https:\/\//i.test(v || '') ? String(v).slice(0, 500) : '');

  /* One song, cleaned. Shared by the status (`listening_to`) and by a song PIN,
     which store the same object for the same reason: both are metadata that
     arrived from a search result or from a person pasting a link into a box,
     and both end up as an image every other reader's page loads (`art`) and a
     URL every other reader opens. So both links are https-only, which rules out
     `javascript:` and `data:` in one test rather than blacklisting schemes one
     at a time — and http would be a mixed-content image that silently fails to
     load anyway.

     Keys are added only when they have something in them, so the stored object
     never carries an empty string the readers would have to retest. Null when
     there is no title, because a song with no name is not a song. */
  function cleanSong(song) {
    if (!song) return null;
    const title = clip(song.title, 120);
    if (!title) return null;
    const o = { title };
    const artist = clip(song.artist, 120);
    const art = httpsOnly(song.art);
    // One key per service rather than one `url`, so a reader on another one
    // can be sent somewhere useful. Usually only one is known: a search knows
    // Apple's copy, a pasted link knows whichever was pasted.
    const apple = httpsOnly(song.apple);
    const spotify = httpsOnly(song.spotify);
    const youtube = httpsOnly(song.youtube);
    if (artist) o.artist = artist;
    if (art) o.art = art;
    if (apple) o.apple = apple;
    if (spotify) o.spotify = spotify;
    if (youtube) o.youtube = youtube;
    // Absent for a song, which is nearly all of them. Only a PASTE can be an
    // album or a playlist, and a playlist opens where it was made rather than
    // in the reader's service (see songLink in app.js).
    if (song.kind === 'album' || song.kind === 'playlist') o.kind = song.kind;
    return o;
  }

  /* THE SONG AND ITS PIN MOVE TOGETHER, in one statement on one row.

     (2026-10-22: setting a song no longer pins it; see the note in the body.
     What follows is the history.) Setting a song pinned it, because the profile is where you would look for what
     somebody is on and the rail is a strip of 88px squares on another page. It
     is not forced: the card comes off from its own ••• and the song stays in the
     rail, which is the whole reason the pin is a pointer rather than a copy.
     Setting a NEW song after that puts the card back — a song you just chose is
     a thing you just chose to say, and the alternative is a tombstone recording
     that you once declined, on a row that expires within a week anyway.

     Clearing the song takes the pin with it: a window on nothing is a slot spent
     on nothing, and the reader cannot see it to take it off. (The other way a
     song stops existing is the seven-day expiry, which no write is watching —
     renderUser prunes that one the next time you look at your own profile.)

     ONE UPDATE and not two, because they are two columns of the same row and "a
     song that saved with a pin that didn't" is a state nothing else in here can
     produce. `pinned` is named only when the DB actually has it (see mapUser):
     naming a column that isn't there fails the whole statement, and the song
     would stop saving on a database where the song works fine. */
  async function setListeningTo(song) {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    const id = u.id;
    const prev = u.listening || null;
    const clean = cleanSong(song);
    if (song && !clean) return { ok: false, error: 'That song needs a name.' };
    // `at` is the status's own key and a pin never carries one: this is a claim
    // about right now, and it has to be able to stop being true (freshSong).
    const value = clean ? { ...clean, at: new Date().toISOString() } : null;

    const pins = u.pins || [];
    const onProfile = pins.some(e => e.k === 'song');
    let next = pins;
    // No auto-pin (Zoe, 2026-10-22): sharing a song is a post now, and it
    // lands in the feed and on Discover, so hanging it on your profile too is
    // a third copy nobody asked for. A song pin is still yours to make; a
    // cleared song still takes one down, a window on nothing.
    if (!value && onProfile) next = pins.filter(e => e.k !== 'song');
    const movesPin = next !== pins && hasPinsColumn;
    const nextPins = next.length ? next : null;

    // Optimistic and synchronous before the first await, like every writer here.
    patchUser(id, movesPin ? { listening: value, pins: nextPins } : { listening: value });
    const patch = { listening_to: value };
    if (movesPin) patch.pinned = nextPins;
    const { error } = await sb.from('users').update(patch).eq('id', id);
    if (error) {
      patchUser(id, movesPin ? { listening: prev, pins: pins.length ? pins : null }
                             : { listening: prev });
      // A DB that hasn't run add-listening-to.sql says so in its own words —
      // "couldn't save" would send someone looking at their network instead.
      return { ok: false, error: /listening|column|schema/i.test(error.message || '')
        ? 'Listening to isn’t set up on this server yet.'
        : 'Couldn’t save that, try again.' };
    }
    return { ok: true };
  }

  /* Replace the whole pin list, in order. One write for every act the feature
     has — pin, unpin, reorder, swap — because the list IS the order and half of
     a reorder is a worse state than none of it. Optimistic and synchronous
     before the first await, like every other profile writer here, so the cards
     move under your finger while the save goes out.

     WHAT IT WILL NOT STORE: a post that isn't yours (a pin is a thing you do
     with your own work, and RLS would let you point at anything readable), a
     post that isn't in the world any more, the same post twice (three slots
     holding one card is a bug the reader can't undo without help), a second song
     entry (one window on one status), and anything past the third slot.

     The validation is per-entry and SILENT: a bad one is dropped and the rest
     are saved. The alternative — refusing the whole list because one id went
     stale — would mean a reorder failing outright because a post you pinned
     last week was deleted this morning. */
  async function setPins(list) {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    const id = u.id;
    const prev = u.pins || null;
    const clean = [];
    for (const e of (Array.isArray(list) ? list : [])) {
      if (!e) continue;
      if (e.k === 'post') {
        const post = state.posts.find(p => p.id === e.id);
        if (!post || post.author !== state.session) continue;
        if (clean.some(x => x.k === 'post' && x.id === e.id)) continue;
        clean.push({ k: 'post', id: String(e.id) });
      } else if (e.k === 'home') {
        if (clean.some(x => x.k === 'home')) continue;
        clean.push({ k: 'home' });
      } else if (e.k === 'song') {
        // Bare, and at most one: the entry says "my song goes here" and the song
        // itself lives in `listening_to`. A second window on the same status
        // would draw the same card twice.
        // Song pins are gone (2026-11-08): an old entry is dropped on the
        // next write.
        continue;
      }
      if (clean.length === PIN_MAX) break;
    }
    // An empty list is null and not [], so "no pins" is one value in the column
    // rather than two the readers would both have to know about.
    const value = clean.length ? clean : null;

    patchUser(id, { pins: value });                       // optimistic, synchronous
    const { error } = await sb.from('users').update({ pinned: value }).eq('id', id);
    if (error) {
      patchUser(id, { pins: prev });
      // A DB that hasn't run add-pins.sql says so in its own words, the same way
      // the listening status does — "couldn't save" would send someone looking
      // at their network instead of at their migrations.
      // A CHECK refusal (23514) is the cap: users_pinned_shape names "pinned",
      // so it used to read as the column missing. Until pins-four.sql runs the
      // database holds three while the client offers four (found 2026-11-09).
      if (error.code === '23514')
        return { ok: false, error: 'Your profile can hold three pins for now. Unpin one first.' };
      return { ok: false, error: error.code === '42703' || /column .*pinned/i.test(error.message || '')
        ? 'Pinned cards aren\u2019t set up on this server yet.'
        : 'Couldn\u2019t save that, try again.' };
    }
    return { ok: true };
  }

  async function updateProfile({ name, bio, pronouns, isPrivate } = {}) {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    name = (name || '').trim();
    bio = (bio || '').trim();
    pronouns = (pronouns || '').trim();
    if (!name) return { ok: false, error: 'Add a display name.' };
    if (name.length > 40) return { ok: false, error: 'Name: keep it under 40 characters.' };
    if (bio.length > 160) return { ok: false, error: 'Bio: keep it under 160 characters.' };
    // Empty means "nothing shown", which is null, not '' — matches the column's
    // own default and mapUser's `if (u.pronouns)` read.
    const patch = { name, bio, pronouns: pronouns || null };
    if (typeof isPrivate === 'boolean') patch.private = isPrivate;
    let { error } = await sb.from('users').update(patch).eq('id', u.id);
    // Tolerate a DB that hasn't run the privacy/pronouns migrations yet: those
    // columns may not exist, so retry the rest of the save without them rather
    // than failing the whole edit. (The UI still reflects the change until reload.)
    if (error && 'private' in patch && /private|column|schema/i.test(error.message || '')) {
      delete patch.private;
      ({ error } = await sb.from('users').update(patch).eq('id', u.id));
    }
    if (error && 'pronouns' in patch && /pronouns|column|schema/i.test(error.message || '')) {
      delete patch.pronouns;
      ({ error } = await sb.from('users').update(patch).eq('id', u.id));
    }
    if (error) return { ok: false, error: 'Couldn’t save your changes.' };
    patchUser(u.id, patch);
    return { ok: true };
  }

  // ── Push notifications ───────────────────────────────────────────────────────
  // TWO TRANSPORTS, ONE SWITCH. The web subscribes through a service worker with
  // the VAPID key (Web Push); the App Store build registers with APNs instead,
  // because a WKWebView has no PushManager at all — the Push API on iOS is
  // Safari-and-home-screen-only, so in the app the web path isn't degraded, it
  // is simply absent. That's the whole reason push went quiet in the app: nothing
  // broke, `pushSupported()` just answered false and every piece of push UI
  // correctly hid itself.
  //
  // Only the ADDRESS differs. The pre-prompt card, the profile toggle, the
  // Edge Function's fan-out and the `push_subscriptions` table are all shared, and
  // an APNs row is an ordinary row: `endpoint = 'apns:<hex device token>'` with
  // empty keys. That prefix is doing the work a `platform` column would, which is
  // why this needed no migration — the sender branches on it and the RLS,
  // uniqueness and per-user index it already had all still mean the right thing.
  //
  // The permission prompt must come from a tap on both sides (iOS gives one shot
  // and a "no" is permanent), which is what the soft pre-prompt exists to protect.

  // The App Store build. Capacitor injects its bridge before any app JS runs, so
  // the bridge itself is the tell — same predicate as app.js's `nativeShell()`,
  // duplicated rather than shared because store.js loads first and knows nothing
  // about the view layer.
  const nativeShell = () => !!window.Capacitor?.toNative;
  // No build step, so no `registerPlugin` wrapper (it's an ES module) — the raw
  // bridge instead, exactly as app.js does for Haptics. Push needs answers back,
  // though, so it's `nativePromise` for calls and `nativeCallback` for events,
  // not the fire-and-forget `toNative`.
  const capPush = (method, options) =>
    window.Capacitor.nativePromise('PushNotifications', method, options || {});
  const onPush = (eventName, fn) => {
    try { window.Capacitor.nativeCallback('PushNotifications', 'addListener', { eventName }, fn); }
    catch { /* older bridge; the listener just never fires */ }
  };
  // EVERY await that crosses the bridge gets an end, and that rule is the whole
  // lesson of the "Turning on…" that never changed back. A native call which
  // simply never answers is indistinguishable from a slow one, and the push UI
  // is made of controls that have already relabelled or disabled themselves by
  // the time they start waiting. Bounding only the FIRST await was not enough —
  // it fell back to an unbounded read, which then hung in its place.
  const capPushIn = (method, ms) => Promise.race([
    capPush(method),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);
  // The OS permission read, which every path here starts from. Short bound: it's
  // a local UNUserNotificationCenter lookup with no network in it, so anything
  // slower than this is wedged rather than busy.
  //
  // Two bounds, and the shorter one is the one that gates the SPLASH. pushPrime
  // is awaited by init, so on a wedged bridge its timeout is time the reader
  // spends looking at the boot screen — measured at 4.2s when both used the same
  // value, which is a hang by any other name. It can also afford to give up
  // soonest: its fallback ('prompt') is the correct assumption on a first launch
  // and the only cost of being wrong is one pre-prompt card. The interactive
  // reads happen behind a control that has already disabled itself, where
  // waiting is legible, so they keep the longer bound.
  const PERM_READ_WAIT = 4000;
  const PERM_PRIME_WAIT = 2000;
  async function readPerm(ms = PERM_READ_WAIT) {
    try { return (await capPushIn('checkPermissions', ms))?.receive || ''; }
    catch { return ''; }
  }

  // Last known OS permission in the native shell, primed at boot. The web reads
  // `Notification.permission` synchronously and the push UI is built
  // synchronously, so the native side has to keep a cached answer to match —
  // there is no sync read of UNUserNotificationCenter. Null means "not asked yet",
  // which reads as 'default' and is the truth on a first launch anyway.
  let nativePerm = null;
  // The APNs token this device last handed us, so `disablePush` knows which row
  // to drop and a re-launch can tell a rotated token from an unchanged one.
  const APNS_KEY = 'tria:apns-token';

  function pushSupported() {
    if (nativeShell()) return true;
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  // Is push actually ARMED on this device — permitted AND holding an address we
  // have saved? Synchronous, because both the pre-prompt card and the profile
  // switch render synchronously and a control that paints the wrong state and
  // corrects itself a moment later is its own bug report. Permission alone was
  // the old guess and it is not the same question: turning notifications off
  // leaves the OS permission granted on purpose (see disablePush), so a switch
  // reading permission painted itself back ON the moment you reopened the modal.
  //
  // The web can't answer the second half synchronously — a live PushManager
  // subscription is an async read — so it keeps a mirror of the same fact in the
  // same key, written wherever the subscription is written.
  function pushArmed() {
    return pushPermission() === 'granted' && !!localStorage.getItem(APNS_KEY);
  }

  // Read the OS permission into the cache the push UI renders from. Awaited by
  // init() BEFORE the first route, because until it lands `nativePerm` is null,
  // which reads as 'default', which is the one value that means "we have never
  // asked" — so a fully subscribed user got the "Stay in the loop" pre-prompt on
  // Updates, and nothing re-rendered when the real answer arrived, so it sat
  // there for the whole session. Bounded and swallowed: a boot must not wait on
  // the bridge, and 'prompt' is the right thing to assume if it won't answer.
  async function pushPrime() {
    if (!nativeShell()) return;
    nativePerm = (await readPerm(PERM_PRIME_WAIT)) || 'prompt';
  }

  // Everything Tria has already delivered, cleared out of Notification Center.
  // Called when Updates is opened: the ledger on screen is the same news, and a
  // shade still holding a week of read notifications is the badge this app
  // deliberately doesn't set, arriving by another route. Native-only and
  // failure-tolerant — the plugin rejects this until the APNs registration
  // callback has fired at least once, which is a normal state on a device that
  // has never turned push on.
  async function clearDelivered() {
    // Gated on pushArmed() rather than just the shell, and the gate is exact
    // rather than tidy: the plugin rejects this call until the APNs registration
    // callback has fired at least once in this launch, which happens in
    // pushResume — and pushResume runs on precisely the condition below. So off
    // that condition the call cannot succeed, and ungated it was one guaranteed
    // rejection (logged by Capacitor's own bridge, twice) on every single visit
    // to Updates by everyone who doesn't have push on.
    if (!nativeShell() || !pushArmed()) return;
    try { await capPushIn('removeAllDeliveredNotifications', 4000); } catch { /* nothing to clear */ }
  }

  // Hand the reader to Tria's own page in iOS Settings, resolving true only if
  // the OS actually took the hand-off. This is the escape hatch from the one
  // permanent push state: `requestAuthorization` is a ONE-SHOT per install, so a
  // "Don't Allow" (or a later switch-off in Settings) can never be undone from
  // inside the app — `requestPermissions` just resolves 'denied' with no prompt,
  // forever. Without a route out, the profile's Notifications switch is a
  // control that visibly does nothing, which is the same class of bug as the
  // inert `target="_blank"` link.
  //
  // Native only, and it has to be: `location.href = 'app-settings:'` is
  // completely inert in the webview and @capacitor/browser takes web URLs only.
  // `TriaSettings` is Tria's own one-method plugin, registered from
  // `TriaViewController.capacitorDidLoad`. False on the web, where a browser's
  // permission is re-askable from site settings the reader already knows.
  async function openAppSettings() {
    if (!nativeShell()) return false;
    try {
      await window.Capacitor.nativePromise('TriaSettings', 'openSettings', {});
      return true;
    } catch { return false; }
  }

  // Permission as the three words the web uses, whichever shell we're in. The
  // push UI is rendered synchronously and can't await, and reaching for
  // `Notification.permission` directly in the app would throw — there is no
  // `Notification` in a WKWebView.
  function pushPermission() {
    if (nativeShell()) return nativePerm === 'granted' ? 'granted'
      : nativePerm === 'denied' ? 'denied' : 'default';
    return typeof Notification !== 'undefined' ? Notification.permission : 'denied';
  }

  // Ask the OS for the token and resolve with it. `register()` resolves the
  // instant it has *asked*; the token arrives later on the `registration` event,
  // so the listener has to be in place before the call. A device with no network
  // can leave both events unfired, hence the timeout — a hung promise here would
  // hang the "Turning on…" button forever.
  //
  // The two events are wired ONCE, at module scope, and handed to whoever is
  // currently waiting. They used to be registered inside this function, which
  // meant a fresh pair of permanent bridge callbacks on every launch and every
  // tap of the switch: Capacitor keeps an `addListener` call alive for the life
  // of the webview and nothing here ever removed one, so the list only grew.
  let tokenWaiter = null;
  let pushWired = false;
  function wirePushEvents() {
    if (pushWired || !nativeShell()) return;
    pushWired = true;
    onPush('registration', (d) => {
      const w = tokenWaiter; tokenWaiter = null; w?.resolve(d && d.value);
    });
    onPush('registrationError', (d) => {
      console.warn('[tria push] APNs refused to register:', JSON.stringify(d || {}));
      const w = tokenWaiter; tokenWaiter = null; w?.reject(new Error('apns'));
    });
  }

  function apnsToken() {
    wirePushEvents();
    return new Promise((resolve, reject) => {
      let done = false;
      // Only ever clear the waiter if it's still OURS — a later call may have
      // installed its own before this one's timeout fires, and stealing that
      // slot would strand the request that is actually in flight.
      const mine = {};
      const settle = (fn, v) => {
        if (done) return;
        done = true;
        if (tokenWaiter === mine) tokenWaiter = null;
        fn(v);
      };
      mine.resolve = (v) => settle(resolve, v);
      mine.reject = (e) => settle(reject, e);
      tokenWaiter = mine;
      setTimeout(() => {
        if (!done) console.warn('[tria push] no APNs token after 12s');
        settle(reject, new Error('timeout'));
      }, 12000);
      capPush('register').catch(() => settle(reject, new Error('register')));
    });
  }

  // Ask the OS for permission, and always come back with an answer.
  //
  // `requestPermissions` resolves ONLY when the system alert is answered, so on
  // its own it is an unbounded await — the same hung promise `apnsToken` is
  // already guarded against, one step earlier in the same function, and the
  // guard was never carried back here. There are real states where the answer
  // never arrives: backgrounding the app while the alert is up leaves the
  // completion unfired, and every later request made while that first one is
  // still outstanding goes the same way. That is what strands the switch on
  // "Turning on…" with no toast, no sheet and no way back, and why the profile
  // toggle goes dead in the same session — it is issuing a second request behind
  // the first one's ghost.
  //
  // So bound the wait, then don't guess what happened: `checkPermissions` reads
  // the state the OS actually holds, which answers correctly even when the alert
  // WAS answered and only its callback went missing.
  //
  // TWO bounds, and the second one is the fix to the fix. The first version of
  // this bounded `requestPermissions` and then fell back to a BARE
  // `checkPermissions` — another unbounded bridge await, on the exact path taken
  // when the bridge has just proved it can leave a call unanswered. So the dead
  // end came straight back, 60 seconds later. The recovery read is bounded too
  // now (`readPerm`), and an empty answer from both is reported as "no answer"
  // rather than silently becoming a denial.
  //
  // 20s, not 60. While the alert is up the button underneath it is invisible, so
  // the bound only ever costs the width of a dead end — but a minute of a button
  // reading "Turning on…" is not a bound anyone experiences as one, and nobody
  // takes twenty seconds to answer an alert they are looking at.
  const PERM_WAIT = 20000;
  async function requestPerm() {
    let perm = '';
    try {
      perm = await Promise.race([
        capPush('requestPermissions').then((r) => r?.receive || ''),
        new Promise((res) => setTimeout(() => res(''), PERM_WAIT)),
      ]);
    } catch { perm = ''; }
    if (perm) return perm;
    console.warn('[tria push] the permission alert was never answered; reading the OS state instead');
    return await readPerm();
  }

  // The last place this path can hang. A bare network call has no timeout of its
  // own, and it is awaited by a button that has already relabelled itself, so
  // silence here reads exactly like the bug above. A rejection was always
  // handled; now the wait has an end too.
  const SAVE_WAIT = 15000;
  const withWait = (thenable, ms) => Promise.race([
    thenable,
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);

  // Save this device's address against the signed-in user, THROUGH AN RPC,
  // because a plain upsert could not move a device between accounts.
  //
  // `endpoint` is unique (it's the device's mailbox), so the second account to
  // sign in on one phone always collides. `upsert(onConflict: 'endpoint')` is an
  // INSERT ... ON CONFLICT DO UPDATE, and Postgres checks the UPDATE policy's
  // USING clause against the EXISTING row — which still said `user_id` = the
  // account that signed out. So the write was rejected, and the DELETE policy is
  // gated identically, so the new user couldn't clear the row either. The old
  // account went on receiving notifications on a phone that was no longer theirs
  // and the new one could never register, from a warning in a console nobody was
  // reading. `claim_push_endpoint` is SECURITY DEFINER and takes the user from
  // auth.uid(), so the handover is possible and is still only ever to yourself
  // (supabase/push-endpoint-handover.sql).
  //
  // Falls back to the old upsert if the function isn't there yet (PGRST202) —
  // same tolerance every other migration in this client gets, and on a database
  // that hasn't run it the upsert is exactly as good as it ever was: fine until
  // the day someone switches accounts.
  async function saveEndpoint(row) {
    try {
      const { error } = await withWait(
        sb.rpc('claim_push_endpoint', {
          p_endpoint: row.endpoint, p_p256dh: row.p256dh || '', p_auth: row.auth || '',
        }), SAVE_WAIT);
      if (error && error.code === 'PGRST202') {
        console.warn('[tria push] claim_push_endpoint is missing; falling back to upsert. Run supabase/push-endpoint-handover.sql.');
        const { error: upErr } = await withWait(
          sb.from('push_subscriptions').upsert(row, { onConflict: 'endpoint' }), SAVE_WAIT);
        if (upErr) console.warn('[tria push] the subscription did not save:', upErr.message || upErr);
        return !upErr;
      }
      if (error) console.warn('[tria push] the subscription did not save:', error.message || error);
      return !error;
    } catch {
      console.warn('[tria push] saving the subscription timed out');
      return false;
    }
  }

  // Give this device's address back — the row goes, the OS permission and the
  // local "push is on" marker stay. Signing out has to do this: the row is the
  // ONLY thing the sender consults, so leaving it behind means the account that
  // just signed out keeps getting its comments read out on a phone somebody else
  // is now holding. It runs while still authenticated, so the ordinary DELETE
  // policy covers it and no RPC is needed.
  async function releaseEndpoint() {
    if (!isAuthed()) return;
    const endpoint = nativeShell()
      ? (localStorage.getItem(APNS_KEY) ? 'apns:' + localStorage.getItem(APNS_KEY) : '')
      : await webEndpoint();
    if (!endpoint) return;
    try { await withWait(sb.from('push_subscriptions').delete().eq('endpoint', endpoint), SAVE_WAIT); }
    catch { /* the sender prunes an unreachable address on its next send */ }
  }

  // This browser's Web Push address, if it still holds a live subscription.
  async function webEndpoint() {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      const sub = reg && await reg.pushManager.getSubscription();
      return sub ? sub.endpoint : '';
    } catch { return ''; }
  }

  // Boot work for the native shell: learn the permission state, and if push is
  // already on, re-register. APNs tokens ROTATE (a restore from backup, a
  // reinstall, occasionally an OS update), and a rotated token fails silently —
  // the old row stays, Apple returns Unregistered, and notifications just stop
  // with nothing anywhere to say why. So every launch re-reads the token and
  // re-upserts it, dropping the previous row if it changed.
  //
  // Called on every launch AND on every sign-in, which is the second half of the
  // same bug releaseEndpoint fixes. It used to run once, at boot, behind a
  // `currentUser()` check — so someone who signed in during a session never had
  // their device registered at all, and the row on that phone went on pointing
  // at whoever used it last until the next cold launch. Signing out now hands
  // the address back and signing in claims it, so the pair always names the
  // person actually holding the phone.
  async function pushResume() {
    const u = currentUser();
    if (!u) return;
    // Resume only what was already ON. Turning push off leaves the OS permission
    // granted (see disablePush) and only drops the row, so "granted" alone is not
    // consent — without this the next launch would quietly re-subscribe a device
    // whose owner had just switched it off.
    const had = localStorage.getItem(APNS_KEY) || '';
    if (!had) return;

    if (!nativeShell()) {
      // The web keeps its PushManager subscription across a sign-out; only the
      // row went. Re-point it at whoever is signed in now.
      if (pushPermission() !== 'granted') return;
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg && await reg.pushManager.getSubscription();
        if (!sub) return;
        const j = sub.toJSON();
        await saveEndpoint({ user_id: u.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
      } catch { /* the subscription is gone; the switch will say so */ }
      return;
    }

    if (nativePerm !== 'granted') return;
    try {
      const token = await apnsToken();
      if (!token) return;
      if (await saveEndpoint({ user_id: u.id, endpoint: 'apns:' + token, p256dh: '', auth: '' })) {
        localStorage.setItem(APNS_KEY, token);
        if (had && had !== token)
          await sb.from('push_subscriptions').delete().eq('endpoint', 'apns:' + had);
      }
    } catch { /* no token this launch; the stored row keeps working or gets pruned */ }
  }

  // VAPID public key is base64url; PushManager wants the raw bytes.
  function vapidKeyBytes(base64) {
    const pad = '='.repeat((4 - (base64.length % 4)) % 4);
    const b64 = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function swRegistration() {
    const existing = await navigator.serviceWorker.getRegistration();
    return existing || navigator.serviceWorker.register('sw.js');
  }

  // Is THIS device currently subscribed and still permitted?
  async function pushSubscribed() {
    if (!pushSupported()) return false;
    if (nativeShell()) {
      nativePerm = (await readPerm()) || nativePerm || 'prompt';
      return nativePerm === 'granted' && !!localStorage.getItem(APNS_KEY);
    }
    if (Notification.permission !== 'granted') return false;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const on = !!(reg && await reg.pushManager.getSubscription());
      // Keep the sync mirror honest — pushArmed() renders off it.
      if (on) localStorage.setItem(APNS_KEY, 'web');
      else localStorage.removeItem(APNS_KEY);
      return on;
    } catch { return false; }
  }

  // Turn ON. Must be called from a user gesture — both platforms raise the OS
  // prompt only then, and on iOS a decline is permanent. Asks permission, gets
  // this device's address, stores it against the signed-in user.
  async function enablePush() {
    const u = currentUser();
    if (!u) return { ok: false, error: 'You need to be signed in.' };
    if (!pushSupported()) return { ok: false, error: 'This device can’t do notifications.' };

    if (nativeShell()) {
      const perm = await requestPerm();
      // An empty answer means the OS never told us, which is NOT a denial —
      // writing 'denied' into the cache there would hide the pre-prompt card for
      // good on a device that has simply not been asked yet.
      if (perm === 'granted' || perm === 'denied') nativePerm = perm;
      if (perm !== 'granted') {
        console.warn('[tria push] permission not granted:', perm || '(no answer)');
        return {
          ok: false,
          blocked: perm === 'denied',
          error: perm === 'denied'
            ? 'Notifications are off. You can turn them on in your settings.'
            : 'Notifications didn’t turn on. Try again in a moment.',
        };
      }

      let token;
      try { token = await apnsToken(); }
      catch { return { ok: false, error: 'Couldn’t set up notifications on this device.' }; }
      if (!token) return { ok: false, error: 'Couldn’t set up notifications on this device.' };

      if (!(await saveEndpoint({ user_id: u.id, endpoint: 'apns:' + token, p256dh: '', auth: '' })))
        return { ok: false, error: 'Couldn’t save your notification settings.' };
      localStorage.setItem(APNS_KEY, token);
      return { ok: true };
    }

    const key = (window.TRIA_CONFIG || {}).vapidPublicKey;
    if (!key) return { ok: false, error: 'Notifications aren’t set up yet.' };

    let perm;
    try { perm = await Notification.requestPermission(); }
    catch { return { ok: false, error: 'Couldn’t reach notification settings.' }; }
    if (perm !== 'granted')
      return { ok: false, error: 'Notifications are off. You can turn them on in your settings.', blocked: perm === 'denied' };

    let sub;
    try {
      const reg = await swRegistration();
      await navigator.serviceWorker.ready;
      sub = await reg.pushManager.getSubscription()
        || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKeyBytes(key) });
    } catch { return { ok: false, error: 'Couldn’t set up notifications on this device.' }; }

    const j = sub.toJSON();
    if (!(await saveEndpoint({ user_id: u.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth })))
      return { ok: false, error: 'Couldn’t save your notification settings.' };
    localStorage.setItem(APNS_KEY, 'web');   // the sync mirror pushArmed() reads
    return { ok: true };
  }

  // Turn OFF. Dropping the stored row IS the off switch on both sides — it's the
  // only thing the sender consults. The web also unsubscribes the device (there's
  // a live PushManager subscription to release); iOS keeps the OS permission,
  // since taking it back would mean re-spending the one prompt to turn push on
  // again, and the row being gone already means nothing is sent.
  async function disablePush() {
    if (nativeShell()) {
      const token = localStorage.getItem(APNS_KEY);
      localStorage.removeItem(APNS_KEY);
      // The row first: it is the off switch, and a bridge that never answers
      // must not stand between the reader and it.
      try { if (token) await withWait(sb.from('push_subscriptions').delete().eq('endpoint', 'apns:' + token), SAVE_WAIT); }
      catch { /* the sender prunes an unreachable token on its next send */ }
      try { await capPushIn('unregister', PERM_READ_WAIT); } catch { /* the row is what counts */ }
      return { ok: true };
    }
    localStorage.removeItem(APNS_KEY);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg && await reg.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        await sb.from('push_subscriptions').delete().eq('endpoint', endpoint);
      }
    } catch { /* leave the row; the sender prunes dead endpoints on 404/410 */ }
    return { ok: true };
  }

  /* The open ping (supabase/admin-dashboard.sql, Zoe 2026-11-11): one row per
     install and one per person per day opened, for the admin dashboard's
     funnel and actives. Tria's only usage tracking: first party, no SDK, no
     events. Fire and forget; a database without the file says PGRST202 once and
     the ping stops for the session. */
  let openPing = true;
  function noteOpen({ device, platform, os, version, source, ref }) {
    if (!openPing || !device) return;
    sb.rpc('note_open', {
      p_device: device, p_platform: platform, p_os: os,
      p_version: version || null, p_source: source || 'direct', p_ref: ref || null,
    }).then(({ error }) => {
      if (error && (error.code === 'PGRST202' || error.code === '42883')) openPing = false;
    }, () => { /* offline: the next open tries again */ });
  }

  /* ── Minigames (2026-11-28) ──────────────────────────────────────────────────
     Not in the world cache (a game is somewhere you go, not something the feed
     reads).

     RUNS (minigames.sql): a finished run on the account, shown
     nowhere since the game's card went (2026-12-27). `gamesReady` is false until the table
     answers; the games play either way and each phone keeps its own best.

     Two players (rooms, seats, invites over Realtime) went on 2026-12-27. The
     table still holds the old `duo` rows; nothing reads or writes one. */
  let gamesLive = null;
  async function probeGames() {
    if (!state.session) return false;
    if (gamesLive !== null) return gamesLive;
    const { error } = await sb.from('game_runs').select('id').limit(1);
    gamesLive = !error;
    if (error && error.code !== 'PGRST205' && error.code !== '42P01') gamesLive = null;   // a blip: ask again later
    return !!gamesLive;
  }
  const gamesReady = () => gamesLive === true && !!state.session;
  // a finished run, on your account
  async function saveRun({ game, score, detail }) {
    const me = currentUser();
    if (!me || !(await probeGames())) return { ok: false };
    const row = { user_id: me.id, game, mode: 'solo', score: Math.max(0, Math.min(100000, Math.round(score) || 0)), detail: detail || null };
    const { error } = await sb.from('game_runs').insert(row);
    if (error) { console.warn('[tria] game run not saved:', error.message); return { ok: false }; }
    return { ok: true };
  }
  // Your best solo run on the account, 0 with none, null if it couldn't be read.
  async function bestRun(game) {
    const me = currentUser();
    if (!me || !(await probeGames())) return null;
    const { data, error } = await sb.from('game_runs').select('score')
      .eq('user_id', me.id).eq('game', game).eq('mode', 'solo')
      .order('score', { ascending: false }).limit(1);
    return error ? null : (data && data[0] ? data[0].score : 0);
  }
  /* TRIA CITY'S HOMES (tria-city.sql): a person's Mini and room, so they follow
     you and your neighbours see the Mini you made. `cityReady` is false until
     the table answers; the city plays either way, each phone keeping its own. */
  let cityLive = null;
  async function probeCity() {
    if (!state.session) return false;
    if (cityLive !== null) return cityLive;
    const { error } = await sb.from('city_homes').select('user_id').limit(1);
    cityLive = !error;
    if (error && error.code !== 'PGRST205' && error.code !== '42P01') cityLive = null;   // a blip: ask again later
    return !!cityLive;
  }
  const cityReady = () => cityLive === true && !!state.session;
  const cityMissing = () => cityLive === false;   // the table isn't there, which is not the same as no answer
  /* KIN (kin.sql): your Kin, the companions you've made and which one is out
     with you, `{ v, out, list }` in `city_homes.kin`. `kinReady` is false until
     the column answers; till then each phone keeps its own Kin and no one
     else's is seen, and saveHome never names the column. */
  let kinLive = null;
  async function probeKin() {
    if (!(await probeCity())) return false;
    if (kinLive !== null) return kinLive;
    const { error } = await sb.from('city_homes').select('kin').limit(1);
    kinLive = !error;
    if (error && error.code !== '42703' && error.code !== 'PGRST204') kinLive = null;   // a blip: ask again later
    return !!kinLive;
  }
  const kinReady = () => kinLive === true && !!state.session;
  /* OUTFITS (outfits.sql): your Mini's saved outfits, the hanger's rack, an
     array in `city_homes.outfits`. Only yours is ever read (no one browses
     another's rack). Until the column answers each phone keeps its own, and
     saveHome never names it. */
  let outfitsLive = null;
  async function probeOutfits() {
    if (!(await probeCity())) return false;
    if (outfitsLive !== null) return outfitsLive;
    const { error } = await sb.from('city_homes').select('outfits').limit(1);
    outfitsLive = !error;
    if (error && error.code !== '42703' && error.code !== 'PGRST204') outfitsLive = null;   // a blip: ask again later
    return !!outfitsLive;
  }
  const outfitsReady = () => outfitsLive === true && !!state.session;
  // every home you can read: [{ id, mini, room, kin, at }] (at in ms), or null without the table; yours
  // carries its outfits once outfits.sql has run
  async function cityHomes() {
    if (!(await probeCity())) return null;
    const me = currentUser();
    const [kin, outfits] = await Promise.all([probeKin(), me ? probeOutfits() : false]);
    const [all, mine] = await Promise.all([
      sb.from('city_homes').select('user_id, mini, room, updated_at' + (kin ? ', kin' : '')).limit(5000),
      outfits ? sb.from('city_homes').select('outfits').eq('user_id', me.id).maybeSingle() : null,
    ]);
    if (all.error) return null;
    // a Kin made before kin.sql ran is only on this phone: it goes up the first time the account is found without
    // one, so everyone sees it with no edit needed. `updated_at` is left alone, the home itself hasn't changed
    const own = kin && me && (all.data || []).find(r => r.user_id === me.id);
    if (own && !own.kin) {
      let kept = null;
      try { kept = (JSON.parse(localStorage.getItem(`triacity.home.${me.id}`) || 'null') || {}).kin; } catch { /* private */ }
      if (kept && Array.isArray(kept.list) && kept.list.length) {
        const { error } = await sb.from('city_homes').update({ kin: kept }).eq('user_id', me.id).is('kin', null);
        if (error) console.warn('[tria] Kin not saved:', error.message); else own.kin = kept;
      }
    }
    const rack = mine && !mine.error && mine.data && Array.isArray(mine.data.outfits) ? mine.data.outfits : undefined;
    return (all.data || []).map(r => ({ id: r.user_id, mini: r.mini, room: r.room, kin: r.kin && typeof r.kin === 'object' ? r.kin : null,
      outfits: me && r.user_id === me.id ? rack : undefined, at: Date.parse(r.updated_at) || 0 }));
  }
  /* MINI CITY'S LIGHTS (city-lights.sql): a Set of the ids who opened Tria
     today or yesterday, or null until the function answers. Otherwise a window
     lights off what this reader can already see: a post, comment or like by
     them in the last 36 hours. You are always home. */
  const LIGHTS_MS = 36 * 3600e3;
  async function cityLights() {
    if (!state.session) return null;
    const { data, error } = await sb.rpc('city_lights');
    if (error) return null;
    return new Set((data || []).map(r => String(typeof r === 'object' && r ? r.city_lights ?? Object.values(r)[0] : r)));
  }
  function cityLightsSeen(ms = LIGHTS_MS) {
    const since = new Date(Date.now() - ms).toISOString(), seen = new Set();
    const byName = new Map(state.users.map(u => [u.username, u.id]));
    const note = (name, ts) => { if (name && ts && ts >= since) { const id = byName.get(name); if (id) seen.add(String(id)); } };
    for (const p of state.posts) note(p.author, p._ts);
    for (const c of state.comments) note(c.author, c._ts || c.date);
    for (const l of state.likes) note(l.user, l._ts);
    return seen;
  }
  /* WHO IS HERE (here-now.sql, 2027-01-02, Zoe: "make it live so its always
     everyone actually on the app"). One call says you are (`true`), says you've
     put Tria away (`false`) or only asks (`null`), and answers with your MUTUAL
     FRIENDS who are on: `now`, and `hour`, on within the hour. The database
     holds that rule and never hands out a time. When to call is app.js's
     (hereBeat). null is no answer; `hereMissing` is the database without the
     file, and then the city is as it was before. */
  let hereLive = null, hereLast = null;   // { who, at, now: Set, hour: Set }
  async function imHere(on) {
    const who = state.session;
    if (!who || hereLive === false) return null;
    const { data, error } = await sb.rpc('im_here', { p_here: on });
    if (error) { if (noFunction(error)) hereLive = false; return null; }   // anything else is a blip
    hereLive = true;
    if (!data || typeof data !== 'object' || state.session !== who) return null;
    const ids = (a) => new Set((Array.isArray(a) ? a : []).map(String));
    hereLast = { who, at: Date.now(), now: ids(data.now), hour: ids(data.hour) };
    return hereLast;
  }
  const hereMissing = () => hereLive === false;
  // the last answer, if it is yours and no older than `ms`
  const here = (ms) => hereLast && hereLast.who === state.session && Date.now() - hereLast.at < ms ? hereLast : null;
  // `kin` and `outfits` go only once their SQL has run (probeKin, probeOutfits), and only when handed in
  async function saveHome({ mini, room, kin, outfits }) {
    const me = currentUser();
    if (!me || !mini || typeof mini !== 'object' || !(await probeCity())) return { ok: false };
    const row = { user_id: me.id, mini, room: room || null, updated_at: new Date().toISOString() };
    if (kin !== undefined && (await probeKin())) row.kin = kin && typeof kin === 'object' ? kin : null;
    if (outfits !== undefined && (await probeOutfits())) row.outfits = Array.isArray(outfits) ? outfits : null;
    const { error } = await sb.from('city_homes').upsert(row, { onConflict: 'user_id' });
    if (error) { console.warn('[tria] city home not saved:', error.message); return { ok: false }; }
    return { ok: true };
  }
  /* MINI CITY'S COINS (coins.sql, 2027-01-01). What you have, what is yours and
     what pays, all of it my_coins()'s answer:
     { balance, have, kept, day, pay, done, been, found, street, lately }.
     `coinsReady` is false until the function answers, and everything in Mini City
     is free till then. Nothing here GIVES a coin for using Tria, the database does
     that as the post or the comment lands; only the city's three (a place, an
     animal, one off the street) are asked for, and it says what they were worth. */
  let coinsLive = null;
  const noFunction = (e) => !!e && (e.code === 'PGRST202' || e.code === '42883');
  async function coins() {
    if (!state.session || coinsLive === false) return null;
    const { data, error } = await sb.rpc('my_coins');
    if (error) { if (noFunction(error)) coinsLive = false; return null; }   // anything else is a blip
    coinsLive = true;
    return data && typeof data === 'object' ? data : null;
  }
  const coinsReady = () => coinsLive === true && !!state.session;
  const coinsMissing = () => coinsLive === false;   // there are none, which is not the same as no answer
  // [{ k: a thing's key, c: its price }], all of them or none:
  // { ok: true, balance, have } or { ok: false, short, balance }, and { ok: false } when it couldn't be asked
  async function buyWithCoins(things) {
    if (!coinsReady()) return { ok: false };
    const { data, error } = await sb.rpc('buy_with_coins', { p_things: things });
    if (error) { console.warn('[tria] coins not spent:', error.message); return { ok: false }; }
    return data && typeof data === 'object' ? data : { ok: false };
  }
  // one of the city's own: { got, balance }, got nought when it was already yours
  async function cityCoins(kind, ref) {
    if (!coinsReady()) return null;
    const { data, error } = await sb.rpc('city_coins', { p_kind: kind, p_ref: String(ref) });
    return error || !data ? null : data;
  }
  // what was in your home before there were coins, yours for good (once an account); my_coins()'s answer
  async function keepWithCoins(keys) {
    if (!coinsReady()) return null;
    const { data, error } = await sb.rpc('keep_with_coins', { p_keys: keys });
    return error || !data ? null : data;
  }

  /* INVITES (add-invites.sql). Your code is `zoe-4k2`, its link
     triaonline.com/i/zoe-4k2, and whoever joins with it is your friend at once,
     so it only ever goes out through the share sheet or a code held up in
     person, never onto a page.
     A link followed before there is an account is HELD on this phone for a month
     (holdInvite), and goes up with the signup's own metadata, where the database
     redeems it once the email is confirmed. An Apple or Google sign-in carries no
     metadata, so claimProfile redeems it there. */
  const INVITE_KEY = 'tria:invite';
  const INVITE_MS = 30 * 86400e3;
  // what somebody typed, or the whole link pasted, as the code it is, or ''. The
  // hyphen is the app's: "zoe 4k2" and "zoe4k2" are both zoe-4k2
  function inviteCodeOf(text) {
    let c = String(text || '').trim().toLowerCase().replace(/^.*\/i\//, '').replace(/[?#/].*$/, '').replace(/[\s_]+/g, '-');
    if (/^[a-z0-9]{4,9}$/.test(c)) c = c.slice(0, -3) + '-' + c.slice(-3);
    return /^[a-z0-9]{1,6}-[a-z0-9]{3}$/.test(c) ? c : '';
  }
  function holdInvite(code, source = 'link') {
    code = inviteCodeOf(code);
    if (code) try { localStorage.setItem(INVITE_KEY, JSON.stringify({ code, source, at: Date.now() })); } catch { /* private */ }
  }
  function heldInvite() {
    try {
      const h = JSON.parse(localStorage.getItem(INVITE_KEY) || 'null');
      return h && inviteCodeOf(h.code) && Date.now() - h.at < INVITE_MS ? { code: inviteCodeOf(h.code), source: String(h.source || 'link') } : null;
    } catch { return null; }
  }
  const dropInvite = () => { try { localStorage.removeItem(INVITE_KEY); } catch { /* private */ } };
  // your own code, or null
  async function myInvite() {
    if (!state.session) return null;
    const { data, error } = await sb.rpc('my_invite');
    return error || typeof data !== 'string' ? null : data;
  }
  // whose a code is: { username, name, avatar, accent }, false for nobody's, null when it couldn't be asked
  async function resolveInvite(code) {
    code = inviteCodeOf(code);
    if (!code) return false;
    try {
      const { data, error } = await sb.rpc('resolve_invite', { p_code: code });
      if (error) return null;
      const r = Array.isArray(data) ? data[0] : data;
      return r && r.username ? r : false;
    } catch { return null; }
  }
  // Use one from inside an account. An account is only ever invited once, so `from` is whoever that was
  async function redeemInvite(code, source = 'code') {
    code = inviteCodeOf(code);
    if (!code || !state.session) return { ok: false, error: 'That doesn’t look like a code.' };
    const { data, error } = await sb.rpc('redeem_invite_code', { p_code: code, p_source: source });
    if (error) return { ok: false, error: 'Couldn’t use that code, try again.' };
    dropInvite();
    try { await refresh(); } catch { /* the next pull has them */ }
    return { ok: true, from: typeof data === 'string' ? data : null };
  }
  return {
    noteOpen,
    // Mini City's coins, and invites
    coins, coinsReady, coinsMissing, buyWithCoins, cityCoins, keepWithCoins,
    inviteCodeOf, holdInvite, heldInvite, dropInvite, myInvite, resolveInvite, redeemInvite,
    // Minigames
    probeGames, gamesReady, saveRun, bestRun, probeCity, cityReady, cityMissing, cityHomes, cityLights, cityLightsSeen, imHere, here, hereMissing, saveHome, probeKin, kinReady, probeOutfits, outfitsReady,
    init, refresh, keepNow, whenFresh, primePost, threadPrint, newerPosts, reloadChats,
    users, user, currentUser, isPrivate, friends, friendsOf, friendCount, feed, discover, square, canReact, posts, postsBy, audienceCount, audienceOf,
    // Auth
    session, isAuthed, signup, login, logout, loadGuest, deleteAccount,
    requestPasswordReset, updatePassword, resendConfirmation,
    isRecovering, onRecovery,
    signInWithProvider, pendingProfile, claimProfile, usernameFree, isAdmin,
    // Friends
    isFriend, areFriends, addFriend, removeFriend, following, followers,
    requestsSent, requestsReceived, friendStatus,
    declineRequest, undecline, isDeclined, declined,
    // Blocking
    isBlocked, block, unblock,
    // Compose
    dailyAskReady, askedDaily, askedDailyBySlug, dailySuggestReady, suggestDaily,
    createPost, deletePost, updatePost, uploadPhoto, dropUploads,
    // Reposts
    createRepost, undoRepost, originalOf, repostable, repostedByMe, myRepostOf,
    canRepost, quoteAudience, repostRulesReady, probeCarouselMax, carouselMax, probeTakeKinds, placeTakesReady, postMixReady, animalCharmsReady, cyberCharmReady,
    probeCommentEdit, commentEditReady, editComment, probeCommentReplies, commentRepliesReady,
    // Comments
    commentsFor, addComment, deleteComment,
    // Likes
    likesFor, likeCountFor, likedByMe, toggleLike,
    reactionOf, setReaction, songsReady, momentsReady, takesReady, momentLive, MOMENT_MS, ownMoment,
    commentLikesReady, commentLikeCount, commentLikedByMe, toggleCommentLike,
    // Headcount
    headcountFor, rsvpsFor, myRsvp, setRsvp, calendarLink,
    // Polls
    pollVotesFor, myPollVote, votePoll, pollClosed, pollClosesAt,
    // Notifications
    notifications,
    // Chats
    chatsReady, chats, chatRequests, chat, chatMembers, messagesFor, heartsFor, heartedByMe,
    hasActivityChat, activityChat,
    chatsAreNew, startDirectChat, startGroupChat, addChatMembers, removeChatMember, renameChat,
    sendMessage, deleteMessage, toggleMessageHeart, markChatRead, setChatMuted,
    answerChatRequest, clearChat, leaveChat, onChats,
    // Circles (the room; `community` in code, see "Circles")
    communitiesReady, communities, community, communityMembers, communitySize, inCommunity, myCommunities, communitiesOf,
    communityPosts, communityPulse, slugFrom, slugProblem,
    createCommunity, updateCommunity, joinCommunity, leaveCommunity, removeCommunityMember,
    communityToolsReady, setCommunityPhoto, deleteCommunity,
    communityAccentReady, setCommunityAccent,
    communityPrivacyReady, favCirclesReady, favCircleIds, setFavCircle, invitedTo, canJoinCommunity, setCommunityPrivacy, inviteToCommunity,
    // Drafts (the composer's autosave)
    drafts, draftById, draftsReady, newDraftId, saveDraft, dropDraft, syncDrafts,
    // Push
    pushSupported, pushPermission, pushArmed, pushSubscribed, pushResume, enablePush, disablePush,
    clearDelivered, openAppSettings,
    // Profile
    updateAvatar, updateProfile, updateAccent, setListeningTo, localFace,
    charmsReady, updateCharms, uploadSticker, stickerUrl, dropSticker, myStickers,
    // Pins
    setPins,
  };
})();

/* ── View helpers (pure, no state) ────────────────────────────────────────── */

// Initial for a pfp — first letter of the display name.
const initialOf = (name) => (name || '?').trim().charAt(0).toUpperCase();

// A friendly relative-ish date: "today", "yesterday", else "Jun 28".
// One formatter, made once. toLocaleDateString builds a fresh Intl formatter
// on every call, and a feed calls this once per card: about 30ms of a 233-post
// build at a quarter CPU, for the same four characters of month every time.
const SHORT_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
function niceDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  const now = new Date(TODAY + 'T12:00:00');  // app "now"
  const days = Math.round((now - d) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7)  return days + 'd ago';
  return SHORT_DAY.format(d);
}

// How long ago a timestamp was: "Just now", "5m ago", "3h ago", then niceDate's
// "yesterday", "3d ago" and "Jun 28". Falls back to the day when there is no
// timestamp (an older cached row).
function niceAgo(ts, day) {
  const t = Date.parse(ts || '');
  if (!t) return day ? niceDate(day) : '';
  const mins = Math.max(0, Math.floor((Date.now() - t) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return mins + 'm ago';
  if (mins < 1440) return Math.floor(mins / 60) + 'h ago';
  const d = day ? niceDate(day) : '';
  return d === 'today' ? 'yesterday' : d;
}

// An activity's when-line: "Today · 6:30 PM", "Tomorrow", else "Sat, Jul 12".
// Forward-looking phrasing (vs niceDate's ago-phrasing) — plans point ahead.
function eventWhenLabel(dateStr, timeStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const days = Math.round((d - new Date(TODAY + 'T12:00:00')) / 86400000);
  const day =
    days === 0 ? 'Today' :
    days === 1 ? 'Tomorrow' :
    d.toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
      // The year, whenever it isn't this one. Without it a plan saved as 2022
      // read "Sat, Dec 31" like it was coming up, while the app treated it as
      // long past (and quietly offered no Add to calendar).
      ...(dateStr.slice(0, 4) !== TODAY.slice(0, 4) ? { year: 'numeric' } : {}),
    });
  return day + (timeStr ? ` · ${niceTime(timeStr)}` : '');
}

// 'HH:MM' (24h, from <input type="time">) → "6:30 PM".
function niceTime(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

const domainOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

// A calm, tonal stand-in for a photo. Deterministic from the id, drawn as an
// inline SVG data URI so it behaves like a normal <img>, lightbox included.
function placeholderPhoto(id, alt) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const l = 60 + (h % 14);
  const a = `hsl(40 7% ${l}%)`;
  const b = `hsl(40 9% ${l - 17}%)`;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='800'>` +
      `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
        `<stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/>` +
      `</linearGradient></defs>` +
      `<rect width='800' height='800' fill='url(#g)'/>` +
      `<circle cx='620' cy='210' r='120' fill='rgba(255,255,255,0.10)'/>` +
    `</svg>`;
  return { src: 'data:image/svg+xml,' + encodeURIComponent(svg), alt: alt || 'Photo', w: 800, h: 800 };
}

// A post photo/video is uploaded as `…-WIDTHxHEIGHT.ext`, so its pixel size can be
// read straight from the URL — no extra column, no metadata fetch. The feed hands
// the <img>/<video> those width/height attributes so the browser reserves the
// exact space before the bytes arrive, and nothing reflows as media streams in.
// Legacy photos (uploaded before the stamp) and avatars return null and fall back
// gracefully.
function imageDimsFromUrl(url) {
  const m = /-(\d+)x(\d+)\.(?:jpe?g|gif|mp4|webm|mov)/i.exec(url || '');
  if (!m) return null;
  const w = +m[1], h = +m[2];
  return w && h ? { w, h } : null;
}

// A Frame's `image` column holds either a still or a short clip; tell them apart
// by extension so the feed can branch to a <video> instead of an <img>.
function isVideoUrl(url) {
  return /\.(mp4|webm|mov)$/i.test(url || '');
}

// A square thumbnail's picture: the small copy when the upload has one (see
// smallCopy), else the original. No renderer: it was billed per picture.
function thumbUrl(url) {
  const m = /-(hd|hm)[^/]*\.jpg$/.exec(url || '');
  return m ? url.replace(/\.jpg$/, m[1] === 'hm' ? '.md.jpg' : '.sm.jpg') : (url || '');
}

// A trimmed clip stamps its play-window into the filename (…-t<startMs>-<endMs>…),
// same trick as the -WxH dims. The feed + lightbox read it straight off the URL and
// loop just that window — no cut, no re-encode, no metadata round-trip. Whole clips
// (uploaded untrimmed) carry no stamp and return null (play the entire file).
function clipWindowFromUrl(url) {
  const m = /-t(\d+)-(\d+)(?:-\d+x\d+)?\.(?:mp4|webm|mov)(?:$|\?)/i.exec(url || '');
  if (!m) return null;
  const start = +m[1] / 1000, end = +m[2] / 1000;
  return end > start ? { start, end } : null;
}
