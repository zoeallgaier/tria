# Posts, the composer and what a post holds

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## Frames run full width on a phone (2026-12-25)

Zoe: "instead of rounded corners and padding lets go insta full width content
mode for frames/videos". On a phone a Frame in a feed or on its post page (photo,
clip, carousel) spans the screen with square corners; the byline, caption, tiles
and buttons keep the 14px gutter. CSS only, in app.css's phone block under
`.card--photo`. The heights are unchanged (4:5 at the tallest). A carousel's
photos pass on a 1px seam (`--deck-gap`, was 10px) and "1/4" sits on the gutter.
Wider than 680px keeps the rounded, inset Frame, and so do quoted posts, link and
YouTube tiles, and the daily's stack.

**No tap to expand; pinch in the feed** (same day: "remove tap to expand, but
keep zoom available on feed"). On touch one tap on a photo or carousel does
nothing and two like it; one tap on a clip is its sound (and plays a waiting
one). Two fingers lift the Frame where it sits, up to 4x (`wirePinch`,
`PINCH_MAX`), with the full picture laid over once decoded (`.pinch-full`), and
it goes home when a finger lifts. A mouse can't pinch, so on a desktop a click
still opens the lightbox (`frameOpens`). A photo taller than 4:5 is cropped in
the feed, and on a phone nothing shows the rest of it now. The lightbox still
serves comments, chats and Tria's other pictures.

## A picture Tria drew, into the composer (2026-12-15)

`pendingStill` (`{ src, dims, note? }`, one-shot like the other pendings, never
over a draft, a quote, a daily, Music, a Moment or a circle's card) opens the
composer holding a picture Tria made, a data URL: `frame.take(src)` lands it as
a still (`finishStills`), so it is made into its three files and uploaded as any
picked photo is, and `note` is written into the editor (`editorPrefill`). Its
callers: Share your Mini and Share your run ([mini-city.md](mini-city.md),
[games.md](games.md)), both on `sendPictureSheet`, which the charm's Send sheet
became (`shareCharm` calls it; `paperCard` was `charmCard`, `sharePictureOut`
was `shareCharmOut`).

## Reply chains in comments (2026-12-12)

**Zoe: "add reply chains in comments. keep it clean and on brand".** A comment
may answer another on the same post: `comments.parent_id` names the one it
answers, which may itself be a reply (`supabase/comment-replies.sql`, a trigger
keeps a reply on its parent's post). **A chain is drawn one level deep**
(`threadRows`): the first comment, then everything that grew under it, oldest
first, stepped in to the first comment's words on a smaller face (26px in the
sheet, 20px on the post page, `--reply-in`), a touch nearer the row above. A
thread never staircases off a phone. A reply that answers someone further down
the chain says who in its meta line ("30m · to Ana"), and only then. A reply
whose first comment isn't drawn (blocked, or gone in a cascade) stands alone.

**Reply is a word in every comment's meta line** (`.comment-reply`, bold
muted, a thumb's target that doesn't move the line), there only while
`canReplyIn(post)`: signed in, `Store.commentRepliesReady`, and `canSocial`. A
tap puts the comment bar on it (`postBarReply`): the chat's chip, "Replying to
**Ana**", over the bar, the answered row on the held comment's soft fill
(`markAnswering`, `.is-answering`, kept through a repaint by `answeringId`),
and the send label "Post reply". Words already typed stay; the chip's X lets go
of the reply and keeps them, the face's discard throws both away; Edit and
Reply each end the other. A photo still rides along. The reply lands under its
chain, and the sheet and the page go to it there rather than to the foot. Any
chip over the bar (editing or replying) sets `body.postbar-chip`, which pads
the sheet's list so its last line isn't under the chip. No haptic on the tap.

**Deleting a comment keeps its chain together**: whatever answered it now
answers what it answered (`comments_reparent`, definer, and `deleteComment`
mirrors it in the cache). Only for a comment deleted on its own; inside a
cascade (a post, an account) `on delete set null` answers, since Postgres
refuses a BEFORE DELETE trigger moving rows the same command deletes.

**Updates**: a reply to something you said is its own kind, `'reply'`, "replied
to you on …", the comment mark, filed under Comments, and it comes before
"commented on" when it is also your post. **Push**: the person answered hears
"X replied to you" first and only once (the post's owner too); needs a redeploy
of `push` (`swift-processor`). Until the SQL runs, `comment_replies()` answers
PGRST202 and no comment shows Reply.

## A post can hold more than one thing (2026-12-12)

**Zoe: "add ability to have more than one type of post,. ex video with a poll,
photo with link, etc".** Every attachment already had its own column; the TYPE
is what kept them apart. Now attachments STACK in the composer (`mixing()` in
renderPublish: a plain post or daily answer, **never a Moment**, whose viewer
lays out one thing, nor Music's page or a quote): the folds in
`wireAttachBar` are no-ops, the camera roll stays up beside a poll or link,
each attach button lights by its own surface. **The type is still one word,
now a policy, `derivePostType`: plan, take, photo or clip, poll, song, link,
else note.** It says where the post is FILED (Frames, Takes, Discover's
filter); what a post HOLDS is read off its columns (`pollWidgetHtml`,
`songTileHtml`, `takeTileHtml`, `takeStarsHtml`, `votePoll`, edit refused on
any post with a poll, the story card). **Anything with `image` is drawn as a
Frame** (`makeCard`, `card--photo card--mix` when the type isn't photo), the
picture then link tiles, then `.card-extras`: song, take, poll, place, time,
and a plan's Who's going. `submitComposer` checks each part (`PARTS`): the
type's part must be whole; a rider left open and EMPTY is passed over. Drafts
keep every part (`b.has`). Music stays a Music post only when the song is the
type. **Needs `supabase/post-mix.sql`** (**NOT run** as of 2026-12-12): a
carousel, song or take on any type, and a vote on any post with a poll
(`p.poll is not null`). Until `post_mix()` answers, `Store.postMixReady` is
false and the composer keeps one at a time; its probe 404s in the console
until then. The push function only words a photo post's push by type, so it
needs no redeploy.

## A Take can be about a place, from Apple Maps (2026-11-12)

**Zoe: "allow for takes on places and stuff, built into maps"**, then picked
Apple Maps over Waze (Waze has no places database to search or store), Google
(costly, its terms forbid keeping the data) and the open sets. **A place is a
fifth `take.kind`, not a new type or column**: `{ kind: 'place', title, by?,
cat?, lat, lng, src: 'apple', id? }` in `posts.take`, rated with the same
half stars, in the Takes tab like any Take. `id` is Apple's Place ID
(`MKMapItem.identifier`, iOS 18, made to be stored); `lat`/`lng` are required
so a take draws and opens without it; the link is never stored, it is read
off the point (`placeLink`, maps.apple.com). **The composer's one Take search
finds places too** (`searchPlaces` in `lookUpTakes`; a place whose name
starts with what you typed leads the list), through **`TriaPlacesPlugin.swift`**:
`search` is `MKLocalSearch`, points of interest and areas, never a bare
street address, and **asks for NO location permission** (Tria never asks, so
results lean on what Apple infers; naming a town finds it). **The tile's art
is the place's own little map** (`snapshot`, `MKMapSnapshotter`, no other
pins, a dot in the reader's `--heart`, kept in Caches/tria-maps; an area,
which has no `cat`, is drawn wider; `fillPlaceArt`), a pin glyph until it
lands and on the web. **A tap opens Apple's own place card over the page**
(`open`, `MKMapItemDetailViewController`, iOS 18 with an id), else Maps at the
point, else the link (the capture click handler's `data-place`). **Picking is
the app only and needs `supabase/place-takes.sql`** (**NOT run** as of
2026-11-12; until `take_kinds()` names 'place', `Store.placeTakesReady` is
false and the search finds no places, since the shape check would refuse
them). An older binary or the web still DRAWS a place take (pin, link out).
**Needs a new binary** for the plugin.

## A private post wears a lock (2026-11-11)

**Zoe: "if a post is posted on a private circle, include a lock icon on the
post in feed and profile feeds ... or privately to select people ... top
right corner is best".** `privateMarkHtml` (`isPrivatePost`: audience `list`,
or a post in an INVITE-ONLY circle; never My circle, which is most posts)
ends the byline or a profile's date line (`headLockHtml`), after a Take's
stars, in muted ink. **An invite-only circle's post wears it IN PLACE of the
circle's mark** on its "Posted in c/slug" line (`communityTagHtml`, Zoe,
2026-11-13: "use lock instead of circles icon on feed for posts in private
circles. One icon is fine"); the second lock at that line's right and its
`.card-community-line` row are gone. A Frames tile wears it
in its top right corner, a solid white lock with a soft shadow and no pill (`.ptile-private`); a clip's play mark wears the same, and a Frame said in a circle the solid trio (`circleOn`; Zoe: "for frames posted in circles, use the circle trio icon"). **A tile wears ONE mark** (`frameMarkHtml`, Zoe: "private and play icons trump circle icon. only one"): the lock, else the play, else the trio.
**The old "Shared privately" / "Shared with N" line at a card's foot is
gone**: the lock's label holds those words. A circle's own page hides every
lock (`.view--community`), where the bar's c/slug already wears one.

## Drafts: the composer saves as you write (2026-11-11)

**Zoe: "Draft posts and autosave ... I want people to be able to come back to
thoughts or not worry about losing one."** Modelled on Substack (researched
the same day): autosave with no Save button and no question on the way out,
the drafts at the composer's own door, synced across devices. **The
autosave** (`THE AUTOSAVE` in renderPublish, `draftOf`): 700ms after the last
key, tap or pick anywhere (capture listeners on document, so the audience
sheet counts), on the way out (`route()` calls `liveDraft.flush(true)` while
the fields are still on the page) and on a trip to the background
(visibilitychange hidden, pagehide). Only a real change saves, so a draft
opened and left is not re-dated; emptied, it is deleted. Leaving with
something kept toasts **"Saved to drafts."**, the whole of the reassurance.
A share spends it (`liveDraft.spend()`, after the post is out; a refused
share keeps it). **What a draft holds:** the words as they post
(`serializeNote`) and the quill, tags, the ONE live attachment with what is
in it (link, poll choices, plan, song, take and its stars), the audience once
answered, and what began it (a quote, a daily while still today's and
unanswered, a Moment, a circle's card), not Music's own page. **Photos and
clips too** (Zoe, 2026-11-11: "make sure drafts also save images/videos";
they were left out that morning): **a photo is its upload** (it goes up as
it's picked, so the draft keeps `photos: [{ url, dims, tint }]` and it is on
every device; a still still going up as the composer goes is `held` from
`sweepUploads` and written in once it lands; `sweepUploads(true)` spares
what `draftPhotoUrls` names; a reopened one is `makeStill`'s `it.url`, never
uploaded again). **A clip stays on the phone that made it** (`clips: [{ path,
type, start, end }]` and `dev`, the open ping's `tria:device`; never uploaded
before Share): TriaClip `keep` hard links each into `Application
Support/tria-drafts` (never purged, out of backups, out of `clear`'s reach)
and the draft is rewritten naming them there; `prune` drops every file no
draft on the phone names (after sync, a spend, a delete). Another device
opens the words with "This draft's clip is on the phone you started it on."
The app only: the web's and iOS 15 and 16's clips are a File, so their drafts
keep the words. Deleting a draft by hand deletes its photos' files
(`dropDraftFiles`); posting one hands them to the post. **Needs a new
binary** for the clips (`keep`, `prune`); photos are web only. **Reopening** (`pendingDraft`, an id, read
after the outgoing composer flushed) fills the fresh fields before they are
wired (`fillFromDraft`), so every surface wakes holding it; `editorPrefill`
takes the quill explicitly. **Where they are:** the New sheet's last row,
**Drafts**, only while one waits, never a number (`openDrafts`, `ICONS.drafts`,
"sleep on it", a crescent moon and a small star, Zoe's pick of eight in
https://claude.ai/artifact/GRkJ7mKndfmRKv2Ed8gSw5): its mark, its headline or first line, and
"Poll · 3h ago". The x is two taps (Delete pill, then gone, a WARNING tap),
as iOS's swipe to delete. **Kept on the device first** (`tria:drafts:<me>`,
`Store.saveDraft`), **then the account** (`supabase/drafts.sql`, owner only,
**NOT run** as of 2026-11-11; until it runs `Store.draftsReady` is false and
they stay per device): `syncDrafts` merges newest edit wins, `dirty` and
`synced` marks tell an edit not yet up from a draft deleted elsewhere, and a
delete is a tombstone (`tria:drafts-gone:<me>`) until the account takes it.
Synced at boot, on a foreground and as the New sheet opens.

## Pictures are their own files, no renderer (2026-11-06)

**Every picture loads a file of its own; Supabase's image renderer is gone**
(Zoe: "higher res images WITHOUT expensive load times"; it billed per picture,
hit 685% of the Pro quota, and with the spend cap on it stops answering). Don't
bring it back. **A composer photo is three JPEGs made the moment it lands**
(2026-11-07, Zoe: a big photo froze the composer "until things sync and upload
and icloud"): 2048 (the lightbox), `.md.jpg` 1280 (the feed), `.sm.jpg` 640
(small places), marked `-hm` in the name; `sizedSrc` takes the smallest that
covers the drawn width, `fullSrc` the original. In the app they are made
NATIVELY (`TriaPhotoSizes` in TriaPhotosPlugin.swift: ImageIO's thumbnail
read of the file, upright, no metadata, P3 kept, 48MP in ~0.2s off the main
thread; the pickers ask for `.current` so nothing is transcoded first; Take a
photo is a native camera, `TriaPhotos.camera`), and nothing is decoded or
base64'd in the page. The web (and iOS 15 and 16) draws them from the
preview's decoded `<img>` with toBlob (`photoFiles`). **They upload as they're
picked** (`startUpload`, one still at a time, the cover first) and Share waits
only for what's left (`photoUrls`, the bar); a still taken out or a composer
left deletes its files (`sweepUploads`), a refused post's go up again. A
photo still coming down from iCloud holds its place in the post, shimmering
(`rollLoading`, `.cc-slide.is-pending`), and holds Share. `-hd` (640 only) is
the 2026-11-06 scheme, still made for comments', messages' and posters' data
URIs (`smallCopy`). Older uploads and faces are their one original.

## The clip editor (2026-11-06)

**A clip post is up to 30 seconds, stitched from up to ten clips** (15 until the same evening; Zoe:
"vine style editing meets modern reels edits UI ... imovie style bars",
research in the commit). `clipEditor` in app.js replaces the old trim reel:
the preview IS the post (the first clip's shape held to the feed's 4:5, a
Moment's its own shape), two `<video>`s taking turns so a cut is a swap; under
it **the post bar** (one bar per clip, width by length, the selected one ringed
in the reader's `--pill-band`, a dashed + while there is room), and under that
**the trimmer** for the selected clip (its whole source as a filmstrip, the
window in the band with grips in `--pill-ink`, 0.5s least). Tap a bar to pick
and jump, drag along the bars to scrub, hold one (320ms) to lift and reorder.
Split (at the playhead) and Remove sit by the length chip; the x clears it all
(confirming with two or more). **Adding shares the 30s**: a lone first clip
takes up to 30, else each new one takes an equal share and the others give
way pro rata (`makeRoom`), so the + never hides. **In the app the post is a
real cut**: `TriaClipPlugin.swift` (`TriaClip.inspect`, `compose`, `record`,
`clear`) stitches with AVFoundation to H.264 .mp4, each clip covering a canvas
capped at 1920x1080, Rec. 709, 30fps, fast start, progress as `clipProgress`
filling the first quarter of the one upload bar ("Preparing"). Its tmp folder
is TriaPhotos' too, emptied only by `clear` (`paths`, so a fresh pick
survives). **The web, and iOS 15 and 16's file input, keep one clip posted as
its original with its window in the filename** (`clipPostData`'s fallback),
now also when only the end was trimmed (that posted whole before). Every bar
wears the band: the preview's and the feed's progress, the upload, the
lightbox's own scrubber (`wireLightboxClip`, tap to pause, a sound toggle; the
system controls are gone). A Moment's clip loops its window too, with no
progress line (it would read as the story indicator Zoe removed). No sounds,
text or filters: on purpose.

## A song plays its preview (2026-11-06)

**A song row's play disc plays Apple's 30 second preview, a ring in `--heart`
running round it** (Zoe), and the sleeve and words still go to the song
(`.card-song` is a box now: `.card-song-go`, the link, and `.song-play`, the
button). **A Moment's song starts by itself** ("if a user's sound is on"),
from a play disc under the heart on the rail (`.mv-play`). Nothing is stored:
`previewUrl` looks the clip up at play time by the Apple track id in
`song.apple`, else by title and artist (exact match only; a Spotify paste
names no artist, so it has none, nor an album or playlist), kept per device in
`tria:previews`. One clip at a time (`playPreview`, `stopPreview`, stopped by
route(), the viewer's close and slide, and backgrounding). **Every clip is
PLAYBACK audio and plays through the ringer switch, autoplay included** (Zoe:
"I should be able to hear with my ringer off"; `navigator.audioSession.type`,
iOS 16.4, and older WebKit media ignores the switch anyway). Tried and gone
the same day: autoplay as AMBIENT (the switch silenced it) with a native
volume-button watcher to turn it up (`SystemVolumeDidChange`, undocumented).
The play mark is `ICONS.playSoft`, round at every corner (Zoe: "rounded play
icon"). **A Moment's disc wears the sound toggle instead** (Zoe, 2026-11-07:
"use the mute unmute instead of the play button for songs"): `mute` while
stopped, `sound` while it plays, the ring still running round it
(`songPlayHtml`'s `ico`).
**In the app a clip plays NATIVELY, mixable, so iOS shows no Now Playing
player and no Dynamic Island** (Zoe, 2026-11-06: "get rid of dynamic island for
music and ios player"; `TriaSettings.playClip`/`stopClip`, an AVPlayer in
`.playback` with `.mixWithOthers` and `.duckOthers`, a `clipEnded` event).
Web Audio was not enough: iOS makes any app playing NON-MIXABLE audio the Now
Playing app, and WebKit's `'playback'` session is non-mixable; its one mixable
type, `'ambient'`, obeys the ringer switch. The web keeps the paths below.
**Off the app, a clip plays through Web Audio, never an Audio element** (Zoe: "I dont wanna see nor need the ios homescreen player";
`clipBuffer`, `audioCtx`, Apple's clip host answers CORS `*`; before 16.4 the
element stays, since there Web Audio obeys the switch). **Pausing a Moment's
song, or muting its clip, hushes them all** (`preview.hushed`): none starts by itself until the app
comes back from the background; a tap on a disc still plays it.

## The camera roll is how a photo gets in (2026-11-06)

**In the app the composer's photo button is gone: a row under the note is the
way in** (Zoe: "make it easier and seamless to post images", then "replace the
frames icon ... take or choose a photo"; public posts over the last 60 days were
47% photo, 43% note). The row is two quiet discs, **Take a photo** (the system
camera, `capture` on `#c-camera`) and **All photos** (the whole library in a
sheet, clips too, opening with what the post already holds ticked, so Add
hands back the post's whole set: `TriaPhotos.pick`, `TriaLibrarySheet`,
`setLibrary`), then the reader's **recent photos in Apple's own picker set into
the page** (`TriaRoll`, `PHPickerViewController` `.compact` and `.continuous`,
iOS 17). A tap on a recent photo puts it in, a second takes it out. **No photo
permission is ever asked**: both pickers run out of process. A strip of our own
would need the whole library; that was the trade refused, and the cost is that
the thumbnails and checks are Apple's.
**The preview's x is how anything comes out** (`rollMode` in
`wireFrameCapture`: `.media-x` on the photo and on the clip, in the carousel
count's material). Under the roll there is no dropzone, no Add more, no Choose
another and no + or x in the tray, which only picks which photo the preview
shows. Picks are ordinary stills (`rollId` is the asset id, none for a camera
photo), so the carousel and its cap are unchanged (**ten photos since 2026-11-11**, Zoe: "Allow up to 10 carousel slides"; `supabase/carousels-ten.sql`, **NOT run** as of 2026-11-11: until `carousel_max()` answers, `Store.carouselMax` keeps the composer to six, and the order strip shrinks its thumbs to fit ten in one row); a still taken out is
unticked in the row (`rollDeselect`), the first thing in opens the photo
surface and the last out folds it. A photo added from All photos is not ticked
in the row (a picker can be unticked from outside, never ticked); tapped there,
it is marked as the one already in. **A clip** comes from All photos as a file
in tmp, read through `Capacitor.convertFileSrc`, never as base64.
**The row lives INSIDE the web view's scroll view** at the document rect of
`#c-roll-strip` (`.compose-roll` 104px, 140 on a Moment, the strip
`--radius-soft`), so it scrolls with the page; a ResizeObserver on the fields
re-sends the box. It shows while the post could take a photo (not over a link,
poll, plan, song or clip) and the picker stands down under a sheet or the
mention list, since native draws over every web pixel. **The web (Android,
desktop) and iOS 15 and 16 keep the photo button; the iOS app on 17 and up
never draws it** (Zoe: "ios should be cleaner"). `rollLikely` reads the OS off
the web view's user agent so the composer knows as it draws; a first pass
shipped the button with `hidden`, and `.rt-attach`'s `display: inline-flex`
beat the attribute, so it stayed on screen. `wireRoll` in renderPublish,
`stopRoll` in route().

## A link lands ON what it was about (2026-11-05)

**`#/p/<id>?c=<comment>` and `#/chat/<id>?m=<message>` open with that row a
little over the middle of the screen, washed in `--heart` for 2.2s** (Zoe:
"tapping a comment, notification, etc should also scroll to where it is";
`armSeek`/`seekNow`/`washFound`, `.is-found` in app.css). An Updates row for a
comment, a mention in one or a like on yours carries `?c=` (`commentId` on the
event in store.js); a like opens Likes (`?pane=likers`), a yes or maybe Who's
going, a quote the quote (`quoteId`). **A seek belongs to one FRESH history
entry**: a back onto it restores the reader's scroll, and it survives a
repaint of its own entry, so a push that lands before the thread
(arriveAt, primePost) still finds it. The newest message gets no seek (a chat
opens there). The old `?p=` links carry `c` (`seekQuery`). **A reply's quote in
a chat goes to the message it quotes** (`glideTo`), and the post page goes to a
comment you just sent if it landed off screen, as the sheet does. **The push
function points every post push at `#/p/` now** (`postAt`, `commentAt`) and a
message push at its message, so it needs a redeploy (REV 2026-11-05); until
then a comment push opens the post without the seek.

## An update shows what it was about (2026-11-05)

**An Updates row is a 44px face with a mark on its corner, then the words,
then a preview** (Zoe: "a cute beautiful on brand preview on the right side",
"make the pfp's bigger"). The mark (`notifFaceHtml`, `NOTIF_MARK`) is a disc
in `--heart` with its glyph in paper, ringed in the row's own paper
(`--notif-paper`, so an unread row's wash rings it too): a heart for a like,
a bubble for a comment, solid; @, repost, poll, check, calendar, person and
the triad in line at a heavier stroke. It was sized up the same day (Zoe:
"tough to read") until the glyph fills the disc. The preview (`notifThumbHtml`)
is the post's picture: a photo, a Frame's poster with a small play disc, a
song's sleeve at `--radius-art`, a Find's link picture once read; a plan with
no picture is a little calendar page; a circle join shows the circle's face.
**A text post, a poll or a follow shows no preview** (Zoe: "if its just a text
post no preview needed but keep it clean"; a drop cap was drafted and cut).
Friend request rows wear the same 44px face. **Still no count on the tab**:
Zoe asked for Instagram's count morphing into the dot and agreed to keep the
rule when it was pointed out.

## Links are part of the words (2026-10-30)

**A link embeds wherever it is, and Find is still a post type** (Zoe: "I want
every link embedded as much as possible"; Finds were taken out for it the same day,
then back: "lets still use that but with embeds", 2026-10-31). The composer's link
button opens the Link field, which makes a Find (`type: 'find'`, the link in
`posts.url`, the type inferred like any other, its own Finds filter), and its tile
previews under the field. You can also paste a link into what you're writing, on any
post, and that post stays what it is. The Make it a Find nudge stayed gone: a pasted
link already embeds, so it has nothing left to offer. A Find's `url` is read first
(`postLinks`). **A link is a
plain URL in the stored note**, so it is all read off the words as a card is
drawn (`linksIn`, `postLinks`), no migration, and every link anyone ever pasted
wears it. **Every link gets a tile under the post, up to four** (`LINKS_MAX`,
`linkTileHtml`), the tags over them: a circle's card, a Tria post (the quote's
tile) or person, a song's row, a YouTube player, the picture itself, else the
page's own title, words and picture (`.card-page`), else a row naming the domain.
**Apple Music, Spotify and YouTube Music links draw as the Music post's row**
(`songRowHtml`, opened in the reader's own service by `songLink`,
`data-out="system"` so it reaches the app), but the post stays a note, in feeds.
music.youtube.com is a song, not a video. A link that ENDS the words comes out of
them (`noteWithoutTail`); one mid-sentence stays, short and tappable
(`linkAnchorHtml` through `richText`, so comments and messages have live links
too). A comment wears its first link's tile, a message the same. The composer
shows the tile under the box as you paste (`wireLinkPreview`, inert). A circle
carried from its Invite sheet is `pubCarried`, added to the note as Share is
pressed. Tiles are stand-ins filled in a microtask after `cardSig`
(`wireLinkTiles`, `data-tile`) and `keepTiles` carries them over a rebuild.
**Only the app can read a page** (`TriaSettings.pageHead`,
`TriaPageReader` in TriaSettingsPlugin.swift: no server, no secret, no cookies,
stops at `</head>` or 1MB, 10s, never the phone's own network, kept per device in
`tria:links`), **so the website and an older binary draw the domain row.** Reading
happens on each reader's phone, so a linked site sees that phone's IP, as it does
for the tile's picture.

## A YouTube link plays in its card (2026-10-25)

**A link to a YouTube video wears a tile** (Zoe: "embed them so
that thumbnails and everything show"): the song's and the quote's material,
the video's still on top (16:9; a `/shorts/` link 4:5), the Frame clip's glass
play disc, then the video's title and channel (`youTubeTileHtml`,
`wireYouTube`, `.card-yt`). **It is read off the URL at render, nothing is
stored**, so every Find ever posted has it. Title and channel are YouTube's
oEmbed, kept per device (`tria:yt`); a 401/403 there makes the tile a link out
(`data-out="system"`), and a video with no still is dropped back to the plain
Find. The player loads only on a tap, one at a time, and `keepTiles` carries
a live one across a card rebuild. **In the app the player is
`embed/youtube.html` on triaonline.com** (`ytPlayerSrc`): YouTube answers
"Error 153" to an embed with no Referer, and WebKit never sends
`capacitor://localhost` as one. That page is web-only (not bundled), so it
must stay live on the site; the web embeds youtube-nocookie directly.

## A circle can be posted to your circle (2026-10-25)

**A circle's Invite sheet leads with Post to your circle** (Zoe, not "feed": "posted as a
card"), above the friend picker (`openSheet`'s `rowsFirst`). It opens the
composer holding the circle (`pendingCircleShare`), and **any link to a circle
draws as Discover's card for it** (`circleOfLink`, `circleTileHtml`,
`.card-circle`), Join pill and all, read off the URL like the YouTube tile. In the
composer it is the inert card with an x on its top right corner that takes it off
(`wireCarriedCircle`, `.compose-circle`). **The circle a post
carries is never offered as its audience** (Zoe: no sharing a circle with
itself): the audience sheet leaves it off (`except` on `wireAudienceLock`,
`attachedCircle`), and a post already aimed at it falls back to the default
as its card goes on.

## A note is standard; the quill makes it a poem (2026-11-07)

**A Return is a new paragraph by default** (Zoe: "keep it standard and then
lets add a 'p' next to bold and italic ... so people can still make poetry on
tria. thats important"), and a second Return on the empty line is held
(`beforeinput` in `wireRichEditor`), so the field never shows a blank line
that posts as nothing. **The quill after B and I (`ICONS.quill`, a lowercase p
until Zoe swapped it the same day: no app has a standard poem mark, and a p
reads as "paragraph") is the whole note's poem switch** (`.is-poem` on the field, `serializeNote` passes `asLines`): on,
the rule below holds. Nothing stored knows the mode; an edit reopens as a
poem when a paragraph holds a `<br>` (`isPoemNote`). WebKit leaves the first
line as bare words on the root, so the input handler gives it its `<div>`.
**Bullets** sit after the quill: `insertUnorderedList`, stored as `<ul><li>`
(`{ tag: 'ul' }` in `richItems`, `.card-list`, a soft `--muted` dot), read
even when WebKit nests the list in a line's div. A note that opens on a list
leads with an empty `<p>` so older builds still take it for rich (they draw
the list as lines). The push function's `plain()` learned `</li>`, so it
needs a redeploy.

## A poem is paragraphs of lines (2026-10-26)

**A Return is a line, a blank line ends a paragraph** (a poem's stanza), in
the editor (with the quill on, since 2026-11-07), the feed and the story card alike (`richItems`, `noteParas`). A
note stores a stanza as ONE `<p>` with `<br>`s; every Return used to become its
own `<p>` and blank lines were dropped, so a poem's stanzas posted as evenly
spaced lines. The editor reads a block as a line (`asLines`), storage reads it
as a paragraph, so old notes keep their gaps and older builds draw a `<br>` as
a paragraph break. **One spacing scale** ("A note's rhythm" in app.css, mirrored
by `.rich-note` and `FLOW` in storycard.js): 1rem between paragraphs, 1.6rem
over an H1 and 1.35rem over an H2, 0.4rem under a heading, top margins only.
The editor marks a blank line `.is-blank` and draws it at that 1rem. A line
keeps its indent (`.card-note` is pre-wrap). The push function's `plain()`
learned `<br>` too, so it needs a redeploy.

## Repost inherits, quote chooses (2026-10-26)

**The repost sheet is two rows, Repost (or Undo repost) and Quote** (Zoe: "use
the quote post menu to add the audience feature"). A **bare repost wears its
original's audience exactly, EXCEPT a circle's post, which goes OUT to your
friends** (2026-11-10, Zoe: "circle posts should only be repostable OUT of that
feed. Otherwise we get duplicate posts in the same feed"; `bareRepostPlace`,
no membership needed). A quote never goes back into its own circle either (the
audience sheet's `except`, coerced in `createRepost`). Bare reposts already
made inside their own circle are hidden everywhere (`repostInPlace`, in
`posts()` and `myBare`); quotes there have words and stay. A
**quote** has the composer's audience field, ALL of it, whatever the original
was (Zoe: "I should be able to choose the audience on quotes"): Anyone, My
circle, Choose people, any circle you're in. So a quote is how a post goes into
a circle or out of one. The read gate (`can_view_original`) still holds a quote
to the people who can read its original, so over a friends-only or
invite-only-circle post a line under the field says who that is
(`quoteReachHint`: "Only your friends will see it.", "Only people in c/x will
see it."). A quote starts with your friends over a friends-only post or an
invite-only circle's, never in the post's own circle. **Someone else's friends-only post has no
repost glyph** (Zoe, 2026-10-26, `repostable`): it could only reach the author's
own friends, so a private circle is never widened and the glyph would promise
what it can't do. Your own still reposts. The Repost to a circle row and its picker
are gone. The rules are
`supabase/repost-audience.sql` (**NOT run** as of 2026-10-26; it replaces
repost-to-circle.sql, whose REVERTED version the live DB had run). Until it
runs (`Store.repostRulesReady`, a once-a-session ask of
`repost_insert_ok(<public post>, 'list')`) a circle's post has no repost glyph
and a quote's field is fixed to its original's audience. **The push function changed too**
(`canRead`: a quote's push only reaches the original's author when the quote
does, and a mention in a quote only someone who can read both), so it needs a
redeploy. See docs/data.md under reposts.

## Comments and likes are sheets over a feed (2026-10-29)

**On a phone, a feed card's comment glyph raises the thread as a sheet** (Zoe,
a Threads/Instagram comments sheet as the reference: "without people having to
go back and forth between pages"), and **the author's heart raises Likes**
(`openThreadSheet`, `openLikesSheet`). It is `openSheet`, taller and fixed in
height (`.sheet-scrim--thread`), and its composer is THE COMMENT BAR mounted
for the sheet's length (`mountPostBar`'s `thread`), native in the app: the one
overlay `pushPostBar` keeps (`body.thread-live`), taken down in `openSheet`'s
synchronous `onClose`. The list's foot is padded by `--native-postbar-lift`
(app) or `--kb-lift` (web), and `setKbInset` never scrolls the page under it.
**Your own comment has no trash: hold it** (450ms, or a right click) and it
lifts onto a soft fill with Edit and Delete as equal, centred halves under the
row, opening on a grid-rows tween, in place in the sheet AND on the post page
(`wireCommentHold`, delegated once per thread root, Zoe 2026-10-29). The click
that ends a hold is swallowed only in a 350ms window after the lift: iOS often
sends none after a long press, and a flag waiting for it ate the next tap
("I have to press it twice"). **An activity's headcount in a feed raises Who's
going** (the host's Guest list) the same way (`openGoingSheet`), its answers
shared with the page through `goingBodyHtml` and `wireRsvp`, which lights the
tapped answer before the write lands. `openSheet` runs `wire` last and inside a
try, so a throwing sheet can never leave `sheetOpen` stuck and every menu dead. Edit puts
the words in the comment bar under an "Editing your comment" chip
(`postBarEdit`) and the send saves them. Edit is through
`supabase/comment-edit.sql` (**confirmed run** 2026-10-29: anon
`edit_comment` answers its own 28000 "You need to be signed in."); were it
ever missing again, the hold offers Delete alone (`Store.commentEditReady`). Comment hearts are 22px (were
18). The sheet is `min(66dvh, 640px)` tall and keeps the 6px inset every sheet
has. **A tap on a card's headline or words raises the sheet too** (Zoe,
2026-11-04: "tap title or content", `wireComments` clicks the glyph; a link,
mention or the quoted tile keeps its own tap). **A tap anywhere on the panel closes it, the comments themselves included** (Zoe, 2026-11-04 for the empty space, 2026-11-06 for the rows: "tap the background of comments to close the comments too"), except on something with a tap of its own (`SHEET_KEEPS`: a name, a mention, a heart, a photo, a link's tile, a held comment's pills), and not one that only lets go of a held comment; with the keys up the first tap only lowers them. **The post page stays** for Read
more, Updates rows and links; a desktop (wider than 680px, not native) keeps
the glyph a link, so the words lead there.
