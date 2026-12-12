-- A post can carry more than one thing (Zoe, 2026-12-12: "add ability to have
-- more than one type of post, ex video with a poll, photo with link, etc").
-- Run in the Supabase dashboard → SQL Editor. Safe to run twice. schema.sql
-- folds it in for fresh installs.
--
-- Every attachment already had its own column (url, image/images, poll,
-- location + event_date, song, take). What kept them apart was the TYPE: a
-- carousel had to be a 'photo', a song a 'song', a take a 'take', and a vote
-- counted only on a 'poll'. The type is still one word per post, inferred by
-- the composer in this order: a plan, a take, a photo or clip, a poll, a
-- song, a link, else a note. It says where the post is filed (a profile's
-- Frames or Takes, Discover's filter). What a post HOLDS is read off its
-- columns from here on.
--
-- So:
--   · a carousel may be on any post (a plan's photos, a take's photos);
--   · a song or a take still makes its own type when it is the post, and may
--     ride along on another post, always in the same shape;
--   · a vote counts on any post with a poll, still only for 24 hours.
-- Reposts and Moments keep their own shape checks, unchanged.
--
-- `post_mix()` is how the app knows this ran: Store.probePostMix asks it once
-- a session, and until it answers (PGRST202 before this file) the composer
-- keeps one attachment at a time, so nothing is refused at Share.

alter table public.posts drop constraint if exists posts_images_shape;
alter table public.posts add constraint posts_images_shape check (
  images is null
  or (image is not null
      and cardinality(images) between 2 and 10
      and images[1] = image)
) not valid;

alter table public.posts drop constraint if exists posts_song_shape;
alter table public.posts add constraint posts_song_shape check (
  (song is null or (jsonb_typeof(song) = 'object' and song ? 'title'))
  and (type <> 'song' or song is not null)
) not valid;

alter table public.posts drop constraint if exists posts_take_shape;
alter table public.posts add constraint posts_take_shape check (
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
) not valid;

drop policy if exists "poll_votes insert own" on public.poll_votes;
create policy "poll_votes insert own" on public.poll_votes
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.poll is not null
        and now() < p.created_at + interval '24 hours'
    )
  );

drop policy if exists "poll_votes update own" on public.poll_votes;
create policy "poll_votes update own" on public.poll_votes
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.poll is not null
        and now() < p.created_at + interval '24 hours'
    )
  );

create or replace function public.post_mix()
returns boolean language sql immutable as $$ select true $$;

grant execute on function public.post_mix() to anon, authenticated;

-- VERIFY: one row, true.
select public.post_mix();
