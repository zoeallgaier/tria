-- Tria — Supabase schema (Path B, the real shared backend)
-- Run this once in the Supabase dashboard → SQL Editor.
--
-- ⚠️  This DROPS and recreates every table. Only run it while they are empty
--     step-1 scaffolding (no real data yet). Children are dropped first so the
--     foreign keys unwind cleanly.
--
-- CANONICAL: this file folds in every migration in this directory, so a fresh
-- install needs only this plus storage.sql (buckets) and the push family
-- (push-subscriptions.sql, push-webhooks.sql, activity-reminders.sql — all
-- optional, and all skipped here because push is dashboard state, not schema). The dated migrations stay on disk as the record of what was
-- run against the live DB — don't run them after this one.
--
-- Folded in: rename-post-to-note · add-activities · add-activity-when ·
-- add-likes · add-polls · add-frame-video · swap-photo-blur-for-tint ·
-- friend-requests · activity-audience · profile-privacy · blocks ·
-- post-audience-public · restore-block-gate · reposts · add-pronouns ·
-- add-listening-to · add-pins · add-comment-likes · add-reactions.

drop table if exists public.blocks   cascade;
drop table if exists public.friend_declines cascade;
drop table if exists public.post_audience cascade;
drop table if exists public.poll_votes cascade;
drop table if exists public.headcount cascade;
drop table if exists public.comment_likes cascade;
drop table if exists public.likes    cascade;
drop table if exists public.comments cascade;
drop table if exists public.friends  cascade;
drop table if exists public.posts    cascade;
drop table if exists public.users    cascade;

-- ── Profiles ────────────────────────────────────────────────────────────────
-- One row per auth user; `id` is shared with auth.users so a profile is just
-- the public face of a login. Email + password live in auth.users (managed by
-- Supabase); this table holds everything the UI shows.
create table public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text unique not null,
  name       text not null,
  bio        text not null default '',
  avatar     text,                          -- Storage URL later; null = initial tile
  private    boolean not null default true, -- posts fenced to friends (see profile-privacy.sql)
  accent     text,                          -- profile colour: palette slug, 'default', 'none', or null = sample the photo (see profile-accent.sql)
  pronouns   text,                          -- freeform, e.g. 'she/her'; null = nothing shown (see add-pronouns.sql)
  listening_to jsonb,                       -- self-reported song {title, artist?, art?, apple?, spotify?, youtube?, kind?, at}; a link per service, chosen at the reading end; kind 'album'|'playlist' for a pasted one; expires after 7d on READ (see add-listening-to.sql)
  pinned     jsonb,                         -- up to 4 cards held above your wall, in order: {k:'post',id} | {k:'home'} (a window on city_homes, not a copy) | {k:'song'} (history, draws nothing) (see add-pins.sql)
  created_at timestamptz not null default now(),
  -- Four slots, and only an array. See add-pins.sql and pins-four.sql for why the order lives in
  -- the array rather than in a position column on a table of its own.
  constraint users_pinned_shape check (
    pinned is null or (jsonb_typeof(pinned) = 'array' and jsonb_array_length(pinned) <= 4)
  )
);

-- ── Posts ───────────────────────────────────────────────────────────────────
create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  author     uuid not null references public.users(id) on delete cascade,
  type       text not null check (type in ('note','find','photo','activity','poll','song','take','repost')),
  -- A repost IS a post row, pointing at the one it passes along. Cascading, so a
  -- deleted original takes its reposts with it (quotes included — a quote is a
  -- sentence ABOUT one post, not a post that stands alone). 'repost' is a sixth
  -- FILING and deliberately not a sixth member of the app's pastel quintet.
  repost_of  uuid references public.posts(id) on delete cascade,
  title      text,
  url        text,
  note       text,
  image      text,                          -- Storage URL later (photo/video posts; video clip URL for Frames)
  images     text[],                        -- a carousel's whole ordered set, cover first (images[1] = image); see add-carousels.sql
  tint       text,                          -- photo/poster's average colour (#rrggbb) for the colour-up settle
  tints      text[],                        -- one average colour per carousel photo, beside `images`
  poster     text,                          -- first-frame still for a video Frame (image posts leave this null)
  location   text,                          -- where it's happening (activities)
  poll       jsonb,                          -- { q, options[] } for poll posts; expires 24h after created_at
  event_date date,                          -- the day an activity happens (sorts + retires past plans)
  event_time text,                          -- optional 'HH:MM' straight from <input type="time">
  song       jsonb,                         -- { title, artist?, art?, apple?, spotify?, youtube?, kind? } for music posts; see add-song-posts.sql
  take       jsonb,                         -- { kind, title, year?, by?, art?, link?, src?, id?, rating? (half stars, 1-10) } for takes; see add-takes.sql
  moment     boolean not null default false, -- lasts a day, on the rail and in no feed; see add-moments.sql
  -- Who can see this post, authoritatively — the account's `private` flag does
  -- NOT gate reads (it only picks the composer's default). 'circle' means
  -- mutual-friends-only for every account, public ones included.
  audience   text not null default 'circle' check (audience in ('public', 'circle', 'list')),
  tags       text[] not null default '{}',
  created_at timestamptz not null default now(),
  -- A repost row is coherent or it isn't one: it points at something and carries
  -- only the words of the quote (a title and a note, like any other post). What
  -- it may never carry is a payload of its own — media, a poll, a place, a time —
  -- because those are things you MAKE, and this row is about something somebody
  -- else made. Both directions, so an ordinary post can't grow a pointer either.
  constraint posts_repost_shape check (
    (type = 'repost'
       and repost_of is not null
       and url is null and image is null and images is null and poster is null
       and poll is null and location is null
       and event_date is null and event_time is null)
    or
    (type <> 'repost' and repost_of is null)
  ),
  -- A Moment is a note, photo, link, poll or song for friends or picked people
  -- (add-moments.sql, moment-songs.sql).
  constraint posts_moment_shape check (
    not moment
    or (type in ('note','find','photo','poll','song') and audience in ('circle','list'))
  ),
  -- A song post carries a song (add-song-posts.sql); any other post may carry
  -- one too, in the same shape (post-mix.sql).
  constraint posts_song_shape check (
    (song is null or (jsonb_typeof(song) = 'object' and song ? 'title'))
    and (type <> 'song' or song is not null)
  ),
  -- A take carries the thing it is about (add-takes.sql; a place since
  -- place-takes.sql, which needs its point); any other post may carry one too,
  -- in the same shape (post-mix.sql).
  constraint posts_take_shape check (
    (type <> 'take' or take is not null)
    and (take is null
    or (jsonb_typeof(take) = 'object'
       and take ? 'title'
       and take->>'kind' in ('film','show','book','podcast','place')
       and (take->>'kind' <> 'place'
            or (jsonb_typeof(take->'lat') = 'number' and jsonb_typeof(take->'lng') = 'number'
                and (take->>'lat')::numeric between -90 and 90
                and (take->>'lng')::numeric between -180 and 180))
       and (not take ? 'rating'
            or (jsonb_typeof(take->'rating') = 'number'
                and (take->>'rating')::numeric in (1,2,3,4,5,6,7,8,9,10)))))
  ),
  -- A carousel is a post whose cover is also its `image` (add-carousels.sql,
  -- ten at most since carousels-ten.sql, on any type since post-mix.sql).
  constraint posts_images_shape check (
    images is null
    or (image is not null
        and cardinality(images) between 2 and 10
        and images[1] = image)
  )
);

create index if not exists posts_repost_of_idx on public.posts (repost_of);

-- One BARE repost per person per post, so the glyph is an honest toggle. Quotes
-- are exempt by the predicate: bare means no words of your own at all, so the
-- same post can be quoted twice with something different said each time. Both
-- columns are in the predicate because a quote may carry a title and no note.
create unique index if not exists posts_one_bare_repost
  on public.posts (author, repost_of)
  where type = 'repost' and coalesce(note, '') = '' and coalesce(title, '') = '';

-- ── Post audience allowlist ─────────────────────────────────────────────────
-- Who may see a 'list' post. The author is always implicitly allowed (handled in
-- can_view_post below), so they never need a row here.
create table public.post_audience (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  primary key (post_id, user_id)
);

-- ── Comments ────────────────────────────────────────────────────────────────
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  author     uuid not null references public.users(id) on delete cascade,
  body       text not null,
  image      text,                          -- a photo or GIF's Storage URL (see add-comment-images.sql)
  parent_id  uuid references public.comments(id) on delete set null,  -- the comment this answers (comment-replies.sql)
  created_at timestamptz not null default now(),
  -- Words, a picture, or both. Never neither.
  constraint comments_not_empty check (btrim(body) <> '' or image is not null)
);

-- ── Likes ───────────────────────────────────────────────────────────────────
-- A quiet, private signal to the author. One row per (post, liker). The catch
-- lives entirely in the SELECT policy below: only the post's author can read the
-- full set (and so see the count / who liked). Everyone else can read only their
-- OWN like row — enough to render their heart's filled state, never a total.
-- `reaction` is WHICH nod it was: a tap is a heart, a hold picks one of four
-- more (see add-reactions.sql). Still one row per person, still private.
create table public.likes (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  reaction   text not null default 'heart'
             constraint likes_reaction_check check (reaction in ('heart', 'up', 'down', 'ha', 'wow')),
  primary key (post_id, user_id)
);

-- ── Comment likes ───────────────────────────────────────────────────────────
-- The same quiet signal, one level down: a nod to whoever WROTE the comment, who
-- alone reads the full set. Everyone else reads only their own row. See
-- add-comment-likes.sql.
create table public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- ── Headcount ───────────────────────────────────────────────────────────────
-- One row per (activity, person going). Unlike likes, a headcount is the POINT
-- of an activity — everyone who can see the post sees who's in — so reads are
-- open to any signed-in user; you can only add or remove yourself.
create table public.headcount (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ── Poll votes ───────────────────────────────────────────────────────────────
-- One row per (poll, voter); `choice` indexes into posts.poll->'options'. Like
-- headcount, votes are PUBLIC (who voted for what is the point). Single-select:
-- the primary key caps it at one vote per person; changing your mind is an UPDATE.
-- The 24h expiry is enforced in the write policies (see below), not just the UI.
create table public.poll_votes (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  choice     smallint not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ── Friends ─────────────────────────────────────────────────────────────────
-- Directed "add" edges: a row (a, b) means a has ADDED b. A single edge is a
-- pending friend request; the friendship is mutual (and only then do the two
-- appear in each other's feeds) once BOTH directions exist. Accepting a request
-- is simply adding back the person who added you.
-- `created_at` is what lets the app file an add as an EVENT rather than a
-- standing fact: on a public account someone adding you is news, so it lands in
-- the Updates ledger with the likes and comments and ages down it. Without a
-- time the only thing a client could draw was a permanent pinned row.
create table public.friends (
  a uuid not null references public.users(id) on delete cascade,   -- who added
  b uuid not null references public.users(id) on delete cascade,   -- who they added
  created_at timestamptz not null default now(),
  primary key (a, b)
);

-- ── Declined requests ───────────────────────────────────────────────────────
-- One row per (decliner, declined): "I turned this person down." Ignoring a
-- request deletes the edge, but a deleted edge is not an answer — nothing stops
-- the same person asking again tomorrow. This row is what makes "no" durable: a
-- declined person's request is suppressed from Updates and from push, silently.
-- Quiet by design, like a block — the person turned down learns nothing. Cleared
-- if you later add them yourself. (See supabase/friend-declines.sql.)
create table public.friend_declines (
  decliner   uuid not null references public.users(id) on delete cascade,
  declined   uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (decliner, declined),
  check (decliner <> declined)
);

-- ── Blocks ──────────────────────────────────────────────────────────────────
-- One row per (blocker, blocked). One-directional in intent (I block you) but
-- enforced BOTH ways for content: once either party has blocked the other,
-- neither sees the other's posts at the data layer. This is the App Store 1.2
-- "block abusive users" requirement, made real at the DB and not only in the
-- client — which matters because a client only ever learns about blocks IT made
-- (see the "blocks read own" policy), so the other direction has nowhere else
-- to live. Blocking also severs any friendship (the app does that on block).
create table public.blocks (
  blocker    uuid not null references public.users(id) on delete cascade,
  blocked    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

-- ── Auto-create a profile on signup ──────────────────────────────────────────
-- When Supabase Auth inserts a new auth.users row, mirror it into public.users,
-- reading the username + name we pass as signup metadata (options.data). Runs as
-- SECURITY DEFINER so it can write the profile regardless of RLS.
--
-- It makes NO row when there is no username in the metadata, which is every
-- Apple or Google sign-in and nothing else: those hand back an email, sometimes
-- a name, and never a handle, so there is nothing to put in a column that is
-- `unique not null`. The app finishes the job — an auth session with no profile
-- is its third state, and claim_profile below is how it leaves it. See
-- supabase/oauth-signin.sql for why no provisional handle is minted here.
--
-- The branch must not be a raise. This is an `after insert` trigger on
-- auth.users, so an exception rolls the auth row back with it and GoTrue answers
-- "Database error saving new user" — a message naming neither the column nor
-- the trigger, which is what a null username against `not null` used to give.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if nullif(trim(coalesce(new.raw_user_meta_data->>'username', '')), '') is null then
    return new;
  end if;

  insert into public.users (id, username, name)
  values (
    new.id,
    lower(new.raw_user_meta_data->>'username'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), 'Someone')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Visibility helpers ──────────────────────────────────────────────────────
-- These must exist BEFORE the posts read policy below, which calls into them.
--
-- All SECURITY DEFINER, and that's the load-bearing part: they read friends /
-- post_audience / blocks as the table owner, so the posts policy never re-enters
-- another table's RLS — which is what would otherwise deadlock posts ⇄
-- post_audience. `auth.uid()` still returns the real caller either way (it reads
-- the request JWT, which SECURITY DEFINER does not change).

-- Is there a block in EITHER direction between two people? Definer so it can see
-- the row where the OTHER person blocked ME, which the "blocks read own" policy
-- hides from my own view.
create or replace function public.is_blocked_pair(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks
     where (blocker = p_a and blocked = p_b)
        or (blocker = p_b and blocked = p_a)
  );
$$;
grant execute on function public.is_blocked_pair(uuid, uuid) to anon, authenticated;

-- The one authoritative answer to "may this caller read this post?".
-- Block gate first (a block beats every audience level, 'public' included), then
-- the post's own audience tag decides:
--   public → everyone · author → self · list → allowlist · circle → mutual friend
-- The author's `users.private` flag is deliberately NOT consulted: audience is
-- per-post authoritative, and `private` only drives the composer default and the
-- profile nudge in the UI.
-- For anon (auth.uid() is null) only 'public' passes, which is what lets the
-- signed-out feed render at all.
create or replace function public.can_view_post(p_audience text, p_author uuid, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not public.is_blocked_pair(auth.uid(), p_author)
     and case
       when p_audience = 'public'   then true
       when p_author   = auth.uid() then true
       when p_audience = 'list' then exists (
         select 1 from public.post_audience
         where post_id = p_id and user_id = auth.uid()
       )
       when p_audience = 'circle' then exists (
         select 1
           from public.friends f1
           join public.friends f2 on f2.a = f1.b and f2.b = f1.a
          where f1.a = auth.uid() and f1.b = p_author
       )
       else false
     end;
$$;
grant execute on function public.can_view_post(text, uuid, uuid) to anon, authenticated;

-- The second half of a repost's gate: can you see the post it points at? A
-- repost is readable only if BOTH answers are yes, which is what makes "inherit,
-- never widen" true in the database rather than in the client's good intentions.
-- Deliberately a SEPARATE function rather than a clause folded into
-- can_view_post: that function is this schema's worst regression site (see
-- restore-block-gate.sql, which exists because a rewrite dropped one of its
-- clauses), so the read policy is what gets replaced instead of its body.
-- Blocking falls out for free — this calls can_view_post, which still checks
-- is_blocked_pair against the ORIGINAL's author.
-- security definer for the same reason: it reads posts as the table owner, so
-- the policy never re-enters posts' own RLS and recurses.
create or replace function public.can_view_original(p_repost_of uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_repost_of is null or exists (
    select 1
      from public.posts o
     where o.id = p_repost_of
       and public.can_view_post(o.audience, o.author, o.id)
  );
$$;
grant execute on function public.can_view_original(uuid) to anon, authenticated;

-- Kept for anything still calling it directly. can_view_post above is what the
-- read policy actually uses; this is the older, looser audience-only check.
create or replace function public.can_see_post(p_audience text, p_author uuid, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_audience in ('public', 'circle')
      or p_author = auth.uid()
      or exists (
        select 1 from public.post_audience
        where post_id = p_id and user_id = auth.uid()
      );
$$;
grant execute on function public.can_see_post(text, uuid, uuid) to anon, authenticated;

-- ── Row Level Security ────────────────────────────────────────────────────────
-- Small friends app: any signed-in user can READ the whole world; WRITES are
-- restricted to your own rows. (Profile INSERT happens via the trigger above,
-- or via claim_profile() after a provider sign-in — both SECURITY DEFINER, both
-- bypassing RLS, so no insert policy is needed on users.)
alter table public.users    enable row level security;
alter table public.posts    enable row level security;
alter table public.post_audience enable row level security;
alter table public.comments enable row level security;
alter table public.likes    enable row level security;
alter table public.comment_likes enable row level security;
alter table public.headcount enable row level security;
alter table public.poll_votes enable row level security;
alter table public.friends  enable row level security;
alter table public.friend_declines enable row level security;
alter table public.blocks   enable row level security;

create policy "users read all"    on public.users    for select to authenticated using (true);
create policy "users update self" on public.users    for update to authenticated using (id = auth.uid());

-- Posts are read through can_view_post (defined below, after the helpers it
-- needs). NO `to` clause on purpose — it must serve `anon`, which is how the app
-- reads the feed, or the feed goes dark.
-- On the live database fast-reads.sql replaces this policy with a set-based one
-- (same rule, once a query rather than once a row). It needs the circles
-- tables, which this file doesn't make, so run it after add-circles.sql and on.
create policy "posts read visible" on public.posts
  for select using (
    public.can_view_post(audience, author, id)
    and public.can_view_original(repost_of)
  );
-- A repost may only be inserted if you can see what you're pointing at, it wears
-- the ORIGINAL's audience exactly (so it can never be tagged wider than its
-- subject), the original isn't hand-addressed (that allowlist belongs to its
-- author) and the original isn't itself a repost (a chain collapses to its first
-- original). In a FUNCTION rather than inline for the reason can_view_post is:
-- an inline `exists (select … from public.posts)` here would run under the
-- CALLER's RLS and re-enter the posts SELECT policy, which itself now reads
-- posts through can_view_original. security definer reads as the table owner and
-- cuts that off. Passing the values as parameters also removes the scope trap —
-- `o` has a repost_of and an audience of its own, so a bare column name inside
-- the subquery would bind to the ORIGINAL.
-- A Moment is gone a day after it was said, for everyone but its author
-- (add-moments.sql). Restrictive, so it is ANDed onto the policy above.
create policy "posts moments fade" on public.posts
  as restrictive for select using (
    not moment or author = auth.uid() or created_at > now() - interval '24 hours'
  );
create policy "posts insert own" on public.posts
  for insert to authenticated with check (
    author = auth.uid()
    and public.can_view_original(repost_of)
    and public.repost_insert_ok(repost_of, audience)
  );
create policy "posts update own"  on public.posts    for update to authenticated using (author = auth.uid());
create policy "posts delete own"  on public.posts    for delete to authenticated using (author = auth.uid());

create policy "comments read all"   on public.comments for select to authenticated using (true);
create policy "comments insert own" on public.comments for insert to authenticated with check (author = auth.uid());
create policy "comments delete own" on public.comments for delete to authenticated using (author = auth.uid());

-- Likes: read your OWN like on any post, plus EVERY like on a post you authored.
-- This is the whole dignity mechanic — a friend's client is never sent the rows
-- it would need to count, so "only the owner sees the count" is enforced in the
-- database, not the UI. You can add/remove only your own like.
create policy "likes read own-or-owner" on public.likes for select to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.posts p where p.id = post_id and p.author = auth.uid())
  );
create policy "likes insert own" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes delete own" on public.likes for delete to authenticated using (user_id = auth.uid());
-- Changing your reaction rewrites your own row in place, so it keeps its
-- created_at and the author's Updates don't see a second arrival.
create policy "likes update own" on public.likes for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Comment likes: the same own-or-author read, where the author is the COMMENT'S.
-- The insert also refuses a like on your own comment (see add-comment-likes.sql).
create policy "comment likes read own-or-author" on public.comment_likes for select to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.comments c where c.id = comment_id and c.author = auth.uid())
  );
create policy "comment likes insert own" on public.comment_likes for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.comments c where c.id = comment_id and c.author <> auth.uid())
);
create policy "comment likes delete own" on public.comment_likes for delete to authenticated using (user_id = auth.uid());

create policy "headcount read all"   on public.headcount for select to authenticated using (true);
create policy "headcount insert own" on public.headcount for insert to authenticated with check (user_id = auth.uid());
create policy "headcount delete own" on public.headcount for delete to authenticated using (user_id = auth.uid());

-- Poll votes: public reads (who voted for what), write only your own row, and
-- only while the poll is open (now < created_at + 24h — enforced here, so a
-- closed poll is closed at the database, not merely greyed out in the UI). You
-- may retract your vote (delete) any time.
create policy "poll_votes read all" on public.poll_votes for select to authenticated using (true);
create policy "poll_votes insert own" on public.poll_votes for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.posts p
              where p.id = post_id and p.poll is not null and now() < p.created_at + interval '24 hours')
);
create policy "poll_votes update own" on public.poll_votes for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.posts p
                where p.id = post_id and p.poll is not null and now() < p.created_at + interval '24 hours')
  );
create policy "poll_votes delete own" on public.poll_votes for delete to authenticated using (user_id = auth.uid());

-- Read every edge (so a client can tell mutual friends from pending requests).
-- You may only create YOUR OWN outgoing edge (a = you); either party can delete
-- an edge — so you can cancel a request you sent, decline one sent to you, or
-- unfriend (which clears both directions).
create policy "friends read all"    on public.friends for select to authenticated using (true);
create policy "friends insert own"  on public.friends for insert to authenticated with check (a = auth.uid());
create policy "friends delete mine" on public.friends for delete to authenticated using (auth.uid() in (a, b));

-- Declines: you see, create and clear only your own. Nobody may read that they
-- were declined — that's the one thing this table must never allow, since the
-- whole point is that the answer stays private. (The push Edge Function reads it
-- with the service key, which bypasses RLS.)
create policy "declines read own"   on public.friend_declines for select to authenticated using ( decliner = auth.uid() );
create policy "declines insert own" on public.friend_declines for insert to authenticated with check ( decliner = auth.uid() );
create policy "declines delete own" on public.friend_declines for delete to authenticated using ( decliner = auth.uid() );

-- The 'list' allowlist: read a row if it's about you, or you authored the post
-- (so the editor can load an existing audience). Only the author may add/remove.
create policy "post_audience read own-or-author" on public.post_audience
  for select to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from public.posts p where p.id = post_id and p.author = auth.uid())
  );
create policy "post_audience insert by author" on public.post_audience
  for insert to authenticated with check (
    exists (select 1 from public.posts p where p.id = post_id and p.author = auth.uid())
  );
create policy "post_audience delete by author" on public.post_audience
  for delete to authenticated using (
    exists (select 1 from public.posts p where p.id = post_id and p.author = auth.uid())
  );

-- Blocks: you only ever see, create, or remove YOUR OWN rows. Nobody can read
-- who blocked THEM (a block is quiet by design), and nobody can forge one on
-- someone else's behalf. The both-ways enforcement lives in is_blocked_pair.
create policy "blocks read own" on public.blocks
  for select using ( blocker = auth.uid() );
create policy "blocks insert own" on public.blocks
  for insert with check ( blocker = auth.uid() );
create policy "blocks delete own" on public.blocks
  for delete using ( blocker = auth.uid() );

-- ── Username availability (anon-callable) ─────────────────────────────────────
-- Signup runs before you have a session, so it can't read the RLS-protected
-- users table to tell you a handle is taken. This SECURITY DEFINER function
-- answers just that one yes/no question, safely, for anon callers.
create or replace function public.username_available(u text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (select 1 from public.users where username = lower(u));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- ── Claiming a handle after a provider sign-in ────────────────────────────────
-- Apple and Google make an auth.users row with no username in it, so the trigger
-- above makes no profile and the app lands on its handle screen instead of in
-- the feed. This is the insert that ends that state: done as the caller and for
-- the caller only, with no id argument and therefore no id to tamper with — the
-- same shape as delete_account() below, and the reason `users` still needs no
-- insert policy.
--
-- Every rule the signup form states is re-stated here, because the form is a
-- courtesy and this is the fence. The shape check matches the client's
-- /^[a-z0-9_]{2,20}$/ exactly; keep the two in step or one of them is a lie.
-- Already claimed is not an error (a double-submit, a second tab): hand back the
-- handle that exists. Renaming is not offered here — that is "users update self"
-- and the profile editor's job. Full reasoning: supabase/oauth-signin.sql.
create or replace function public.claim_profile(p_username text, p_name text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid  uuid := auth.uid();
  u    text := lower(trim(coalesce(p_username, '')));
  n    text := trim(coalesce(p_name, ''));
  have text;
begin
  if uid is null then
    raise exception 'You need to be signed in.' using errcode = '28000';
  end if;

  select username into have from public.users where id = uid;
  if have is not null then
    return have;
  end if;

  if u !~ '^[a-z0-9_]{2,20}$' then
    raise exception 'Username: 2–20 letters, numbers or _.' using errcode = '22023';
  end if;

  if exists (select 1 from public.users where username = u) then
    raise exception 'That username is taken.' using errcode = '23505';
  end if;

  insert into public.users (id, username, name)
  values (uid, u, coalesce(nullif(n, ''), 'Someone'));

  return u;
exception
  -- The unique index is the real gate; the `exists` above is only the fast,
  -- friendly one. Two people claiming the same handle in the same second get
  -- past it, and the loser should read the same sentence as everyone else.
  when unique_violation then
    raise exception 'That username is taken.' using errcode = '23505';
end;
$$;
revoke all on function public.claim_profile(text, text) from public;
grant execute on function public.claim_profile(text, text) to authenticated;

-- ── Drafts (drafts.sql, 2026-11-11) ───────────────────────────────────────────
-- The composer's autosave, following its writer across devices. Owner only.
create table if not exists public.drafts (
  id         uuid primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  body       jsonb not null,
  updated_at timestamptz not null default now(),
  constraint drafts_body_size check (octet_length(body::text) <= 200000)
);
create index if not exists drafts_user_idx on public.drafts (user_id);
alter table public.drafts enable row level security;
drop policy if exists "drafts read self" on public.drafts;
create policy "drafts read self" on public.drafts
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "drafts insert self" on public.drafts;
create policy "drafts insert self" on public.drafts
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "drafts update self" on public.drafts;
create policy "drafts update self" on public.drafts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "drafts delete self" on public.drafts;
create policy "drafts delete self" on public.drafts
  for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.drafts to authenticated;

-- ── Minigames (minigames.sql, 2026-11-28) ─────────────────────────────────────
-- A finished run of a minigame, on its player's account. Self and mutual friends read.
create table if not exists public.game_runs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  game       text not null,
  mode       text not null,
  score      integer not null,
  partner    uuid references public.users(id) on delete set null,
  detail     jsonb,
  created_at timestamptz not null default now(),
  constraint game_runs_game check (game ~ '^[a-z0-9-]{1,32}$'),
  constraint game_runs_mode check (mode in ('solo', 'duo')),
  constraint game_runs_score check (score between 0 and 100000),
  constraint game_runs_partner check (partner is null or (mode = 'duo' and partner <> user_id)),
  constraint game_runs_detail check (detail is null or octet_length(detail::text) <= 2000)
);

create index if not exists game_runs_board_idx on public.game_runs (game, user_id, score desc);

alter table public.game_runs enable row level security;

drop policy if exists "game runs read self and friends" on public.game_runs;
create policy "game runs read self and friends" on public.game_runs
  for select to authenticated using (
    user_id = auth.uid()
    or (exists (select 1 from public.friends f1 join public.friends f2 on f2.a = f1.b and f2.b = f1.a
                 where f1.a = auth.uid() and f1.b = game_runs.user_id)
        and not public.is_blocked_pair(auth.uid(), user_id))
  );

drop policy if exists "game runs insert self" on public.game_runs;
create policy "game runs insert self" on public.game_runs
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "game runs delete self" on public.game_runs;
create policy "game runs delete self" on public.game_runs
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.game_runs to authenticated;

-- ── Delete your own account ───────────────────────────────────────────────────
-- Leaving has to be as easy as joining, and it has to reach auth.users, which no
-- signed-in client may touch. This SECURITY DEFINER function deletes exactly one
-- row, the caller's own, and takes no arguments — there is no id to pass and so
-- no id to tamper with. The delete cascades back through public.users to every
-- post, comment, like, comment like, headcount row, poll vote, friend edge, block, and push
-- subscription above. Storage files (media/{uid}/…) are outside the FK graph, so
-- the client clears them first under "media delete own" — see js/store.js.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in.' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- Which kinds a Take can be about (place-takes.sql). The app asks once a
-- session and offers places only when this names them.
create or replace function public.take_kinds()
returns text[] language sql immutable as $$ select array['film','show','book','podcast','place'] $$;
grant execute on function public.take_kinds() to anon, authenticated;

-- A post may carry more than one thing (post-mix.sql). The app asks once a
-- session and lets attachments stack only when this answers.
create or replace function public.post_mix()
returns boolean language sql immutable as $$ select true $$;
grant execute on function public.post_mix() to anon, authenticated;

-- Replies in comments (comment-replies.sql): a reply lives on its parent's
-- post, and deleting a comment on its own hands what answered it up a level.
create index if not exists comments_parent_idx on public.comments(parent_id) where parent_id is not null;
create or replace function public.comments_parent_same_post()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.comments p where p.id = new.parent_id and p.post_id = new.post_id
  ) then
    raise exception 'That comment isn’t on this post.' using errcode = '23514';
  end if;
  return new;
end; $$;
create trigger comments_parent_same_post before insert on public.comments
  for each row execute function public.comments_parent_same_post();
create or replace function public.comments_reparent()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 then return old; end if;
  update public.comments set parent_id = old.parent_id where parent_id = old.id;
  return old;
end; $$;
create trigger comments_reparent before delete on public.comments
  for each row execute function public.comments_reparent();
create or replace function public.comment_replies()
returns boolean language sql immutable as $$ select true $$;
grant execute on function public.comment_replies() to anon, authenticated;

-- Tria City: a Mini and a room per person (tria-city.sql), and their Kin (kin.sql).
create table if not exists public.city_homes (
  user_id    uuid primary key references public.users(id) on delete cascade,
  mini       jsonb not null,
  room       jsonb,
  kin        jsonb,
  outfits    jsonb,
  updated_at timestamptz not null default now(),
  constraint city_homes_mini check (jsonb_typeof(mini) = 'object' and octet_length(mini::text) <= 2000),
  constraint city_homes_room check (room is null or (jsonb_typeof(room) = 'object' and octet_length(room::text) <= 20000)),
  constraint city_homes_kin check (kin is null or (jsonb_typeof(kin) = 'object' and octet_length(kin::text) <= 6000)),
  constraint city_homes_outfits check (outfits is null or (jsonb_typeof(outfits) = 'array' and octet_length(outfits::text) <= 6000))
);

alter table public.city_homes enable row level security;

drop policy if exists "city homes read" on public.city_homes;
create policy "city homes read" on public.city_homes
  for select to authenticated using (
    user_id = auth.uid() or not public.is_blocked_pair(auth.uid(), user_id)
  );

drop policy if exists "city homes insert self" on public.city_homes;
create policy "city homes insert self" on public.city_homes
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "city homes update self" on public.city_homes;
create policy "city homes update self" on public.city_homes
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "city homes delete self" on public.city_homes;
create policy "city homes delete self" on public.city_homes
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.city_homes to authenticated;

-- Mini City's coins: a ledger, what pays, and the triggers that pay it (coins.sql, which says why).
create table if not exists public.coin_ledger (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  amount     integer not null,
  -- post, daily, comment, join, message, open, run, friend, invite,
  -- invite_post, joined, place, animal, street, start (all in); buy (out);
  -- gift, kept (nought)
  kind       text not null,
  -- What it was for: a post's id, a friend's, a day, a thing's key. With `kind`
  -- it is what makes every one of these happen once.
  ref        text not null,
  created_at timestamptz not null default now(),
  constraint coin_ledger_once unique (user_id, kind, ref),
  constraint coin_ledger_amount check (amount between -1000 and 1000),
  constraint coin_ledger_words check (kind ~ '^[a-z_]{1,20}$' and char_length(ref) between 1 and 80)
);
create index if not exists coin_ledger_day_idx on public.coin_ledger (user_id, kind, created_at desc);
-- who brought somebody in, asked on every post they make
create index if not exists coin_ledger_invite_idx on public.coin_ledger (ref) where kind = 'invite';

-- No policy and no grant: my_coins() is the only way to read it, and it only
-- ever answers about you. What someone has is nobody else's business.
alter table public.coin_ledger enable row level security;
revoke all on public.coin_ledger from anon, authenticated;

-- ── What things pay ─────────────────────────────────────────────────────────
-- kind → [coins, how many a day (null: no cap, once each)]. THE ONE PLACE, read
-- by the triggers and handed to the app, so its list of ways to earn is never
-- out of step. Sharing Tria is worth the most by a long way: a friend who joins
-- and posts is most of a whole new look for a home.
create or replace function public.coin_pay()
returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object(
    'invite',      jsonb_build_array(150, null),   -- a friend joined with your link
    'invite_post', jsonb_build_array(100, null),   -- and shared their first post
    'joined',      jsonb_build_array(100, null),   -- you joined with a friend's
    'friend',      jsonb_build_array(20, null),    -- a new friend, each of you, once a pair
    'post',        jsonb_build_array(10, 3),
    'daily',       jsonb_build_array(10, 1),       -- on top of the post it is
    'comment',     jsonb_build_array(3, 5),        -- one a post, on someone else's
    'join',        jsonb_build_array(2, 5),        -- a poll voted in, a plan answered
    'message',     jsonb_build_array(2, 3),        -- one a chat a day
    'open',        jsonb_build_array(5, 1),
    'run',         jsonb_build_array(5, 1),        -- a CyberDefense run
    'place',       jsonb_build_array(10, null),    -- each part of the city, the first time
    'animal',      jsonb_build_array(15, null),    -- each animal, the first time
    'street',      jsonb_build_array(2, 6)         -- the day's coins lying about
  );
$$;

-- A day is a day in New York, as the admin numbers' is (metrics.tz).
create or replace function public.coin_day(p_at timestamptz default now())
returns date language sql stable set search_path = public as $$
  select (p_at at time zone 'America/New_York')::date;
$$;

-- Give some. Answers what was given, nought when it was already, or the day's
-- is done. Two at the same moment can step one over a day's cap, which is ten
-- coins and not worth a lock on posting.
create or replace function public.give_coins(p_user uuid, p_kind text, p_ref text)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_pay  jsonb := public.coin_pay()->p_kind;
  v_cap  int := (v_pay->>1)::int;
  v_gave int;
begin
  if p_user is null or p_ref is null or v_pay is null then return 0; end if;
  if v_cap is not null and (
    select count(*) from public.coin_ledger l
    where l.user_id = p_user and l.kind = p_kind
      and l.created_at > now() - interval '26 hours'
      and public.coin_day(l.created_at) = public.coin_day()
  ) >= v_cap then return 0; end if;
  insert into public.coin_ledger (user_id, amount, kind, ref)
  values (p_user, (v_pay->>0)::int, p_kind, p_ref)
  on conflict (user_id, kind, ref) do nothing
  returning amount into v_gave;
  return coalesce(v_gave, 0);
end;
$$;

-- ── Using Tria ──────────────────────────────────────────────────────────────
-- A post, a quote or a Moment (a bare repost says nothing of yours), the
-- daily's on top, and whoever invited you hears about your first.
create or replace function public.coins_on_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_from uuid; v_tag text;
begin
  begin
    if new.type = 'repost' and btrim(coalesce(new.note, '')) = '' and btrim(coalesce(new.title, '')) = '' then return new; end if;
    perform public.give_coins(new.author, 'post', new.id::text);
    select t into v_tag from unnest(new.tags) t where t like 'daily-%' limit 1;
    if v_tag is not null then perform public.give_coins(new.author, 'daily', left(v_tag, 80)); end if;
    -- only where the joining itself paid: an old account typing in a code is a
    -- new friend, not a new person
    select l.user_id into v_from from public.coin_ledger l
     where l.kind = 'invite' and l.ref = new.author::text limit 1;
    if v_from is not null then perform public.give_coins(v_from, 'invite_post', new.author::text); end if;
  exception when others then
    raise warning 'coins for a post: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_post on public.posts;
create trigger coins_on_post after insert on public.posts
  for each row execute function public.coins_on_post();

-- Something said on somebody else's post: once a post, so a real thread is
-- worth what a real thread is worth, and nobody is paid by the line.
create or replace function public.coins_on_comment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.posts p where p.id = new.post_id and p.author <> new.author) then
      perform public.give_coins(new.author, 'comment', new.post_id::text);
    end if;
  exception when others then
    raise warning 'coins for a comment: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_comment on public.comments;
create trigger coins_on_comment after insert on public.comments
  for each row execute function public.coins_on_comment();

-- A vote in someone's poll, an answer to someone's plan.
create or replace function public.coins_on_join()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.posts p where p.id = new.post_id and p.author <> new.user_id) then
      perform public.give_coins(new.user_id, 'join', new.post_id::text);
    end if;
  exception when others then
    raise warning 'coins for joining in: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_vote on public.poll_votes;
create trigger coins_on_vote after insert on public.poll_votes
  for each row execute function public.coins_on_join();
drop trigger if exists coins_on_rsvp on public.headcount;
create trigger coins_on_rsvp after insert on public.headcount
  for each row execute function public.coins_on_join();

-- A new friend, both of you, the moment it is mutual. The pair's two rows each
-- fire this and each pays both, which the ledger's unique makes once.
create or replace function public.coins_on_friend()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.friends f where f.a = new.b and f.b = new.a) then
      perform public.give_coins(least(new.a, new.b), 'friend', greatest(new.a, new.b)::text);
      perform public.give_coins(greatest(new.a, new.b), 'friend', least(new.a, new.b)::text);
    end if;
  exception when others then
    raise warning 'coins for a friend: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists coins_on_friend on public.friends;
create trigger coins_on_friend after insert on public.friends
  for each row execute function public.coins_on_friend();

-- SHARING TRIA, the one that matters. Only for somebody new: an account two
-- weeks old at most. Someone who has been here a year and types a friend's code
-- in still makes a friend by it, and that pays what a friend pays.
create or replace function public.coins_on_invite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if exists (select 1 from public.users u where u.id = new.joined and u.created_at > now() - interval '14 days') then
      perform public.give_coins(new.inviter, 'invite', new.joined::text);
      perform public.give_coins(new.joined, 'joined', new.inviter::text);
      -- they may have posted before they typed the code in
      if exists (select 1 from public.posts p where p.author = new.joined) then
        perform public.give_coins(new.inviter, 'invite_post', new.joined::text);
      end if;
    end if;
  exception when others then
    raise warning 'coins for an invite: %', sqlerrm;
  end;
  return new;
end;
$$;

-- One a chat a day, never a coin a message.
create or replace function public.coins_on_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.give_coins(new.author, 'message', new.chat_id::text || ':' || public.coin_day()::text);
  exception when others then
    raise warning 'coins for a message: %', sqlerrm;
  end;
  return new;
end;
$$;

create or replace function public.coins_on_open()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.give_coins(new.user_id, 'open', public.coin_day()::text);
  exception when others then
    raise warning 'coins for a day: %', sqlerrm;
  end;
  return new;
end;
$$;

create or replace function public.coins_on_run()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.give_coins(new.user_id, 'run', public.coin_day()::text);
  exception when others then
    raise warning 'coins for a run: %', sqlerrm;
  end;
  return new;
end;
$$;

do $$
begin
  if to_regclass('public.invite_redemptions') is not null then
    drop trigger if exists coins_on_invite on public.invite_redemptions;
    create trigger coins_on_invite after insert on public.invite_redemptions
      for each row execute function public.coins_on_invite();
  end if;
  if to_regclass('public.messages') is not null then
    drop trigger if exists coins_on_message on public.messages;
    create trigger coins_on_message after insert on public.messages
      for each row execute function public.coins_on_message();
  end if;
  if to_regclass('public.user_days') is not null then
    drop trigger if exists coins_on_open on public.user_days;
    create trigger coins_on_open after insert on public.user_days
      for each row execute function public.coins_on_open();
  end if;
  if to_regclass('public.game_runs') is not null then
    drop trigger if exists coins_on_run on public.game_runs;
    create trigger coins_on_run after insert on public.game_runs
      for each row execute function public.coins_on_run();
  end if;
end $$;

-- ── What you have ───────────────────────────────────────────────────────────
-- { balance, have: [keys], kept, day, pay, done: {kind: how many today},
--   been: [parts of the city], found: [animals], street: [today's picked up],
--   lately: [{id, kind, amount, ref, at}] }. The app asks this once to learn
-- whether coins exist at all. An account with no start yet gets one here, so
-- there is no trigger on joining.
create or replace function public.my_coins()
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  v_day date := public.coin_day();
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  if not exists (select 1 from public.users u where u.id = uid) then
    raise exception 'That account has no profile yet.' using errcode = 'P0002';
  end if;
  insert into public.coin_ledger (user_id, amount, kind, ref) values (uid, 100, 'start', 'start')
  on conflict (user_id, kind, ref) do nothing;
  return (
    select jsonb_build_object(
      'balance', coalesce(sum(l.amount), 0),
      'have',    coalesce(jsonb_agg(l.ref order by l.id) filter (where l.kind in ('buy', 'gift')), '[]'::jsonb),
      'kept',    coalesce(bool_or(l.kind = 'kept'), false),
      'day',     v_day,
      'pay',     public.coin_pay(),
      'done',    coalesce((select jsonb_object_agg(t.kind, t.n) from (
                   select d.kind, count(*) as n from public.coin_ledger d
                   where d.user_id = uid and d.amount > 0 and public.coin_day(d.created_at) = v_day
                   group by d.kind) t), '{}'::jsonb),
      'been',    coalesce(jsonb_agg(l.ref) filter (where l.kind = 'place'), '[]'::jsonb),
      'found',   coalesce(jsonb_agg(l.ref) filter (where l.kind = 'animal'), '[]'::jsonb),
      'street',  coalesce(jsonb_agg(split_part(l.ref, ':', 2)::int) filter (where l.kind = 'street' and l.ref like v_day::text || ':%'), '[]'::jsonb),
      'lately',  coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'amount', r.amount, 'ref', r.ref, 'at', r.created_at) order by r.id desc)
                   from (select * from public.coin_ledger x where x.user_id = uid and x.amount > 0 and x.kind <> 'street' order by x.id desc limit 12) r), '[]'::jsonb)
    )
    from public.coin_ledger l where l.user_id = uid
  );
end;
$$;

-- ── Out in the city ─────────────────────────────────────────────────────────
-- The three only the game can see. A part of the city and an animal pay once
-- each, by name, up to 24 and 40 in a lifetime. Not off a list of their names:
-- the city grows a section or an animal without this file knowing (The Void did,
-- the day this was written), and the cap is what a made up name is worth. The
-- street's are numbered by the day.
create or replace function public.city_coins(p_kind text, p_ref text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  v_ref text := btrim(coalesce(p_ref, ''));
  v_got int := 0;
  v_cap int := case when p_kind = 'place' then 24 else 40 end;
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  if p_kind in ('place', 'animal') and v_ref ~ '^[a-z]{2,16}$'
     and (select count(*) from public.coin_ledger where user_id = uid and kind = p_kind) < v_cap then
    v_got := public.give_coins(uid, p_kind, v_ref);
  elsif p_kind = 'street' and v_ref ~ '^[0-5]$' then
    v_got := public.give_coins(uid, 'street', public.coin_day()::text || ':' || v_ref);
  end if;
  return jsonb_build_object('got', v_got,
    'balance', (select coalesce(sum(amount), 0) from public.coin_ledger where user_id = uid));
end;
$$;

-- ── Spending them ───────────────────────────────────────────────────────────
-- [{k: key, c: coins}], all of it or none of it. What you already have is
-- passed over, so asking twice costs once. Short answers {ok: false, short: n}
-- and takes nothing. A thing bought is yours for good: nothing here can take it
-- back, and nothing sells.
create or replace function public.buy_with_coins(p_things jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  v_has int;
  v_new jsonb;
  v_sum int;
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  if p_things is null or jsonb_typeof(p_things) <> 'array' or jsonb_array_length(p_things) not between 1 and 80 then
    raise exception 'Nothing to buy.' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_things) t
             where case when coalesce(t->>'k', '') !~ '^[a-z]+:[^:]{1,60}$' or coalesce(t->>'c', '') !~ '^[0-9]{1,4}$' then true
                        else (t->>'c')::int not between 1 and 1000 end) then
    raise exception 'That isn’t for sale.' using errcode = '22023';
  end if;
  -- One purchase at a time each, or two phones could spend the same coins.
  perform pg_advisory_xact_lock(hashtextextended('coins:' || uid::text, 0));
  select coalesce(sum(amount), 0) into v_has from public.coin_ledger where user_id = uid;
  select coalesce(jsonb_object_agg(n.k, n.c), '{}'::jsonb), coalesce(sum(n.c), 0) into v_new, v_sum from (
    select t->>'k' as k, max((t->>'c')::int) as c from jsonb_array_elements(p_things) t
    where not exists (select 1 from public.coin_ledger l where l.user_id = uid and l.kind in ('buy', 'gift') and l.ref = t->>'k')
    group by 1) n;
  if v_sum > v_has then
    return jsonb_build_object('ok', false, 'short', v_sum - v_has, 'balance', v_has);
  end if;
  insert into public.coin_ledger (user_id, amount, kind, ref)
    select uid, -(e.value::int), 'buy', e.key from jsonb_each_text(v_new) e
    on conflict (user_id, kind, ref) do nothing;
  return jsonb_build_object('ok', true, 'balance', v_has - v_sum,
    'have', (select coalesce(jsonb_agg(ref order by id), '[]'::jsonb) from public.coin_ledger where user_id = uid and kind in ('buy', 'gift')));
end;
$$;

-- WHAT YOU ALREADY HAD IS YOURS. Once, the first time the city sees coins: every
-- thing in your home, on your Mini and your Kin goes down at nought, so nobody
-- is ever asked to pay for what they had made before this.
create or replace function public.keep_with_coins(p_keys text[])
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_first int;
begin
  if uid is null then raise exception 'You need to be signed in.' using errcode = '28000'; end if;
  insert into public.coin_ledger (user_id, amount, kind, ref) values (uid, 0, 'kept', 'home')
  on conflict (user_id, kind, ref) do nothing returning 1 into v_first;
  if v_first is not null then
    insert into public.coin_ledger (user_id, amount, kind, ref)
      select distinct uid, 0, 'gift', k from unnest(coalesce(p_keys, '{}')) k
      where k ~ '^[a-z]+:[^:]{1,60}$' limit 300
    on conflict (user_id, kind, ref) do nothing;
  end if;
  return public.my_coins();
end;
$$;

-- ── Who may call what ───────────────────────────────────────────────────────
-- All three names each time: see the long note beside redeem_invite's revoke in
-- add-invites.sql. give_coins takes the user as an argument, so it is the one
-- that must never be callable.
revoke all on function public.give_coins(uuid, text, text) from public, anon, authenticated;
revoke all on function public.coins_on_post()    from public, anon, authenticated;
revoke all on function public.coins_on_comment() from public, anon, authenticated;
revoke all on function public.coins_on_join()    from public, anon, authenticated;
revoke all on function public.coins_on_friend()  from public, anon, authenticated;
revoke all on function public.coins_on_invite()  from public, anon, authenticated;
revoke all on function public.coins_on_message() from public, anon, authenticated;
revoke all on function public.coins_on_open()    from public, anon, authenticated;
revoke all on function public.coins_on_run()     from public, anon, authenticated;
revoke all on function public.my_coins()               from public, anon, authenticated;
revoke all on function public.city_coins(text, text)   from public, anon, authenticated;
revoke all on function public.buy_with_coins(jsonb)    from public, anon, authenticated;
revoke all on function public.keep_with_coins(text[])  from public, anon, authenticated;
grant execute on function public.my_coins()               to authenticated;
grant execute on function public.city_coins(text, text)   to authenticated;
grant execute on function public.buy_with_coins(jsonb)    to authenticated;
grant execute on function public.keep_with_coins(text[])  to authenticated;

-- ── Everyone already here ───────────────────────────────────────────────────
-- A start that thanks people for what they have already done: 200, and five a
-- post up to 300 more. Somebody new starts on 100 (my_coins).
insert into public.coin_ledger (user_id, amount, kind, ref)
select u.id, 200 + least(300, 5 * (
         select count(*) from public.posts p where p.author = u.id
           and not (p.type = 'repost' and btrim(coalesce(p.note, '')) = '' and btrim(coalesce(p.title, '')) = ''))::int),
       'start', 'start'
from public.users u
on conflict (user_id, kind, ref) do nothing;

-- And for the friends they had already brought.
do $$
begin
  if to_regclass('public.invite_redemptions') is not null then
    insert into public.coin_ledger (user_id, amount, kind, ref)
    select r.inviter, (public.coin_pay()->'invite'->>0)::int, 'invite', r.joined::text
    from public.invite_redemptions r join public.users u on u.id = r.joined
    where u.created_at > r.created_at - interval '14 days'
    on conflict (user_id, kind, ref) do nothing;
  end if;
end $$;
