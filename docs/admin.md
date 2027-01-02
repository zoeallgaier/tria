# The admin dashboard

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## The admin dashboard, triaonline.com/admin (2026-11-11)

**Zoe: "a user admin dashboard, with all features listed with names so we're
always talking about the same thing ... I also want to see metrics."**
`admin/` (index.html, admin.js, admin.css, dictionary.js) is a page of its
own on the site, in the app's tokens and type, **never bundled into iOS**
(ios-sync.sh copies only the root index.html) and a real folder, so Pages
never hands it 404.html's app. Same origin, so a session made on the site is
its session too; `bump.sh` stamps it with the app. Six pages since
2026-11-12 (**Retention went**, Zoe: "remove."; its week 1 figure stays on the
Overview, so `admin_retention` is still read, and an old `#retention` lands on
the Overview). **Three chart styles, no more** (Zoe, 2026-11-12: "use like max
3 styles of charts for data, picking the best options for the type of data"):
THE LINE for anything over time (`lineChart`/`mountLine`, one or two lines on
one axis, a dotted last stretch while a day or week is still going), THE BARS
for anything across kinds (`barChart`: the name over its bar, the value right;
with `total` a share as a percent over its count), THE HEATMAP for weekday by
hour (`rhythmHtml`). Columns and the lists' little meters are gone; a list is
for people and days. **Overview** (top cards **Active today**, Weekly active,
Monthly active, New this week since 2026-11-12, Zoe: "make active today a top
card, swap it for settled in", so Settled in is a small figure; the charts,
Monthly's change on the 30 days before (`mauPrev`), an **All time** chart
(`history`, weekly and monthly active a point a week since the first sign of
life), **Everyone, all time** (2026-12-21, Zoe: "all time users chart",
"users over time": accounts as they stood each week's end, `history[].users`,
the series starting at the first account or first sign of life, whichever is
earlier; until admin-dashboard.sql is re-run it says so), **Settling in** (`paintSettling`, `admin_settling`; an old `#funnel`
lands there) and When, the weekday by hour heatmap). **Settling in replaced
the six step funnel** (Zoe: "painful to look at or understand"): what people
did in their FIRST WEEK, each thing on its own out of the same people, only
accounts a week old; **Settled in** (a friend or circle AND shared something,
in week one) is the old Activated folded in (Zoe: "can be folded"). The audit
behind it: **Connected is a MUTUAL friend** (a follow or unanswered request
counted until then), a friendship's meaningful event is stamped on each side
when THEY acted (being accepted made you "active"), and week one figures
counted accounts still inside their week. `admin_funnel` stays for Word of
mouth's source split. **Activity** (Zoe: Made, Done and Opened on "should be
its own page and I want to see more data") is `admin_activity(p_days)`, a
window beside the one before it; until the SQL is re-run it draws the
Overview's last 7 days. **Audited 2026-11-11** (Zoe: "clean/accurate,
concise/clear, easy to interpret ... without losing the details"): a
friendship counts ONCE, the day it turned mutual (each side was counted);
Made's bars leave bare reposts out (a quote is `quote`) so they add up to the
Made tile; Done is **Interactions** (Made has the posts); the chart is people
active a day (as the Active tile); Opened on, Devices and App versions are
PEOPLE from `devices` (user_days keeps only a day's first platform, and
signed-out visitors were mixed in). **A tap shows just one thing** (Zoe:
"lemme tap a card to filter data by type"): the Made, Comments and Messages
tiles and every bar under Made and Interactions are picks (`astate.f`,
`paintActivity`, no refetch); the chart, the figures, Posted to and Busiest
circles follow (`series[].by`, `audiencesBy`, `conversationBy`, circles'
`types`), chats and devices don't. **Every page's caveat note leads it**
(Zoe: "put disclaimer on top since i want to know"; `leadNote`). **Test accounts are left out like admins**
(Zoe: "remove activity from tria reviewer as well, I use that to test"):
`metrics_ignore`, seeded by "review" in a handle, name or email, folded into
`metrics.skip`, so every page and Nudge drop it; the SQL's check row lists
who is left out. **Nudge**,
Community, **Dailies**, Dictionary. `?demo` draws sample numbers, flagged.
**Nudge** (Zoe: "an email for users who haven't really been in the funnel"):
`supabase/admin-nudge.sql` (**confirmed run** 2026-11-11: anon `rpc/admin_nudge`
answers its 42501; "Not back" waits until an account is a week old) lists everyone a day old or more who
stopped at a step (profile, connect, post, return, quiet: 21 days without a
sign of life) with their email from auth.users, logs sends in `nudges` and
keeps `nudge_stop`. Sending is the `nudge` Edge Function
(`supabase/functions/nudge`, **confirmed deployed** 2026-11-12 from the
dashboard: a bare GET answers `rev` 2026-11-12, `ready: true`, and an
unsigned POST its 403 "forbidden"; **JWT verification is OFF**, the function
gates itself through `is_admin()` as the caller, so redeploy with
`--no-verify-jwt`; Resend's API, secrets `RESEND_API_KEY` (a sending only key
for triaonline.com) and `NUDGE_REPLY_TO` set, `NUDGE_FROM` unset; refuses
without a reply-to, since "reply stop" is the way out; nothing receives mail
AT triaonline.com, no MX, so the reply-to is not a hello@ address until a
forwarder exists), two taps to send; **Open in
Mail** works without it (mailto, Bcc for several) and "Mark as nudged" logs
it. **Send me a test** (Zoe, 2026-11-12: "add a send test email feature"):
one tap, the letter as written with {name} filled as the preview fills it,
POSTed as `{ test: true, name, subject, message }` and sent ONLY to the
caller's own auth email (never an address the page names, so the function
is no relay), not logged in `nudges`. It is function REV 2026-11-12b, **NOT
deployed** as of 2026-11-12: the live 2026-11-12 answers a test with its 400
and the page says to redeploy. **Nudged is its own section** (Zoe,
2026-11-12: "put nudged in a new section"): everyone written to in the last
week, under What they get, with when, where they stopped and their stop
button (a reply saying stop lands there); the list to nudge never shows
them and the "Show N nudged this week" toggle is gone. A week on they are
back in the list. **The email leads the page** (Zoe, 2026-11-12: "put send
form n all at the top"): the step chips, then Email with Select all in its
head (so a whole step is a pick and a send with no scrolling), the form,
What they get, then the people (titled People or the chip's step), Nudged
and Asked us to stop. **What they get** (Zoe, 2026-11-12: "where is the email sent from and what
does it look like?"): under the letter, the email as it lands, From (`Tria
<hello@triaonline.com>`, the function's GET says its `from`, never the reply
address), To, Subject and the card itself, redrawn as you type, with whether
sending is set up under its title; `letterHtml` in admin.js is the function's
`html()` and **the two are kept equal by hand**. **Dailies** is `supabase/admin-dailies.sql` (**confirmed run**, anon
answers its 42501; needs daily-analytics.sql's views, which **know the
season since 2026-11-11**: `metrics.daily_season`, written out of app.js's
SEASON by script, is consulted before the rotation as `dailyOn` does; without
it every day since 2026-09-14 matched a prompt nobody saw and read zero, Zoe:
"its all 0s rn". **Regenerate it if SEASON changes.** Since 2026-11-12 (Zoe:
"format the data more cleanly", "best and least on top after today same for
answered with") the page is Today, then Land best, Land least (never the same
prompt twice, one scale) and Answered with, then the four figures, People a
day, All time and By weekday, then Every day as a calendar list, its last week
until asked), never reading likes. The Monthly chart needs
admin-dashboard.sql re-run (`series.monthly`).
**The Dictionary is `admin/dictionary.js`: a new feature adds its entry in
the same commit.** Its names are the ones to use with Zoe.
**The numbers are `supabase/admin-dashboard.sql`** (**confirmed run**
2026-11-11: its own check answered admins 1, profile_done 77, functions 5, and
anon `rpc/admin_overview` answers its 42501 "Only Tria's team can see that.";
**it must be RE-RUN for the admin exclusion below**, safe to re-run) and
`supabase/admin-extras.sql` (the Community section, **confirmed run**
2026-11-11: anon `rpc/admin_extras` answers its 42501). `admins` (Zoe, seeded by
username) gates `admin_overview`, `admin_funnel`, `admin_retention`,
`admin_extras`, each a 42501 to anyone else. **Admins are left out of every
number** (Zoe: "exclude my metrics? I post a lot and probably skew data"):
`admins.in_metrics` defaults false, `metrics.skip` lists them, and
`metrics.people`, `.posts`, `.days`, `.devices`, `meaningful_events`,
`journeys` all drop them; only Top inviters keeps them (credit, not skew).
**Community adds no tracking** (Zoe: "goodies (without adding any tracking)"):
friends each, people on their own, circles by size, what people have set up
(**never a bio or pronouns**, Zoe, 2026-11-12: "bio doesn't need to be tracked,
same for pronouns"; Settling in's "a photo or bio" is `profile_done` and stays),
themes, when Tria is used (weekday by hour), dailies, audiences, top
inviters, the newest accounts' progress, blocks. **The page is laid out to
the HIG** (Zoe): a large title handing over to the bar's inline title, a
tab bar on a phone and a floating glass sidebar from 900px, segmented
controls, inset grouped lists, 44pt targets, charts drawn at their card's
width. **Its chrome wears real materials** (Zoe: "proper blurs ... this is a
web desktop thing"): `saturate() blur()` on the bar, tab bar, sidebar and
hover card, with solid fallbacks. **Meaningful** (Zoe: create
or connect) is a post, Moment, daily answer, comment, message, RSVP, vote,
friendship made or circle joined, never a like (`metrics.meaningful_events`).
The funnel is Install, Account, Profile complete (a photo or bio,
`profile_done`), Connected (a friend row they made or a circle joined),
First action, Returned (any of the 7 days after the account's day);
**Activated** is connected and a first action, both within 7 days.
(`user_here`, here-now.sql, is not tracking: the last minute only, written over, for your friends' Mini City. No admin number reads it.)
**The open ping is Tria's only usage tracking** (Zoe agreed, first party, no
SDK): `openPing` in app.js keeps a random `tria:device` id and calls
`Store.noteOpen` once a day per person, signed in or out (route(), a
foreground), which writes `devices` (platform ios | pwa | web, there is no
Android app, Chrome's shortcut is pwa; os; source read once on a device's
first run off the link it arrived on) and `user_days`; an account's first
device is `user_origin`, and a redeemed invite always wins its source. None
of the three tables has a select policy. **App Store Connect's privacy label
needs "Product Interaction, linked to user" before a build with the ping
ships.**
