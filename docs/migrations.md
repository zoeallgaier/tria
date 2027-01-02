# Migrations and deploys: what is run, what is not

Moved out of CLAUDE.md on 2026-12-12. This file records intent; **the dashboard
holds the truth.** Migration state is checkable read-only over PostgREST: call
the RPC with its REAL signature, because a wrong one answers PGRST202 whether or
not the function exists. Verify before repeating that something is pending, and
update this file (and the feature's doc) when you confirm one.

## Pending as of 2026-12-12 (each has a `Store.*Ready` fallback)

| File | What waits on it | Fallback flag |
| --- | --- | --- |
| `supabase/here-now.sql` | Mini City live: friends on now out on the street, lights within the hour (`im_here`, `user_here`, written 2027-01-02; **RUN, confirmed 2027-01-02**: signed out `rpc/im_here` with `{"p_here":null}` answers 42501, PGRST202 would mean it is gone) | `Store.hereMissing` |
| `supabase/comment-replies.sql` | reply chains in comments (and the push's "replied to you", which needs a redeploy) | `Store.commentRepliesReady` |
| `supabase/post-mix.sql` | more than one thing in a post | `Store.postMixReady` |
| `supabase/minigames.sql` | CyberDefense runs and the board (`game_runs`) | `Store.gamesReady` |
| `supabase/tria-city.sql` | Mini City homes on the account (`city_homes`) | `Store.cityReady` |
| `supabase/place-takes.sql` | Takes on places | `Store.placeTakesReady` |
| `supabase/carousels-ten.sql` | ten photos a carousel (six until) | `Store.carouselMax` |
| `supabase/drafts.sql` | drafts on the account | `Store.draftsReady` |
| `supabase/circle-favorites.sql` | favorite circles synced | `Store.favCirclesReady` |
| `supabase/circle-accent.sql` | a circle's theme | `Store.communityAccentReady` |
| `supabase/moment-songs.sql` | a song as a Moment | |
| `supabase/repost-audience.sql` | repost inherits, quote chooses | `Store.repostRulesReady` |
| `supabase/circle-join-news.sql` | the host's push on a join | |
| `supabase/animal-charms.sql` | Mini City's animal charms (checked false 2026-12-20: anon `rpc/charms_valid` with `["fox"]`) | `Store.animalCharmsReady` |
| `supabase/cyber-charm.sql` | the CyberDefense charm (checked false 2026-12-30: anon `rpc/charms_valid` with `["cd:1"]`). **Holds every key `animal-charms.sql` does: run this one alone, never that one after it** | `Store.cyberCharmReady` |
| `supabase/kin.sql` | Kin on the account and others' Kin seen in Mini City (`city_homes.kin`, written 2026-12-20, after `tria-city.sql`; **RUN, confirmed 2026-12-31**: anon `GET city_homes?select=kin&limit=1` answers `[]`) | `Store.kinReady` |
| `supabase/drop-circle-chats.sql` | deleting circles' old chats (REST can't verify) | client hides them anyway |

Also not done: the `nudge` Edge Function's REV 2026-11-12b (Send me a test) is
**not deployed** (see admin.md); the push function (`push` folder, deployed slug
`swift-processor`) has several changes waiting on a redeploy (a reply's push
to whoever was answered, 2026-12-12; comment seeks
REV 2026-11-05, `plain()` learning `</li>` and `<br>`, quote reach `canRead`,
circles); provider sign-in's dashboard half (`supabase/OAUTH-SETUP.md`); the
APNs `.p8` key. App Store Connect's privacy label needs "Product Interaction,
linked to user" before a build with the open ping ships.

## The record of what was confirmed

**`coins.sql` is confirmed run** (2027-01-01, by Claude through the Supabase
connector at Zoe's ask). Every function's body matches the file, the nine
`coins_on_*` triggers are on, and all 127 accounts have their start (200 to 500).
Anon is answered 42501 by `my_coins`, `give_coins`, `city_coins`,
`buy_with_coins`, `keep_with_coins` and the table. A dry run as a member, undone
at its end: opening Tria and a new place paid, a thing was charged for once, and
one they couldn't afford took nothing. `Store.coinsReady` is on, so Mini City
shows the purse and its prices. What pays is changed in `coin_pay()`, no build needed.

**`fast-reads.sql` is confirmed run** (2027-01-01, by Claude through the Supabase
connector at Zoe's ask). Signed-out visitors had been getting an empty or partial
site: anon is cut off at 3 seconds and the posts read policy cost 0.35 to 0.9 s
each of the eight times one load applied it (215 reads answered 500 in the 24
hours before). Live after it: anon posts 44 ms (was 1,965), comments 26 (1,027),
users 37 (1,397); signed in posts 35 (796), likes 61 (913); five signed-out loads
at once all answered, 1.1 s at the slowest over the network. Anon and all 127
accounts read exactly the posts the old rule gives them. To check: `select qual
from pg_policies where policyname = 'posts read visible'` names
`gate.visible_post_ids()`. **Run it again after any older file that recreates that
policy** (they are named in its header). How it works: [data.md](data.md), "The
posts policy is a set".

**`tree-charms.sql` is run, and nothing uses it since 2026-12-25** (Zoe: "remove the mini city christmas
tree"): `tree_charms` is in the database with one row, seen through the Supabase connector that day. Left in place.

**Verify before repeating that a migration is pending.** This file records
  intent; the dashboard holds the truth, and migration state is checkable
  read-only over PostgREST — call the RPC with its REAL signature, because a
  wrong one answers PGRST202 whether or not the function exists.
  **`daily-suggest.sql` is confirmed run** (2026-12-24, by Claude through the
  Supabase connector at Zoe's ask): `suggest_daily` is there for members and not
  for anon (anon `rpc/suggest_daily` with `{"question":""}` answers 42501, it was
  PGRST202), and `daily_next_file` has the file's `post_id is not null`, so
  `Store.dailySuggestReady` is on. **`daily-questions.sql` is confirmed run** (2026-12-23, by Claude through the
  Supabase connector at Zoe's ask): anon `GET daily_questions?select=slug&limit=1`
  answers `[]`, each function's body matches the file's, and the hourly
  `tria-daily-questions` job is on, so `Store.dailyAskReady` is on. Run it again
  if `daily-analytics.sql` is ever re-run. **`outfits.sql`
  is confirmed run** (2026-12-22, by Claude through the Supabase connector at
  Zoe's ask): anon `GET city_homes?select=outfits&limit=1` answered 400 before
  and `[]` 200 after, so `Store.outfitsReady` is on. **`santa-charm.sql`
  is confirmed run** (2026-12-20): anon `rpc/charms_valid` with `{"c":["santa"],
  "uid":<zero uuid>}` answered false that morning and true after (the charm left the
  app on 2026-12-30, the key stays allowed). **`chat-roster.sql`
  is confirmed run** (2026-09-19): live `remove_chat_member` raises "That chat has
  no guest list.", a string that exists only in that file. Two open items REST
  cannot reach: the APNs `.p8` key, and whether the deployed Edge Function is
  current. It carries its own copy of the audience rule twice, so `supabase
  functions deploy swift-processor` has to follow chat-roster.sql or reminders and
  the calendar feed will name a different set of people from the app's guest list.
  **The folder is `push`, the deployed slug is `swift-processor`** (PUSH-SETUP.md);
  a GET on it answers `ok` but says nothing about which revision is live.
  **`oauth-signin.sql` is confirmed run** (2026-09-22): live `claim_profile`
  answers `28000 "You need to be signed in."`, a string that exists only in that
  file, against a bogus control still answering PGRST202. `claim_profile` is the
  LAST thing in the script, so the `handle_new_user` rewrite above it ran too.
  The rest of provider sign-in is dashboard state REST cannot see at all; see
  `supabase/OAUTH-SETUP.md`. **`public-friend-counts.sql` is confirmed run**
  (2026-10-25): anon `GET /rest/v1/friends?select=a&limit=2` answered `[]` on
  2026-09-22 and rows now. Were the policy ever missing again, every friend
  count on the web reads 0; the app is unaffected (it reads as
  `authenticated`). **`add-comment-likes.sql` is confirmed run** (2026-09-23):
  anon `GET /rest/v1/comment_likes?select=comment_id&limit=1` answered PGRST205
  before it and `[]` after. Were the table ever missing again, the comment
  hearts draw nothing, on purpose (`Store.commentLikesReady`). **`add-reactions.sql` is confirmed run**
  (2026-09-25), and its column has been unused since reactions came out in 2.0;
  the client no longer probes for it.
  **`add-song-posts.sql` is confirmed run** (2026-10-22): anon
  `GET /rest/v1/posts?select=song&limit=1` answered 42703 before it and
  `[{"song":null}]` after. Were the column ever missing again,
  `Store.songsReady` is false, no Music row or song button shows, and
  Discover's On repeat falls back to the old listening status.
  **`add-circles.sql` is confirmed run** (2026-10-22): anon
  `GET /rest/v1/communities?select=slug&limit=1` answered PGRST205 before it and
  `[{"slug":"dnd"}]` after. Were the table ever missing again,
  `Store.communitiesReady` is false and nothing of circles shows anywhere. **Not
  confirmed: that the push function was redeployed after it** (it learned circles
  in the same commit and reads `community_members`); REST can't tell.
  **`public-circle-counts.sql` is confirmed run** (2026-10-23): anon
  `POST /rest/v1/rpc/community_sizes` with `{}` answers
  `[{"community_id":…,"members":2}]` (it was a 404 minutes before), while anon
  `community_members` still answers `[]`. Were it ever missing again, a
  signed-out circle simply shows no count. **`drop-circle-chats.sql` can't be
  verified over REST** (anon reads no chats, and `create_community` keeps its
  signature); the client hides circle chats either way.
  **`circle-photo-delete.sql` is confirmed run** (2026-10-23): anon
  `GET /rest/v1/communities?select=avatar&limit=1` answered 42703 on 2026-10-22
  and `[{"avatar":null}]` now, and `set_community_photo` answers its own 42501
  "Only the circle's host can do that." where it answered PGRST202. Were the
  column ever missing again, `Store.communityToolsReady` is false: no photo on
  New circle or in the editor, and no Delete circle in the host's menu.
  **`circle-privacy.sql` is confirmed run** (2026-10-23): anon
  `GET /rest/v1/community_invites?select=user_id&limit=1` answered PGRST205
  before it and `[]` after, `communities.invite_only` answers
  `[{"invite_only":false}]`, and `set_community_privacy` answers its own 42501
  "Only the circle's host can do that.". Were the table ever missing again,
  `Store.communityPrivacyReady` is false: no Who can join field anywhere.

