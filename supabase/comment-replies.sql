-- Replies in comments (Zoe, 2026-12-12: "add reply chains in comments. keep it
-- clean and on brand").
-- Run in the Supabase dashboard → SQL Editor. Safe to run twice. schema.sql
-- folds it in for fresh installs.
--
-- A comment may answer another comment on the same post: `parent_id` names the
-- one it answers, which may itself be a reply. The app draws every chain one
-- level deep (the first comment, then everything under it in order), so the
-- column only has to say who was answered, never how deep.
--
--   · A reply lives on its parent's post, always (comments_parent_same_post,
--     a trigger, because a check cannot look at another row).
--   · Deleting a comment keeps the chain whole: whatever answered it now
--     answers what IT answered (comments_reparent, definer, because the rows it
--     moves are other people's). `on delete set null` is the floor under that.
--   · Nobody can move a comment: there is no UPDATE policy on comments, and
--     edit_comment changes the words only.
--
-- Push: the push function tells the person answered ("X replied to you"); it
-- needs a redeploy of `push` (deployed slug `swift-processor`) for that.
--
-- `comment_replies()` is how the app knows this ran: Store.probeCommentReplies
-- asks it once a session, and until it answers (PGRST202 before this file)
-- a comment has no Reply.
--
-- CHECK IT RAN: anon `POST /rest/v1/rpc/comment_replies` with `{}` answers
-- `true`.

alter table public.comments
  add column if not exists parent_id uuid references public.comments(id) on delete set null;

create index if not exists comments_parent_idx on public.comments(parent_id) where parent_id is not null;

create or replace function public.comments_parent_same_post()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.comments p where p.id = new.parent_id and p.post_id = new.post_id
  ) then
    raise exception 'That comment isn’t on this post.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists comments_parent_same_post on public.comments;
create trigger comments_parent_same_post before insert on public.comments
  for each row execute function public.comments_parent_same_post();

create or replace function public.comments_reparent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only for a comment deleted on its own (the hold's Delete). Inside a
  -- cascade (a post deleted with its thread, an account with everything it
  -- wrote) the rows it would move may be going in the same command, which
  -- Postgres refuses outright; there `on delete set null` answers instead.
  if pg_trigger_depth() > 1 then return old; end if;
  update public.comments set parent_id = old.parent_id where parent_id = old.id;
  return old;
end;
$$;

drop trigger if exists comments_reparent on public.comments;
create trigger comments_reparent before delete on public.comments
  for each row execute function public.comments_reparent();

create or replace function public.comment_replies()
returns boolean
language sql
stable
as $$ select true $$;

revoke all on function public.comment_replies() from public;
grant execute on function public.comment_replies() to anon, authenticated;
