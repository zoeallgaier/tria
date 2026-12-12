// Tria — push sender (Supabase Edge Function).
//
// Invoked by Database Webhooks on INSERT into: comments, headcount, friends,
// messages, community_members (a join, for the circle's host), and posts
// (posts only for @mentions in a note and reposts). It figures out WHO should be
// notified, then delivers a push to each of that person's stored devices.
//
// TWO TRANSPORTS, ONE TABLE. A browser stores a Web Push subscription; the iOS
// app stores an APNs device token, because a WKWebView has no Push API at all.
// Both live in `push_subscriptions` and the ADDRESS says which is which: an APNs
// row is `endpoint = 'apns:<hex token>'` with empty keys. That prefix is the
// whole platform discriminator, which is why the app's push needed no migration.
// Everything above `sendTo` — who gets told, and what it says — is shared.
//
// It runs with the service role, so it can read across users (RLS doesn't apply)
// — that's what lets it see a post's author and their subscriptions. Likes are
// deliberately NOT wired to this function: a like stays a silent private nod.
//
// Secrets it needs (set in the dashboard, see the handoff checklist):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:you@…)   — web
//   APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY (the .p8 file's contents)  — iOS
//   APNS_BUNDLE_ID (optional), APNS_ENV (optional: production | sandbox)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.
// Missing APNs secrets are not fatal — web push keeps working and iOS rows are
// skipped with one log line, so half a setup degrades instead of failing.

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') || 'mailto:zoeallgaier@gmail.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
);

const OPEN_URL = './#/updates';   // the fallback landing, when nothing better is known

// Which source a GET ?health answers for. A deploy can't otherwise be told from
// the one before it, so move this whenever the file changes.
const REV = '2026-11-05';

// The app's MENTION_RE: a handle after a non-word, so an email address is nobody.
const MENTION = /(?:^|[^\w@])@([a-z0-9_]{2,20})\b/g;

// WHERE A TAP LANDS. Every notification used to open Updates, because `sendTo`
// defaulted `url` and no caller ever passed one — so "Tap to see their profile"
// didn't, and a comment notification made you find the post yourself.
//
// A post is its own page, `#/p/<id>`, as an Updates row is (2026-11-05; these
// were the author's profile plus `?p=<id>`, which the app only redirected).
// `seek` names the row it was about, so the app lands ON it (seekNow in app.js):
// `c=<comment>` on a post, `pane=going` for a plan's answers. A binary from
// before 2026-11-05 ignores what it doesn't know and opens the post.
const postAt = (postId: string, seek = '') =>
  `./#/p/${encodeURIComponent(postId)}${seek ? `?${seek}` : ''}`;
const commentAt = (postId: string, commentId: string) =>
  postAt(postId, `c=${encodeURIComponent(commentId)}`);
const userPage = (username: string) => `./#/u/${encodeURIComponent(username)}`;

type Row = Record<string, any>;

async function userById(id: string) {
  const { data } = await supabase.from('users').select('id,username,name').eq('id', id).single();
  return data;
}
async function userByName(username: string) {
  const { data } = await supabase.from('users').select('id,username,name').eq('username', username).single();
  return data;
}
async function postById(id: string) {
  const { data } = await supabase.from('posts').select('id,author,type,title,note,take').eq('id', id).single();
  return data;
}
// The circle a post is addressed to (add-circles.sql), or null. Asked on its
// own rather than folded into postById, so a function deployed before that
// migration ran still answers every other question: a missing column is an
// error here, and an error here reads as "no circle".
async function circleOf(postId: string): Promise<string | null> {
  const { data, error } = await supabase.from('posts').select('community_id').eq('id', postId).maybeSingle();
  if (error || !data) return null;
  return (data.community_id as string) || null;
}
// A circle post is for its members, so a push that quotes one is too.
async function inCircle(circleId: string, userId: string) {
  const { data } = await supabase.from('community_members').select('user_id')
    .eq('community_id', circleId).eq('user_id', userId).maybeSingle();
  return !!data;
}

// Mutual = both directed "add" edges exist (see friends table).
async function areFriends(a: string, b: string) {
  const { data } = await supabase.from('friends').select('a,b')
    .or(`and(a.eq.${a},b.eq.${b}),and(a.eq.${b},b.eq.${a})`);
  return (data?.length ?? 0) >= 2;
}

// Could this person read this post row? can_view_post's audience arms, asked
// before a push quotes the row's words at somebody: since a quote picks its
// audience (repost-audience.sql), the original's author may not be in it, and
// a quote is read only by people who can read its original as well
// (can_view_original), so a mention in one asks of both rows.
// A 'list' post's allowlist is written just AFTER the row this webhook fires
// on, so an empty list is asked once more a moment later before it reads as no.
async function canRead(rec: Row, userId: string): Promise<boolean> {
  if (rec.author === userId) return true;
  const aud = (rec.audience as string) || 'circle';
  if (aud === 'public') return true;
  if (aud === 'circle') return areFriends(userId, rec.author as string);
  if (aud === 'community') {
    const circle = rec.community_id as string;
    if (!circle) return false;
    if (await inCircle(circle, userId)) return true;
    const { data } = await supabase.from('communities').select('invite_only').eq('id', circle).maybeSingle();
    return !!data && !data.invite_only;   // a public circle is read by anyone
  }
  if (aud === 'list') {
    for (let i = 0; i < 2; i++) {
      const { data } = await supabase.from('post_audience').select('user_id').eq('post_id', rec.id);
      if (data && data.length) return data.some((r) => r.user_id === userId);
      if (i === 0) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return false;
}

// A note may be stored as the client's small HTML subset (<h1>/<h2>/<p>/<ul>/<li>/
// <strong>/<em>, see richNote in app.js), so anything that quotes one in an alert has to
// flatten it first or the reader gets "<p>" in their lock screen. Block ends
// and line breaks (a stanza's <br>) become a space so two paragraphs or two
// lines don't fuse into one word; the entities the
// serializer wrote (it escapes & < > ") come back as characters, & last so a
// literal "&amp;lt;" can't be decoded twice. Titles are stored plain and are not
// put through this — a title with a literal < in it would lose the rest of itself.
function plain(t: string): string {
  return (t || '')
    .replace(/<\/(p|h1|h2|li)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// How the post reads to its author in a notification body.
function postLabel(post: Row | null): string {
  const t = (post?.title || plain((post?.note as string) ?? '')).trim();
  if (t) { const s = t.length > 44 ? t.slice(0, 44).trimEnd() + '…' : t; return `“${s}”`; }
  // A Take with no words of its own names what it's about (add-takes.sql).
  const about = (post?.take as { title?: string } | null)?.title;
  if (about) { const s = about.length > 40 ? about.slice(0, 40).trimEnd() + '…' : about; return `your take on ${s}`; }
  return post?.type === 'photo' ? 'your frame' : 'your post';
}
// The app's SONG_IN_TEXT: a music service's link in a message.
const SONG_IN_TEXT = /https?:\/\/(?:open\.spotify\.com|(?:[a-z]+\.)?music\.apple\.com|music\.youtube\.com)\/\S+/i;
function snip(t: string, n = 90) { t = (t || '').trim(); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; }

// ── APNs ─────────────────────────────────────────────────────────────────────
// Apple wants a provider JWT signed ES256 with the .p8 auth key, and it wants
// that token reused: minting one per push earns a 429 (TooManyProviderTokenUpdates),
// and one older than an hour is rejected outright. An Edge Function instance does
// NOT reliably outlive that: every cold start lost a cache at module scope and
// minted afresh, as often as the function went idle. So `iat` is the current
// half hour rather than the current second, which every instance agrees on, and a
// token is reused for its half hour. Apple allows one new token per 20 minutes.
const APNS_BUNDLE_ID = Deno.env.get('APNS_BUNDLE_ID') || 'com.triaonline.tria';
const APNS_ENV = Deno.env.get('APNS_ENV') || '';
// A debug build registers with APNs SANDBOX and TestFlight/App Store with
// production, off the same `aps-environment: development` entitlement (codesign
// rewrites it at distribution signing). Nothing in the token says which one it
// came from, so with APNS_ENV unset we try production and fall back to sandbox
// on BadDeviceToken. That costs one wasted request on a dev device and saves
// the "push works on TestFlight but not on my phone" afternoon.
const APNS_HOSTS = APNS_ENV === 'sandbox' ? ['api.sandbox.push.apple.com']
  : APNS_ENV === 'production' ? ['api.push.apple.com']
  : ['api.push.apple.com', 'api.sandbox.push.apple.com'];

const b64url = (b: Uint8Array | string) =>
  btoa(typeof b === 'string' ? b : String.fromCharCode(...b))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let apnsKey: CryptoKey | null = null;
const APNS_WINDOW = 30 * 60;   // seconds
let apnsJwt = { token: '', iat: 0 };

async function apnsAuth(): Promise<string | null> {
  const kid = Deno.env.get('APNS_KEY_ID');
  const iss = Deno.env.get('APNS_TEAM_ID');
  const pem = Deno.env.get('APNS_PRIVATE_KEY');
  if (!kid || !iss || !pem) return null;
  const now = Math.floor(Date.now() / 1000);
  const iat = now - (now % APNS_WINDOW);
  if (apnsJwt.token && apnsJwt.iat === iat) return apnsJwt.token;

  if (!apnsKey) {
    // The .p8 is PKCS#8 PEM. Strip the armour and the newlines a dashboard
    // secret field is liable to mangle, the literal backslash-n kind included,
    // then import as a P-256 signing key.
    const der = Uint8Array.from(
      atob(pem.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')),
      (c) => c.charCodeAt(0));
    apnsKey = await crypto.subtle.importKey(
      'pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  }
  const head = b64url(JSON.stringify({ alg: 'ES256', kid }));
  const body = b64url(JSON.stringify({ iss, iat }));
  // WebCrypto's ECDSA output is already the raw r‖s pair JWS wants — no DER unwrap.
  const sig = new Uint8Array(await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, apnsKey,
    new TextEncoder().encode(`${head}.${body}`)));
  apnsJwt = { token: `${head}.${body}.${b64url(sig)}`, iat };
  return apnsJwt.token;
}

// Deliver to one device token. Resolves true if the row should be pruned.
async function sendApns(token: string, payload: Row): Promise<boolean> {
  // A key that won't import used to throw from here, up through the Promise.all
  // in `deliver` and out of `handle`, so everybody after the first iOS recipient
  // of a group message went untold. One device's trouble is that device's.
  let jwt: string | null;
  try { jwt = await apnsAuth(); }
  catch (e) { console.error('apns key unusable', String(e)); return false; }
  if (!jwt) { console.error('apns skipped: APNS_KEY_ID / APNS_TEAM_ID / APNS_PRIVATE_KEY not set'); return false; }

  // No `badge`, on purpose. Updates has no count on the nav and no dot on the
  // tab — it tells you nothing until you choose to look — and a number on the
  // app icon is that badge by another route.
  const body = JSON.stringify({
    aps: {
      alert: { title: payload.title, body: payload.body },
      sound: 'default',
      'thread-id': payload.tag || 'tria',
    },
    url: payload.url || OPEN_URL,   // read by the tap handler in app.js
  });
  const headers: Record<string, string> = {
    'authorization': `bearer ${jwt}`,
    'apns-topic': APNS_BUNDLE_ID,
    'apns-push-type': 'alert',
    'apns-priority': '10',
    'content-type': 'application/json',
  };
  // GROUPING AND REPLACING ARE NOT THE SAME HEADER, and conflating them ate
  // notifications. `thread-id` above groups: everything about one post sits
  // together in the shade, which is what you want. `apns-collapse-id` REPLACES:
  // a new notification with a matching id silently overwrites the delivered one.
  // Both were fed the same `post:<id>` tag, so a second person commenting on a
  // post deleted the first person's notification before it had been read — and
  // with no badge and no dot on the Updates tab by design, there was no second
  // channel left to notice it had happened. Collapsing is now opt-in per payload
  // and keyed per EVENT, so the only things that replace each other are things
  // that really are the same event. Apple caps this at 64 bytes.
  if (payload.collapse) headers['apns-collapse-id'] = String(payload.collapse).slice(0, 64);

  // A 403 is about our key and not this token: Apple can scope a key to one
  // environment, so the other host still gets its turn, and a token that host
  // then calls bad has only been judged by one of two, so its row stays.
  let refused = false;
  for (const host of APNS_HOSTS) {
    const last = host === APNS_HOSTS[APNS_HOSTS.length - 1];
    try {
      const res = await fetch(`https://${host}/3/device/${token}`, { method: 'POST', headers, body });
      if (res.ok) return false;
      const text = await res.text();
      const reason = (() => { try { return JSON.parse(text).reason; } catch { return text; } })();
      // The device is gone for good — same meaning as a web endpoint's 404/410.
      if (res.status === 410 || reason === 'Unregistered') return true;
      // Wrong environment: this token belongs to the other host, so try it. If
      // that was already the last host, the token really is bad and the row goes.
      if (reason === 'BadDeviceToken') { if (!last) continue; return !refused; }
      console.error('apns send failed', host, res.status, reason);
      if (res.status === 403 && !last) { refused = true; continue; }
      return false;
    } catch (e) {
      console.error('apns request failed', String(e));
      return false;
    }
  }
  return false;
}

// Deliver one payload to every device a user has registered, over whichever
// transport that device's address names. Prunes addresses the push service
// reports as gone.
async function sendTo(userId: string, payload: Row) {
  const { data: subs, error } = await supabase.from('push_subscriptions')
    .select('endpoint,p256dh,auth').eq('user_id', userId);
  if (error) console.error('push subscriptions read failed', error.message);
  await deliver(subs || [], payload);
}

// The delivery half on its own, so the reminder sweep can pull a whole
// activity's subscriptions in ONE query and then fan out. Fourteen invitees
// through sendTo is fourteen round trips for a table it could have read once.
async function deliver(subs: Row[], payload: Row) {
  if (!subs.length) return;
  const full = { ...payload, url: payload.url || OPEN_URL };
  const body = JSON.stringify(full);
  const drop = (endpoint: string) =>
    supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);

  await Promise.all(subs.map(async (s) => {
    if (typeof s.endpoint === 'string' && s.endpoint.startsWith('apns:')) {
      if (await sendApns(s.endpoint.slice(5), full)) await drop(s.endpoint);
      return;
    }
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { urgency: 'high' });
    } catch (e: any) {
      // 404/410 = the browser dropped this subscription; prune it. Anything else
      // (VAPID/crypto/import trouble) is logged so the first live test is legible.
      if (e?.statusCode === 404 || e?.statusCode === 410) await drop(s.endpoint);
      else console.error('push send failed', e?.statusCode, e?.body || e?.message || String(e));
    }
  }));
}

async function handle(table: string, rec: Row) {
  if (table === 'comments') {
    const post = await postById(rec.post_id);
    if (!post) return;
    const author = await userById(rec.author);        // who commented
    if (!author) return;
    const notified = new Set<string>();

    // A reply (comment-replies.sql) is news first to whoever was answered,
    // the post's owner included, so they hear it as a reply and only once.
    if (rec.parent_id) {
      const { data: parent } = await supabase.from('comments')
        .select('author').eq('id', rec.parent_id).maybeSingle();
      if (parent && parent.author !== rec.author) {
        await sendTo(parent.author, {
          title: `${author.name} replied to you`,
          body: snip(rec.body) || `Replied on ${postLabel(post)}`,
          tag: `post:${post.id}`, collapse: `comment:${rec.id}`,
          url: commentAt(post.id, rec.id),
        });
        notified.add(parent.author);
      }
    }

    // The post's owner hears about the comment (unless they commented on their own).
    if (post.author !== rec.author && !notified.has(post.author)) {
      await sendTo(post.author, {
        title: `${author.name} commented`,
        body: snip(rec.body) || `Commented on ${postLabel(post)}`,
        tag: `post:${post.id}`, collapse: `comment:${rec.id}`,
        url: commentAt(post.id, rec.id),
      });
      notified.add(post.author);
    }
    // Anyone @mentioned in the comment who is a mutual friend of the commenter.
    // On a circle's post, a mention only reaches somebody in the circle: the
    // push quotes the comment, and the thread is the circle's.
    let circle: string | null | undefined;
    for (const uname of new Set([...(rec.body || '').matchAll(MENTION)].map(m => m[1]))) {
      const u = await userByName(uname);
      if (!u || u.id === rec.author || notified.has(u.id)) continue;
      if (!(await areFriends(u.id, rec.author))) continue;
      if (circle === undefined) circle = await circleOf(post.id);
      if (circle && !(await inCircle(circle, u.id))) continue;
      await sendTo(u.id, {
        title: `${author.name} mentioned you`, body: snip(rec.body),
        tag: `post:${post.id}`, collapse: `comment:${rec.id}:${u.id}`,
        url: commentAt(post.id, rec.id),
      });
      notified.add(u.id);
    }
    return;
  }

  // A message in a chat (add-chats.sql). Every other member hears it, except
  // anyone who muted the chat, denied the request, or is blocked with the
  // author. A pending request is announced as one, so the first message from
  // somebody new never arrives dressed as a friend's.
  if (table === 'messages') {
    const author = await userById(rec.author);
    if (!author) return;
    const { data: chat } = await supabase.from('chats')
      .select('id,kind,title,post_id').eq('id', rec.chat_id).single();
    if (!chat) return;
    const { data: members } = await supabase.from('chat_members')
      .select('user_id,status,muted').eq('chat_id', rec.chat_id);
    const blocked = await blockedWith(rec.author);
    let where = '';
    if (chat.kind === 'group') where = chat.title || 'your group';
    // A circle's chat carries the circle's name as its title (add-circles.sql).
    if (chat.kind === 'community') where = chat.title || 'your circle';
    if (chat.kind === 'activity') {
      const act = await postById(chat.post_id);
      where = (act && act.title) || 'an activity chat';
    }
    // A song's link is drawn as the song in the app (songInMessage), so the
    // push says the words around it, or that a song came.
    const song = SONG_IN_TEXT.test(rec.body || '');
    const words = String(rec.body || '').replace(SONG_IN_TEXT, '').trim();
    const body = snip(words) || (song ? 'Sent a song.' : rec.image ? 'Sent a photo.' : '');
    for (const m of members || []) {
      if (m.user_id === rec.author || m.muted || m.status === 'denied' || blocked.has(m.user_id)) continue;
      await sendTo(m.user_id, {
        title: m.status === 'request' ? `${author.name} wants to message you`
          : chat.kind === 'direct' ? author.name : `${author.name} in ${where}`,
        body,
        tag: `chat:${chat.id}`, collapse: `message:${rec.id}`,
        // Onto the message, if more have come since (seekNow).
        url: `./#/chat/${encodeURIComponent(chat.id)}?m=${encodeURIComponent(rec.id)}`,
      });
    }
    return;
  }

  if (table === 'posts') {
    const author = await userById(rec.author);
    if (!author) return;

    // A repost IS a post row, so this trigger already fires for one — no new
    // webhook was needed. It has to run BEFORE the !rec.note guard below: a bare
    // repost carries no note at all, and that guard is what makes the mention
    // scan cheap for every other post.
    //
    // The original's author gets the news, unless it's their own row, and only
    // when they can read it: a quote picks its audience now, and its words are
    // in the push (canRead). The INSERT policy already settled that the
    // reposter was allowed to make the row.
    if (rec.repost_of) {
      const orig = await postById(rec.repost_of as string);
      if (orig && orig.author !== rec.author && (await canRead(rec, orig.author))) {
        await sendTo(orig.author, {
          title: `${author.name} reposted`,
          // A quote says what they said; a bare repost names the post instead,
          // which is the only thing there is to say about it.
          body: rec.note ? snip(plain(rec.note as string)) : postLabel(orig),
          // Collapsed PER PERSON, like headcount and for the same reason: two
          // friends passing something along is two pieces of news.
          tag: `repost:${orig.id}`, collapse: `repost:${orig.id}:${rec.author}`,
          // A quote opens the quote, its words being the news; a bare repost
          // has nothing of its own, so it opens the original.
          url: postAt(rec.note ? rec.id : orig.id),
        });
      }
    }

    // Posts fire otherwise only to catch @mentions in the note (comments cover
    // the rest). A quote's sentence is scanned too, so quoting someone and
    // mentioning a third person sends both, which is correct.
    if (!rec.note) return;
    for (const uname of new Set([...(rec.note as string).matchAll(MENTION)].map(m => m[1]))) {
      const u = await userByName(uname);
      if (!u || u.id === rec.author) continue;
      if (!(await areFriends(u.id, rec.author))) continue;
      // A post in an invite-only circle is for its members, a hand-addressed
      // one for its list (canRead), and a quote for who can read its original.
      if (!(await canRead(rec, u.id))) continue;
      if (rec.repost_of) {
        const { data: orig } = await supabase.from('posts')
          .select('id,author,audience,community_id').eq('id', rec.repost_of).maybeSingle();
        if (!orig || !(await canRead(orig, u.id))) continue;
      }
      await sendTo(u.id, {
        title: `${author.name} mentioned you`, body: snip(plain(rec.note as string)),
        tag: `post:${rec.id}`, collapse: `post:${rec.id}:${u.id}`,
        url: postAt(rec.id),
      });
    }
    return;
  }

  if (table === 'headcount') {
    // A friend RSVP'd "going" to an activity you host.
    const post = await postById(rec.post_id);
    if (!post || post.author === rec.user_id) return;   // host can't RSVP self
    // A "can't go" is not news worth a buzz; it shows on the guest list.
    if (rec.status === 'cant') return;
    const who = await userById(rec.user_id);
    if (!who) return;
    const maybe = rec.status === 'maybe';
    await sendTo(post.author, {
      title: maybe ? `${who.name} might come` : `${who.name} is in`,
      body: `${maybe ? 'Maybe' : 'Going'} to ${postLabel(post)}`,
      // Collapsed PER PERSON, not per activity: two friends saying yes is two
      // pieces of news. The same person re-RSVPing is one.
      tag: `going:${post.id}`, collapse: `going:${post.id}:${rec.user_id}`,
      url: postAt(post.id, 'pane=going'),   // the recipient hosts it
    });
    return;
  }

  // Somebody joined a circle (circle-join-news.sql): its host hears it. The
  // host's own row, which create_community writes, is the circle being started.
  // A join across a block with the host is refused by join_community, so there
  // is nothing to check for that here.
  if (table === 'community_members') {
    const { data: circle } = await supabase.from('communities')
      .select('id,slug,name,owner').eq('id', rec.community_id).maybeSingle();
    if (!circle || !circle.owner || circle.owner === rec.user_id) return;
    const who = await userById(rec.user_id);
    if (!who) return;
    await sendTo(circle.owner, {
      title: `${who.name} joined c/${circle.slug}`,
      body: `${circle.name || 'Your circle'} has a new member.`,
      // Per person, like a yes to a plan: two people joining is two pieces of news.
      tag: `circle:${circle.id}`, collapse: `join:${circle.id}:${rec.user_id}`,
      url: `./#/c/${encodeURIComponent(circle.slug)}`,
    });
    return;
  }

  if (table === 'friends') {
    // A directed add. It's a NEW friend request only if the reverse edge is
    // missing; if it exists, this insert is an acceptance — no request push.
    const { data: back } = await supabase.from('friends').select('a').eq('a', rec.b).eq('b', rec.a).maybeSingle();
    if (back) return;
    // Someone the recipient has already turned down never reaches them again,
    // however many times they re-add. A decline that still buzzes the phone is
    // not a decline. (Service key, so RLS isn't in the way — and this table must
    // never be readable by the person declined; see friend-declines.sql.)
    const { data: no } = await supabase.from('friend_declines')
      .select('decliner').eq('decliner', rec.b).eq('declined', rec.a).maybeSingle();
    if (no) return;
    const who = await userById(rec.a);                  // the person adding
    if (!who) return;
    // Name it for what it actually is on the receiving end. A private account is
    // being ASKED and has something to do about it; a public one is being
    // followed, which is news and nothing more — so it doesn't get told to go and
    // do something. Same wording split as Updates.
    const { data: target } = await supabase.from('users').select('private').eq('id', rec.b).single();
    const pending = target?.private !== false;
    // Both lines end in "tap to do X", and until now neither tap did X — every
    // notification this function sent landed on Updates. A request belongs there
    // (that's where the pinned requests block is); a follow is about a person, so
    // it opens their profile, which is what it has been promising all along.
    await sendTo(rec.b, pending
      ? { title: `${who.name} wants to be friends`, body: 'Tap to add them back.', tag: `friend:${rec.a}`, collapse: `friend:${rec.a}`, url: OPEN_URL }
      : { title: `${who.name} started following you`, body: 'Tap to see their profile.', tag: `friend:${rec.a}`, collapse: `friend:${rec.a}`, url: userPage(who.username) });
    return;
  }
}

// ── Activity reminders ───────────────────────────────────────────────────────
// Three nudges per activity, sent to its AUDIENCE and not to its headcount: a
// week out, two days out, and the morning of. That is the whole reason this
// isn't keyed on who RSVP'd — somebody who hasn't answered is exactly who the
// week-out reminder is for, and "Are you in?" is the question it exists to ask.
//
// Driven by pg_cron (supabase/activity-reminders.sql), which POSTs
// { kind: 'activity-reminders' } to this same function on the hour. Every send
// is journalled in `activity_reminders` (post, user, stage), so the sweep is
// idempotent and the hourly cadence is a RETRY rather than a repeat: the first
// run inside the quiet window does the work and every later one no-ops. If the
// 9am pass dies on a cold start, 10am picks it up and nobody is told twice.

type Stage = 'week' | 'two' | 'day';

// The app's own clock. store.js resolves every timestamp to a calendar day in
// US Mountain time (`dayMT`), so "today" has to flip in Denver here too, or a
// reminder disagrees with the card that raised it.
const TZ = 'America/Denver';
const dayTZ = (t: number | Date) => new Date(t).toLocaleDateString('en-CA', { timeZone: TZ });
const clockTZ = (t: number | Date) => {
  // hourCycle h23 rather than hour12:false — the latter renders midnight as 24
  // on some ICU builds, which would put the sweep outside its own window.
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date(t));
  const at = (k: string) => Number(parts.find((x) => x.type === k)?.value ?? 0);
  return at('hour') * 60 + at('minute');
};

// A reminder must never be the thing that wakes somebody up. This is the only
// clock guard in the sweep; the journal is what makes running hourly inside it
// safe, so widening the window costs nothing but the hour a nudge arrives.
const QUIET_FROM = 9 * 60;    // 09:00 Denver
const QUIET_TO = 21 * 60;     // 21:00 Denver

const shiftDay = (dateStr: string, days: number) => {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
// Noon UTC and formatted in UTC, so the weekday can't slip a day either way.
const weekdayOf = (dateStr: string) =>
  new Date(dateStr + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });

// 'HH:MM' (24h, straight from <input type="time">) → "7:00 PM". Same rule as
// store.js's niceTime, so a notification and the card it points at agree.
function niceTime(hhmm: string): string {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

const cut = (t: string, n = 44) => {
  t = (t || '').trim();
  return t.length > n ? t.slice(0, n).trimEnd() + '…' : t;
};

// ONE template for all five bodies: `{Name}'s activity, {when}. {place or ask}.`
// Everything optional falls out of it without its own copy, which is what stops
// a missing time or a missing place needing a special sentence.
function whenPhrase(stage: Stage, dateStr: string, timeStr: string | null): string {
  const at = timeStr ? ` at ${niceTime(timeStr)}` : '';
  if (stage === 'day') {
    // "tonight" from 5pm on. An evening plan described as happening "today" is
    // technically right and reads as though it might already have been missed.
    const hour = timeStr ? Number(String(timeStr).split(':')[0]) : -1;
    return (hour >= 17 ? 'tonight' : 'today') + at;
  }
  return `${stage === 'week' ? 'a week away' : 'two days away'}, ${weekdayOf(dateStr)}${at}`;
}

// Names are free text, and the possessive is a flat always-add-'s so a name
// ending in s needs no special case: Chris → Chris's activity.
const owns = (name: string) => `${cut(name) || 'Someone'}’s`;

// The place is its own sentence purely so it can be dropped whole. An activity's
// location is written by its host in the first person ("My place"), which is
// also why the host's NAME has to lead the body: stripped of the card, "My
// place." has no antecedent.
function placeTail(place: string | null): string {
  const p = cut((place || '').trim(), 40);
  if (!p) return '';
  return /[.!?…]$/.test(p) ? ` ${p}` : ` ${p}.`;
}

function reminderBody(host: Row, act: Row, stage: Stage, going: boolean): string {
  const head = `${owns(host.name)} activity, ${whenPhrase(stage, act.event_date, act.event_time)}.`;
  // Someone who has answered gets logistics; someone who hasn't gets the
  // question, in the app's own word for it (the RSVP button reads "Count me in"
  // and the host's push reads "<name> is in"). On the day both get logistics —
  // by then the address is the useful half and a third ask is pestering.
  if (stage !== 'day' && !going) return `${head} Are you in?`;
  return `${head}${placeTail(act.location)}`;
}

// The host is not in their own audience, so they get exactly one line, on the
// day, saying the one thing only a host needs.
function hostBody(act: Row, count: number): string {
  const when = whenPhrase('day', act.event_date, act.event_time);
  const who = count === 0 ? 'No one’s in yet.'
    : count === 1 ? '1 person is in.'
    : `${count} people are in.`;
  return `${when.charAt(0).toUpperCase()}${when.slice(1)}. ${who}`;
}

// Apple caps apns-collapse-id at 64 bytes and sendApns SLICES to fit, so a key
// built from two full uuids would be truncated mid-user-id — and two people's
// reminders that collapse into each other are one reminder. Eight hex characters
// of each is plenty apart at this scale.
const collapseKey = (postId: string, stage: string, userId: string) =>
  `r:${postId.slice(0, 8)}:${stage}:${userId.slice(0, 8)}`;

// Who answered a circle's plan (going or maybe) and is still in the circle.
async function circleAnswers(postId: string): Promise<string[]> {
  const circle = await circleOf(postId);
  if (!circle) return [];
  const [heads, members] = await Promise.all([
    supabase.from('headcount').select('user_id,status').eq('post_id', postId),
    supabase.from('community_members').select('user_id').eq('community_id', circle),
  ]);
  const inside = new Set((members.data || []).map((r: Row) => r.user_id as string));
  return (heads.data || []).filter((r: Row) => (r.status || 'going') !== 'cant' && inside.has(r.user_id))
    .map((r: Row) => r.user_id as string);
}

// Mutual = both directed edges, the same rule as areFriends, in bulk.
async function mutualFriends(userId: string): Promise<string[]> {
  const [out, back] = await Promise.all([
    supabase.from('friends').select('b').eq('a', userId),
    supabase.from('friends').select('a').eq('b', userId),
  ]);
  const added = new Set((back.data || []).map((r: Row) => r.a as string));
  return (out.data || []).map((r: Row) => r.b as string).filter((id) => added.has(id));
}

// Everyone on either side of a block with this person. Mutual friendship already
// implies no block (blocking severs the friendship), but a 'list' allowlist row
// outlives one, so the audience is filtered through this either way.
async function blockedWith(userId: string): Promise<Set<string>> {
  const { data } = await supabase.from('blocks').select('blocker,blocked')
    .or(`blocker.eq.${userId},blocked.eq.${userId}`);
  const out = new Set<string>();
  for (const r of data || []) out.add(r.blocker === userId ? r.blocked : r.blocker);
  return out;
}

// One subscriptions read for the whole activity, then a fan-out.
async function sendEach(jobs: Array<{ userId: string; payload: Row }>) {
  if (!jobs.length) return;
  const ids = [...new Set(jobs.map((j) => j.userId))];
  const { data: subs } = await supabase.from('push_subscriptions')
    .select('user_id,endpoint,p256dh,auth').in('user_id', ids);
  const byUser = new Map<string, Row[]>();
  for (const s of subs || []) {
    const list = byUser.get(s.user_id) || [];
    list.push(s);
    byUser.set(s.user_id, list);
  }
  await Promise.all(jobs.map((j) => deliver(byUser.get(j.userId) || [], j.payload)));
}

async function remindOne(act: Row, stage: Stage, mins: number): Promise<number> {
  // Something that has already started is not a thing to be reminded about.
  if (stage === 'day' && act.event_time) {
    const [h, m] = String(act.event_time).split(':').map(Number);
    if (Number.isFinite(h) && Number.isFinite(m) && h * 60 + m <= mins) return 0;
  }
  const host = await userById(act.author);
  if (!host) return 0;

  // WHO IS INVITED is the post's audience, which is the app's own answer.
  // 'list' is the literal allowlist. 'circle' is the host's mutual friends.
  // 'public' is ALSO the host's mutual friends and deliberately not everyone who
  // can read it: canJoin is friends-only, so anybody else would be asked a
  // question the app will not let them answer, and a public activity's audience
  // is otherwise every account on Tria.
  //
  // THE ALLOWLIST IS A FLOOR, NOT A MODE (chat-roster.sql), so it is added to
  // every audience rather than standing in for one: a guest can bring a friend
  // into a plan's chat, and that row is both what lets them read it and what
  // says they are coming. Keep this in step with Store.audienceOf — if the two
  // ever disagree, the people a reminder wakes up and the people the app's guest
  // list names are different sets and one of them is lying to the host.
  //
  // A CIRCLE'S PLAN (add-circles.sql) is the one audience that is not the
  // host's friends: its readers are the circle, which can be a room of
  // strangers, so a reminder there goes only to the members who ANSWERED (going
  // or maybe), plus anybody brought into its chat. Nobody is woken up about a
  // plan in a circle they never said a word to.
  const listedHere = ((await supabase.from('post_audience').select('user_id').eq('post_id', act.id)).data || [])
    .map((r: Row) => r.user_id as string);
  const invited = act.audience === 'list'
    ? listedHere
    : act.audience === 'community'
      ? [...new Set([...(await circleAnswers(act.id as string)), ...listedHere])]
      : [...new Set([...(await mutualFriends(act.author as string)), ...listedHere])];

  const [blocked, heads, already] = await Promise.all([
    blockedWith(act.author as string),
    supabase.from('headcount').select('user_id,status').eq('post_id', act.id),
    supabase.from('activity_reminders').select('user_id').eq('post_id', act.id).eq('stage', stage),
  ]);
  // A maybe gets the logistics a yes does; a "can't go" gets no reminders at all.
  // `status` is absent on a database from before add-activity-chats.sql: going.
  const going = new Set((heads.data || []).filter((r: Row) => (r.status || 'going') !== 'cant')
    .map((r: Row) => r.user_id as string));
  const cant = new Set((heads.data || []).filter((r: Row) => r.status === 'cant')
    .map((r: Row) => r.user_id as string));
  const yesCount = (heads.data || []).filter((r: Row) => (r.status || 'going') === 'going').length;
  const done = new Set((already.data || []).map((r: Row) => r.user_id as string));

  // Activities always carry a headline (submitComposer refuses one without), so
  // the fallback is a guard and not a case anybody should meet.
  const title = cut(act.title as string) || 'An activity';
  const jobs: Array<{ userId: string; payload: Row }> = [];

  for (const uid of new Set(invited)) {
    if (uid === act.author || blocked.has(uid) || done.has(uid) || cant.has(uid)) continue;
    jobs.push({
      userId: uid,
      payload: {
        title,
        body: reminderBody(host, act, stage, going.has(uid)),
        tag: `activity:${act.id}`,
        collapse: collapseKey(act.id as string, stage, uid),
        url: postAt(act.id as string),
      },
    });
  }

  if (stage === 'day' && !done.has(act.author as string)) {
    jobs.push({
      userId: act.author as string,
      payload: {
        title,
        body: hostBody(act, yesCount),
        tag: `activity:${act.id}`,
        collapse: collapseKey(act.id as string, stage, act.author as string),
        url: postAt(act.id as string, 'pane=going'),   // the recipient hosts it
      },
    });
  }
  if (!jobs.length) return 0;

  // JOURNAL FIRST, then send. A crash between the two costs a missed reminder;
  // the other order costs a duplicate on the next hourly pass, and for a
  // notification a repeat is the worse of the two failures.
  const { error } = await supabase.from('activity_reminders').upsert(
    jobs.map((j) => ({ post_id: act.id, user_id: j.userId, stage })),
    { onConflict: 'post_id,user_id,stage', ignoreDuplicates: true },
  );
  if (error) { console.error('reminder journal failed', error.message); return 0; }

  await sendEach(jobs);
  return jobs.length;
}

async function sweepReminders() {
  const now = Date.now();
  const mins = clockTZ(now);
  if (mins < QUIET_FROM || mins >= QUIET_TO) return { skipped: 'quiet hours' };

  const today = dayTZ(now);
  // Three exact days, not three ranges. An activity posted four days out never
  // gets a week-out reminder, which is correct — the moment it names has passed.
  const stageFor = new Map<string, Stage>([
    [shiftDay(today, 7), 'week'],
    [shiftDay(today, 2), 'two'],
    [today, 'day'],
  ]);

  const { data: acts, error } = await supabase.from('posts')
    .select('id,author,title,location,audience,event_date,event_time')
    .eq('type', 'activity')
    .in('event_date', [...stageFor.keys()])
    .limit(200);
  if (error) { console.error('reminder sweep read failed', error.message); return { sent: 0 }; }
  if (!acts?.length) return { sent: 0 };

  let sent = 0;
  for (const act of acts) sent += await remindOne(act, stageFor.get(act.event_date)!, mins);
  return { sent };
}

// ── The calendar feed (1.7) ──────────────────────────────────────────────────
// GET ?calendar=<token> answers text/calendar: every activity the token's owner
// hosts, or has answered going or maybe to, from a month back onwards. A phone
// subscribes once (webcal://…) and re-fetches on its own, which is what keeps it
// in step as they RSVP. It rides this function because this function already
// takes unauthenticated calls; a calendar app cannot send a key.
const icsEsc = (s: string) => String(s || '')
  .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsDay = (d: string) => d.replace(/-/g, '');
function icsNextDay(d: string) {
  const t = new Date(d + 'T12:00:00Z');
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10).replace(/-/g, '');
}
// Floating local times, like the app's own Add to calendar: 7 PM is 7 PM
// wherever the phone is, because that is how the host wrote it.
function icsWhen(date: string, time: string | null) {
  if (!time) return `DTSTART;VALUE=DATE:${icsDay(date)}\r\nDTEND;VALUE=DATE:${icsNextDay(date)}`;
  const [h, m] = time.split(':').map(Number);
  const start = new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), h, m));
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const f = (d: Date) => d.toISOString().slice(0, 19).replace(/[-:]/g, '');
  return `DTSTART:${f(start)}\r\nDTEND:${f(end)}`;
}

async function calendarFeed(token: string): Promise<Response> {
  const notFound = () => new Response('Not found', { status: 404 });
  if (!/^[0-9a-f-]{36}$/i.test(token)) return notFound();
  const { data: owner } = await supabase.from('calendar_tokens').select('user_id').eq('token', token).maybeSingle();
  if (!owner) return notFound();
  const uid = owner.user_id as string;
  const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const cols = 'id,author,title,location,event_date,event_time,audience';

  const { data: answers } = await supabase.from('headcount').select('post_id,status').eq('user_id', uid);
  const maybe = new Set((answers || []).filter((r: Row) => r.status === 'maybe').map((r: Row) => r.post_id));
  const joinedIds = (answers || []).filter((r: Row) => (r.status || 'going') !== 'cant').map((r: Row) => r.post_id);
  const [hosted, joined, blocked] = await Promise.all([
    supabase.from('posts').select(cols).eq('type', 'activity').eq('author', uid).gte('event_date', since),
    joinedIds.length
      ? supabase.from('posts').select(cols).eq('type', 'activity').in('id', joinedIds).gte('event_date', since)
      : Promise.resolve({ data: [] as Row[] }),
    blockedWith(uid),
  ]);
  // STILL YOURS TO SEE. This runs with the service key, so RLS is not asking
  // the question: an answer row outlives being taken off a hand-picked list or
  // unfriending the host, and the feed must not keep handing that plan out. The
  // same rules can_view_post applies: public, on the list, or a friend — with
  // ON THE LIST checked for every audience rather than only 'list', because the
  // allowlist is a floor and not a mode (chat-roster.sql). A guest brought into
  // a circle plan's chat has a row and no friendship with the host, and this is
  // the half of the calendar feed that would otherwise drop them.
  const listed = new Set(joinedIds.length
    ? ((await supabase.from('post_audience').select('post_id').eq('user_id', uid).in('post_id', joinedIds)).data || [])
        .map((r: Row) => r.post_id as string)
    : []);
  const friendOf = new Map<string, boolean>();
  const canSee = async (a: Row) => {
    if (a.author === uid || a.audience === 'public') return true;
    if (listed.has(a.id)) return true;
    if (a.audience === 'list') return false;
    // A circle's plan is for the circle's members (add-circles.sql).
    if (a.audience === 'community') {
      const circle = await circleOf(a.id as string);
      return !!circle && await inCircle(circle, uid);
    }
    if (!friendOf.has(a.author)) friendOf.set(a.author, await areFriends(uid, a.author));
    return friendOf.get(a.author)!;
  };
  const acts = new Map<string, Row>();
  for (const a of [...(hosted.data || []), ...(joined.data || [])]) {
    if (a.event_date && !blocked.has(a.author) && await canSee(a)) acts.set(a.id, a);
  }
  const hosts = new Map<string, Row | null>();
  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tria//Calendar//EN', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Tria', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  for (const a of acts.values()) {
    if (!hosts.has(a.author)) hosts.set(a.author, await userById(a.author));
    const host = hosts.get(a.author);
    const mine = a.author === uid;
    lines.push('BEGIN:VEVENT', `UID:${a.id}@tria`, `DTSTAMP:${stamp}`,
      icsWhen(a.event_date, a.event_time || null),
      `SUMMARY:${icsEsc((maybe.has(a.id) ? 'Maybe: ' : '') + (a.title || 'Tria activity'))}`,
      ...(a.location ? [`LOCATION:${icsEsc(a.location)}`] : []),
      `DESCRIPTION:${icsEsc(mine ? 'You’re hosting.' : `Hosted by ${host ? host.name : 'a friend'}.`)}`,
      `URL:https://triaonline.com/#/p/${a.id}`,
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.join('\r\n') + '\r\n', {
    headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-cache' },
  });
}

// ── Health ───────────────────────────────────────────────────────────────────
// GET ?health. Everything else about delivery is invisible from outside, so this
// says which revision is live, whether each secret is set, and what Apple makes
// of our key. It sends each host a token of all zeroes: `BadDeviceToken` means
// Apple accepted the key and refused only the token, which is the good answer,
// and anything else names what's wrong. Booleans and Apple's words, never a secret.
let healthKept = { at: 0, text: '' };
async function health(): Promise<Response> {
  const json = (text: string) => new Response(text, { headers: { 'content-type': 'application/json' } });
  if (Date.now() - healthKept.at < 5 * 60 * 1000) return json(healthKept.text);
  const apns: Row = {};
  let jwt: string | null = null;
  try { jwt = await apnsAuth(); } catch { apns.key = 'unreadable'; }
  if (jwt) {
    for (const host of APNS_HOSTS) {
      try {
        const res = await fetch(`https://${host}/3/device/${'0'.repeat(64)}`, {
          method: 'POST',
          headers: { 'authorization': `bearer ${jwt}`, 'apns-topic': APNS_BUNDLE_ID,
            'apns-push-type': 'alert', 'content-type': 'application/json' },
          body: JSON.stringify({ aps: { alert: 'health' } }),
        });
        apns[host] = (await res.json().catch(() => ({}))).reason || res.status;
      } catch (e) { apns[host] = String(e); }
    }
  } else if (!apns.key) apns.key = 'not set';
  const text = JSON.stringify({
    rev: REV,
    vapid: !!(Deno.env.get('VAPID_PUBLIC_KEY') && Deno.env.get('VAPID_PRIVATE_KEY')),
    apns,
  });
  healthKept = { at: Date.now(), text };
  return json(text);
}

Deno.serve(async (req) => {
  try {
    if (req.method === 'GET') {
      const params = new URL(req.url).searchParams;
      if (params.has('health')) return await health();
      const token = params.get('calendar');
      return token ? await calendarFeed(token) : new Response('ok');
    }
    const payload = await req.json();
    // The cron sweep and the database webhooks share one function and one URL;
    // only the payload says which is calling. A webhook always carries `table`.
    if (payload.kind === 'activity-reminders') {
      const out = await sweepReminders();
      return new Response(JSON.stringify({ ok: true, ...out }), { headers: { 'content-type': 'application/json' } });
    }
    const table = payload.table as string;
    const rec = (payload.record || {}) as Row;
    if (payload.type === 'INSERT' && rec) await handle(table, rec);
    return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
  } catch (e) {
    console.error('push error', e);
    return new Response(JSON.stringify({ ok: false }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
});
