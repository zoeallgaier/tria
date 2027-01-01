-- Tria — the posts read policy, asked once a query instead of once a row
-- Run once in the Supabase dashboard → SQL Editor, AFTER reposts.sql,
-- chat-roster.sql, add-circles.sql, circle-privacy.sql and
-- circle-public-posts.sql. Idempotent. No column, no data and no client change.
--
-- WHAT WAS WRONG (measured 2027-01-01). Signed-out visitors got an empty or
-- partial site: GET posts, comments and users answered 500, code 57014, because
-- anon is cut off at 3 seconds. The tables are small (2,215 posts). The policy
-- was the cost: can_view_post ran once a row, and it calls is_blocked_pair and
-- community_reads_post, which Postgres sets up afresh on every one of those
-- calls. About 0.15 ms a row, so 0.35 to 0.9 s each time anything read posts.
-- One signed-out load reads posts through that policy eight times over (posts
-- twice, for the page and its count, comments twice, users four times), all at
-- the same moment, and two visitors at once were enough to pass 3 seconds.
-- Signed in it was as slow, under a limit of 8 seconds: likes and posts
-- averaged 1.2 s a read.
--
-- WHAT THIS DOES. gate.visible_post_ids() answers "which posts may I read?" as
-- one set, and the policy looks each row up in it. comments, users, likes and
-- post_audience read posts through its policy, so they get faster untouched.
--
-- TIMINGS, one read with its count, nothing else running:
--                        live, before    test copy, before    test copy, after
--   anon posts             1,965 ms            249 ms               6 ms
--   anon comments          1,027 ms            238 ms               6 ms
--   anon users             1,397 ms            239 ms               5 ms
--   signed in posts          796 ms            290 ms               8 ms
--   signed in likes          913 ms            303 ms              16 ms
-- The test copy is a local Postgres 17 with made-up rows at live's sizes, where
-- this file was really run. On live the same rule was only run as a plain
-- select: 19 ms for the whole anon posts read. Checked there for anon and all
-- 127 accounts, it let through exactly the posts the old policy does.
--
-- THE RULE DOES NOT CHANGE. It is can_view_post's, arm for arm:
--   · the block gate first, outside the or, both directions;
--   · public · your own · on the allowlist (a floor on any audience) · a mutual
--     friend's 'circle' post · a post in a circle that isn't invite only, or
--     that you are in;
--   · and a repost only if its original passes too.
-- "posts moments fade" is a second, restrictive policy and is not touched.
--
-- TWO COPIES NOW, KEEP THEM EQUAL. can_view_post stays, because the insert
-- policy still asks it about a repost's original (can_view_original). Change an
-- arm in one and change it in the other. The last check below compares them.
--
-- Running reposts.sql, blocks.sql, restore-block-gate.sql, profile-privacy.sql
-- or post-audience-public.sql again would put a slow (and older) policy back.
-- Run this file after any of them.

begin;

-- Its own schema because PostgREST serves public: there this would be an RPC
-- handing out the ids of faded Moments, and of reposts whose original you can't
-- see. Roles still need usage and execute, since a policy runs as its reader.
create schema if not exists gate;
grant usage on schema gate to anon, authenticated, service_role;

-- security definer for can_view_post's reason: it reads posts as the owner, so
-- the policy never re-enters itself.
create or replace function gate.visible_post_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select p.id
    from public.posts p
   where p.author not in (
           select b.blocked from public.blocks b where b.blocker = (select auth.uid())
           union all
           select b.blocker from public.blocks b where b.blocked = (select auth.uid())
         )
     and (
          p.audience = 'public'
       or p.author = (select auth.uid())
       or p.id in (
            select a.post_id from public.post_audience a
             where a.user_id = (select auth.uid())
          )
       or (p.audience = 'circle' and p.author in (
            select f1.b
              from public.friends f1
              join public.friends f2 on f2.a = f1.b and f2.b = f1.a
             where f1.a = (select auth.uid())
          ))
       or (p.audience = 'community' and p.community_id in (
            select c.id from public.communities c
             where not c.invite_only
                or c.id in (
                     select m.community_id from public.community_members m
                      where m.user_id = (select auth.uid())
                   )
          ))
     );
$$;
revoke all on function gate.visible_post_ids() from public;
grant execute on function gate.visible_post_ids() to anon, authenticated, service_role;

-- `author = me` is asked on the row itself, and has to be: a post being
-- inserted isn't in the set yet, and the app reads its new row straight back
-- (insert … returning), which would fail. (You can't block yourself, so this
-- skips no block: blocks_check.)
-- alter, not drop and create, so posts are never without their policy.
alter policy "posts read visible" on public.posts
  using (
    (author = (select auth.uid()) or id in (select gate.visible_post_ids()))
    and (repost_of is null or repost_of in (select gate.visible_post_ids()))
  );

commit;


-- Quick sanity (ok = 1 each). Read-only. The last one asks both copies of the
-- rule about every post, as a signed-out reader (can_view_post answers null, not
-- false, for most of what they can't read, so the coalesce).
select 'posts policy reads the set' as check, count(*) as ok
  from pg_policies
 where schemaname = 'public' and tablename = 'posts'
   and policyname = 'posts read visible' and qual like '%visible_post_ids%'
union all
select 'visible_post_ids reads blocks', count(*)
  from pg_proc where oid = 'gate.visible_post_ids()'::regprocedure
   and prosrc like '%public.blocks%'
union all
select 'both copies agree, signed out',
       (not exists (
          select 1 from public.posts p
           where coalesce(public.can_view_post(p.audience, p.author, p.id), false)
                 is distinct from (p.id in (select gate.visible_post_ids()))
       ))::int;

-- TO UNDO, all of it:
--   alter policy "posts read visible" on public.posts
--     using (public.can_view_post(audience, author, id)
--            and public.can_view_original(repost_of));
--   drop function gate.visible_post_ids();
--   drop schema gate;
