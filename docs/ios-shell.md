# The iOS shell

Tria is an **iOS app**. `ios/` is a **Capacitor 8** wrapper whose webview loads a
**bundled copy** of the same HTML/CSS/JS the repo root holds — `ios-sync.sh`
mirrors them into `www/` (gitignored; Capacitor rejects a `webDir` of `"."`,
which is the only reason that folder exists) and runs `cap sync`.

Bundled, not `server.url` pointing at a live site: a thin wrapper around a URL is
the clearest reading of guideline 4.2 "repackaged website", and it shows a blank
screen on a bad network, which review does test. The cost is the one named in
[shipping.md](shipping.md) — **the `?v=` self-updater is a no-op in the app**, so
a change reaches a phone only through a new build.

`TriaViewController` is a `CAPBridgeViewController` subclass because
`prepareWebView` hard-sets things `capacitor.config.json` cannot reach: it turns
the scroll bounce back on (the rubber band **is** pull-to-refresh), turns on
`allowsBackForwardNavigationGestures`, paints all three surfaces with a dynamic
`--bg` so an overscroll doesn't open a white seam, and registers app-target
plugins from `capacitorDidLoad`. `Main.storyboard` names it as the scene's
`customClass`; if that is ever reset to `CAPBridgeViewController`, every one of
those goes silent with nothing in the log.

**Tria now runs in three shells, and code that asks "am I installed?" has to name
all three.** There are **two** predicates in app.js and they answer different
questions. `nativeShell()` is "am I the App Store build?" — Capacitor injects its
bridge before any app JS runs, so `window.Capacitor.toNative` is the tell, no UA
sniffing. `installedShell()` is the broader "am I installed rather than a browser
tab?", and it has to OR all three dialects together, because **each shell answers
in exactly one of them**: the native app has the bridge, an iOS home-screen PWA
has `navigator.standalone`, every other installed PWA reports `display-mode:
standalone`. Asking only one is therefore always a bug in the other two, and it
shipped twice — `.statusbar-scrim` was gated on `@media (display-mode:
standalone)` (dead in the App Store build, which reports `browser`), and
`nudgeNav()` bailed on `!navigator.standalone`, naming the shell the WebKit
layer-drop was *found* in rather than the engine that has it. WKWebView is the
same engine, so the native app carried the bug with the rescue switched off.

**CSS must never re-derive this** — `display-mode` is the one dialect the native
app doesn't speak. `installedShell()` stamps `html[data-shell="installed"|
"browser"]` once at boot and stylesheets read the attribute. It exists because the native app has **neither** `navigator.standalone`
(Safari-only) **nor** `display-mode: standalone` (Capacitor's webview reports
plain `browser`), so the signed-out gate read it as a browser and opened the App
Store build on *"Add Tria to your home screen — Tria lives on the web, so there's
nothing to download."* Nonsense to someone holding the download, and a 4.2/3.1.1
rejection. The same predicate hides the About install fold. Any future "you're in
a browser" branch has to consult it.

**Haptics speak to the bridge directly** (`haptic()` → `hapticTap` /
`hapticEvent`). `@capacitor/haptics`' tidy `registerPlugin` wrapper is an ES
module and Tria has no build step, so app.js calls
`Capacitor.toNative('Haptics', …)` instead — identical wire format, fire and
forget, no promise per tap. Three rules: **only an act that changed the SHARED
WORLD** gets one — a like, a vote, an RSVP, a comment, a repost, a published
post — never an act that only changed what you are LOOKING at, the **one
exception** being a danger row in `openSheet`, which is a warning *about* what's
coming (and, Zoe 2026-10-31, a tab re-tap, whose tap IS the refresh, and since
2026-11-13 moving round Explore circles, below); LIGHT is for something
that stays on screen and MEDIUM for something that lands in the real world, the
same split as `canSocial` vs `canJoin`; and they are **not** gated on
prefers-reduced-motion, unlike the sparkles — a haptic isn't motion, iOS has its
own system switch that `UIFeedbackGenerator` obeys before we hear about it, and
someone who turned the animations down has lost their tap confirmation, so the
buzz is worth more to them. Silence must stay a correct outcome: on web, on
desktop, with haptics off, nothing may depend on one firing.

**That rule narrowed in 1.3, and the reason is the bridge rather than taste.**
It used to be "anything that lands on the screen", which put a buzz on all three
disclosure panels (comments, who-liked, who's-going) and on the filter dial. All
four are gone. On the web `haptic()` is `navigator.vibrate` or nothing at all, so
the cost was invisible for a year; in the App Store build every call is a round
trip through the Capacitor bridge, and **the bridge has no short-circuit for a
fire-and-forget call.** `cap.toNative` correctly sends `callbackId: '-1'` when no
callback is passed, but `HapticsPlugin.impact` calls `call.resolve()`
unconditionally, which reaches `CapacitorBridge.toJs`, which schedules
`webView.evaluateJavaScript(…)` **on the main thread** to deliver a result that
`-1` means nobody is listening for. Every buzz therefore enters the JS context on
the same thread running the scroll and the CSS animation. A panel opening is
exactly a stretch of moving frames, and it was paying that toll to say "yes, the
thing you tapped opened" — which the thing opening had already said. The device
log is the tell: `To Native -> Haptics impact -1` followed by `TO JS undefined`.

**The one exception is the reaction fan's tick** (2026-09-25, Zoe's call):
`hapticTick` (`selectionChanged`, bracketed by `selectionStart` when the fan
opens, which calls `prepare()` so the first tick isn't late, and `selectionEnd`
when it closes) fires each time the finger reaches a new mark. A fan with no
words has only that to say which mark is under the thumb. It is a handful of
calls per hold, and the fan only ever fades (no blur, no transform), so the
frames those calls cross are the compositor's rather than the main thread's. On the web the bookends do nothing and
a tick is the usual 8ms `vibrate`.

**The second exception is Explore circles' field** (2026-11-13, Zoe: "add soft
tria-esque haptics for navigating the circles page"): moving round it has a feel
of its own (`hapticNav` in app.js, `navFeel` in TriaSettingsPlugin.swift, patterns
in `TriaFeel`), though nothing in the shared world changed. Rise as a circle
lifts or a double tap zooms in, settle as one is put back or a double tap zooms
out, catch as the sheet's pull up arms Open, stop as a pinch meets either end of
the zoom, and a quiet fold or unfold tick per circle under a pinch, at most one
a frame and 60ms apart (`PATTER_MS`). A drag (and its coast) ticks a soft
`pass` detent each time a new circle comes into the band's middle, `PASS_MS`
apart, like a crown's (Zoe, the same day: "maybe when swiping to navigate around
too"; it had none at first, a pan being a scroll). A ripple taps nothing: a
`ping` did from 2026-11-13 to 2026-11-17, and went (Zoe: "remove") because a
buzz no one caused breaks causality. Plain taps since 2026-11-17 are
`TriaSettings.tap` on kept, prepared generators, primed on touch-down. **It
pays no bridge toll because `navFeel` never resolves** (`CAPPluginReturnNone`):
the bridge saves no call that isn't `keepAlive`, so an unanswered call is just
let go, and with no `toJs` there is no `evaluateJavaScript` on the main thread.
That is what makes a patter under a pinch affordable where the 1.3 rule refused
a panel's single buzz. `wake` starts the engine as a finger lands on a circle,
the sheet or a pinch, so a lift's rise isn't late. A put-away's settle waits
out the event (a `setTimeout` 0), because a tap on another circle round the
sheet closes the old one before lifting the new, and that should be one rise.
Join, Invite and the roster close the sheet quietly (`hush`). An older binary
gets the LIGHT taps the lift and the catch always had, and nothing else; the
web the same through `vibrate`.

**Putting them back was tried on 2026-08-27 and reverted the same day.** The
argument was that the tween's first beat gives the finger nothing, so the tap
reads as dropped — plausible, and not what was actually wrong. It went in while
chasing a report of the app FREEZING on that exact interaction, which makes
three fresh bridge calls on the suspect gesture the worst thing to be holding
while bisecting. The real cause was the card signature (see **A disclosure is not content** in [data.md](data.md)). If the buzz is ever re-argued, re-argue it against a panel
that opens cleanly.

Two related facts worth having. The `⚡️` log spam itself is **debug-only** —
`CAPInstanceDescriptor.m` defaults `loggingBehavior` to `Debug` and
`capacitor.config.json` doesn't override it — so an Xcode build is measurably
slower than what ships, and in that build the bridge *also* replaces
`window.console`, making every `console.log` its own message to native. **Compare
against a Release build before chasing a performance report.** And
`Haptics.swift` allocates a fresh `UIImpactFeedbackGenerator` per call with no
`prepare()`, so the Taptic Engine spins up on demand — which is why a buzz can
feel late against the finger. That one is the plugin's code, not ours.

**Outbound links need a plugin, because a WKWebView will not open a window.**
`window.open` returns null and a `target="_blank"` anchor is completely inert —
it doesn't navigate, doesn't hand off to Safari, does nothing. That silently
killed the primary action of three post types (a Find's title and note link, an
activity's map pin) and made the Privacy Policy link on the signup form a dead
tap. Two fixes, and they're different: internal hash routes just **drop
`target="_blank"`** (a new tab was only ever a second copy of the app), while
external `http(s)` links are intercepted by a delegated capture-phase click
handler and handed to **@capacitor/browser**, which presents
SFSafariViewController *over* Tria with a Done button. Tria is not "running in
Safari" — it stays underneath, and the reader lands back on the same card. Any
new outbound link inherits this for free; a new *internal* one must not carry
`target="_blank"`.

**There is a second way out, and one link asks for it.** SFSafariViewController
deliberately does **not** follow a universal link into the app that owns the
domain — it stays on the web page, which is right for reading and wrong for a
link whose whole job is to hand you to another app. The listening rail's songs
are exactly that: `music.apple.com` belongs to Apple Music, `open.spotify.com`
to Spotify and `music.youtube.com` to YouTube Music, and through the sheet you
always get the web player. So an anchor may carry **`data-out="system"`**, which routes it to
`TriaSettings.openExternal` (`UIApplication.shared.open`) instead — the app when
it's installed, the web player when it isn't. The handler falls back to the
sheet if the plugin predates the method, so an older binary still opens the link
somewhere. **The default stays the sheet**; `data-out="system"` is for links
that name an app, not a preference to sprinkle on outbound links generally.

Worth stating because it comes up: **iOS has no "default music app."** Default
browser and default mail are real settings with real APIs; music is not one, and
nothing can ask which app someone prefers. The universal link *is* the
mechanism — whoever owns the domain gets the tap.

Which puts the choice on us, because **a song's link belongs to whoever set it**
and search can only find Apple's copy without a key. So `musicApps` asks
`canOpenURL` about `spotify://` and `youtubemusic://`, and the web picks the
link at the reading end (`songLink` in app.js): the wanted service's exact link
if the song carries one, otherwise a **search URL in that service**, which still
lands in the right app, one row short of the right track. Spotify wins when both
are installed. Having installed one is a better signal than a modal
interrupting the tap, so **nobody is asked** — the picker on the profile editor
(`Open songs in`, per-device in `localStorage`, never in the users table) exists
only for the cases the guess gets wrong. A pasted **playlist** is the one
exception to all of this: it exists only in the service it was made in, so it
opens there for everybody.

Two traps in that one call. `canOpenURL` answers **false for any scheme not in
`LSApplicationQueriesSchemes`**, whatever is installed, so the Info.plist entry
is load-bearing rather than boilerplate — and it fails *safe*, since a missing
entry just means "not installed", which is the old behaviour. (`youtubemusic` is
the scheme of `com.google.ios.youtubemusic`, the bundle music.youtube.com's
apple-app-site-association names; added 2026-09-10 and not yet confirmed on a
phone with the app.) And **Apple Music is deliberately not queried**: it ships
preinstalled, so its presence would tell us nothing about anybody. The absence
of the other two is the whole signal.

A third trap, for whoever tests this next: **the simulator cannot answer this
question**. Neither app can be installed there, so `canOpenURL` returns false and
Automatic resolves to Apple Music every time, which looks exactly like a working
build and exactly like a broken one. Spotify verified on a real phone
(2026-09-03).

**Push is two transports behind one switch, because a WKWebView has no Push
API.** Not a degraded one — absent. `PushManager` is undefined, `Notification` is
undefined, and a worker can't be registered from a custom scheme, so the entire
web push path is unreachable in the App Store build. Nothing errored when that
shipped: `Store.pushSupported()` answered false and every piece of push UI
correctly hid itself, which is why push simply *wasn't there* in the app rather
than broken in it. The app registers with **APNs** instead
(@capacitor/push-notifications), and the split lives entirely in store.js — the
pre-prompt card, the profile toggle, the Edge Function's fan-out and the
`push_subscriptions` table are all shared.

Only the ADDRESS differs, and **the address is the platform column**: an APNs row
is `endpoint = 'apns:<hex token>'` with empty keys, which is the whole reason iOS
push needed **no migration**. The sender branches on that prefix; RLS, uniqueness
and the per-user index all still mean what they meant.

**And the plugin has to actually BE in the binary, which is a different fact from
being in `package.json`.** Capacitor resolves `packageClassList` through the
Objective-C runtime when the bridge starts, so a class that was never compiled is
simply not found, and the whole symptom is one line in the device log at the
moment somebody taps: `Error loading plugin PushNotifications for call. Check
that the pluginId is correct`. Nothing fails at build time. That is what was
wrong for three weeks. `CapacitorPushNotifications` was added to CapApp-SPM's
`Package.swift` on 2026-07-29; the Swift package graph cached in DerivedData was
a day older, Xcode never re-planned it, and so the target was never compiled — no
`PushNotificationsPlugin.o`, no `CapacitorPushNotifications.build` intermediate,
no class in the app. Browser and Haptics were added before that cache froze and
linked fine, which is why push was the only casualty and why every layer below it
read clean under inspection: the AppDelegate forwards, the entitlement, the
`apns:` row and the JS were all correct the entire time, and none of them were
ever reached. **1.0 and 1.1 both shipped without the push plugin in them.**

The fix is deleting DerivedData. The reason nobody has to *remember* that is
`ios/App/verify-plugins.sh`, a build phase on the App target that `nm`s the
linked binary for every class in `packageClassList` and fails the build naming
the one that isn't there. It reads the generated
`ios/App/App/capacitor.config.json`, so it covers every plugin the CLI knows
about, present and future, and it costs one `nm` per build. If it ever fires, the
answer is DerivedData, not the Swift. Two notes for anyone editing it: user
script sandboxing is **on** in both configurations, so anything it reads has to
be declared in the phase's `inputPaths`, and a Debug build keeps its Swift in
`App.debug.dylib` rather than in `App`, so both get scanned.

**When you do clear DerivedData, clear only this project's folder.** There are at
least three Xcode projects called `App` on this machine — this one, one under
`The Archive`, one under `_Personal/Tria` — so their DerivedData folders differ
only by hash and `rm -rf DerivedData/App-*` takes all three. Read
`<folder>/info.plist`'s `WorkspacePath` to tell them apart; the failure message
prints the right path for you.

Four things about it are load-bearing:

- **`AppDelegate` must forward the two APNs callbacks** to
  `.capacitorDidRegisterForRemoteNotifications` /
  `…DidFailToRegister…`. APNs hands its answer to the app delegate and nowhere
  else, and the plugin only listens on NotificationCenter — without the forwards
  `register()` resolves happily, the `registration` event never fires, and the
  toggle turns on and does nothing. This is the failure with *no* symptom.
- **Never read `Notification.permission` in app.js** — it throws in the app. All
  three shells go through `Store.pushPermission()`, which returns the same three
  words from a cache primed at boot (there is no synchronous read of
  `UNUserNotificationCenter`, and the push UI renders synchronously).
- **Tokens rotate** (restore from backup, reinstall), and a stale one fails
  silently — Apple says Unregistered to the *server*, the phone says nothing. So
  `Store.pushResume()` re-registers on every launch and drops the old row.
- **Sandbox vs production is not in the token.** A build installed from Xcode
  registers with APNs sandbox, TestFlight and the App Store with production, both
  off the same `aps-environment: development` line in `App.entitlements` (codesign
  rewrites it at distribution signing). The sender tries production and retries
  sandbox on `BadDeviceToken` rather than making anyone pick.

**The permission prompt is ONE SHOT per install, and that is a dead end the app
has to carry a door for.** `UNUserNotificationCenter.requestAuthorization` shows
its alert exactly once ever; after it's been answered, either way,
`requestPermissions` resolves instantly with **no UI at all**. So a reader who
tapped "Don't Allow" once — or who switched Tria off under Settings later — lands
in a state where the profile's Notifications switch cannot do the thing it names:
no prompt appears, the switch stays off, and iOS will never ask again. That's the
same class of bug as the inert `target="_blank"` link, and it reads to the user as
"notifications are broken" rather than "notifications are denied". Diagnosing it
from the code is a trap, because **every layer tests clean**: the bridge, the
plugin, the AppDelegate forwards and the `registration` event all work, and
`enablePush` correctly returns `blocked: true`. The old copy then named a place
("you can turn them on in your settings") the app was able to open but wasn't
offering to.

So `blocked` now opens a sheet with a route in it, via **`TriaSettings`**, Tria's
own Swift plugin (`TriaSettingsPlugin.swift` →
`UIApplication.open(openSettingsURLString)`), reached by
`Store.openAppSettings()`. Three things about it: it **must** be native —
`location.href = 'app-settings:'` is completely inert in the webview (measured;
Capacitor's navigation delegate hands off `http(s)` and leaves other schemes
alone) and @capacitor/browser is SFSafariViewController, which takes web URLs
only. It lives in the **app target**, so it is registered by hand from
`TriaViewController.capacitorDidLoad` — `packageClassList` in
`capacitor.config.json` is CLI-generated from `package.json` and `ios-sync.sh`
would overwrite an entry added there. And it's **native-only on purpose**: a
browser's permission is re-askable from site settings the reader already knows,
so on the web the words are still the whole answer.

It has **three methods** now. Two are the same call twice: `openSettings` and
`openExternal` (above) are both `UIApplication.shared.open`, which is the honest
description of what this plugin is — the hand-offs a webview cannot make for
itself. `musicApps` is the third and the odd one, a `canOpenURL` rather than an
`open`: it asks a question instead of handing something over, and it lives here
because it is about the same hand-off (which app should get the link) rather
than because it fits the name. A method added here needs no registration change;
only a new *class* would need a hand-written entry in `capacitorDidLoad`.

**`TriaSharePlugin` is the fourth such class, and it went eight days
unregistered** (found 2026-09-23). The file compiled, the class was in the
binary — `nm` finds it — and nobody had added the one line to
`capacitorDidLoad`, so the bridge had never heard of it. Nothing failed:
`Capacitor.isPluginAvailable('TriaShare')` answered false, and the two rows that
depend on it degraded exactly as they are written to. Share to Instagram hid
itself, which looks identical to Instagram not being installed. Save image fell
through to the browser's download path, which in a webview writes nothing
anywhere, and then said "Card saved."

**This is the missing-push failure with a different cause and the same shape,
and `verify-plugins.sh` cannot catch either half of it**: that script reads
`packageClassList`, which app-target plugins are deliberately not in. What it
proves is that a class made it into the binary; what went wrong here is a class
that made it into the binary and was never handed over. The check for that is
this list of four in `capacitorDidLoad`, so a new plugin's second step is the
same sentence as its first: **write the class, register the class.** How it was
finally found is worth copying — the app was run in the simulator with a probe
that printed `Capacitor.PluginHeaders` on screen. The plugin that is missing is
the one not in that list.

**`TriaAuthPlugin` is the third such class** (2026-09-22), registered the same
way and invisible to `verify-plugins.sh` for the same reason. Two methods:
`appleSignIn` raises the system's Sign in with Apple sheet and hands the webview
an identity token, and `webAuth` runs any other provider's page in
`ASWebAuthenticationSession` and hands back the callback URL. Google is the only
caller of the second one.

Apple is native and Google is not, and the split is not taste. The browser flow
carries Apple perfectly well — it is a Supabase provider like any other — and on
a phone it is a web sheet asking for an Apple ID password on a device already
signed in to one, which is the friction Sign in with Apple exists to remove and
which review has refused. It is also **the only place Apple ever says the
person's name**: not in the identity token, not on the second authorisation,
once, to the native credential. That name is what the handle screen offers as a
display name, so if it isn't read there it is gone.

Google gets no native path because an SDK would buy nothing. **Supabase is the
OAuth client, not this app**, so Google never sees `tria://` and needs to know
nothing about this bundle; `package.json` gains no dependency.

Three things it needs that no other plugin here does, and each fails silently
without them. The **`com.apple.developer.applesignin` entitlement**, which only
works if the App ID itself has the capability in the developer portal —
automatic signing puts it in the profile and cannot put it on the App ID, so the
build succeeds, the button appears, and the tap does nothing. A
**`CFBundleURLTypes` entry for `tria`** in `Info.plist`, or iOS routes the
callback to nobody and the browser sheet sits open forever. And the **raw nonce
must not be the one Apple gets**: Apple signs the SHA-256 of it into the token
and Supabase re-hashes what the client sends, so the plugin hashes for Apple and
returns the raw string to JS. Sending the same one to both fails with a message
about the nonce that reads like the nonce is missing.

The owner-side half of all this is `supabase/OAUTH-SETUP.md`, and **none of it
has been done yet.**

Both `enablePush` callers also wrap the round trip in `try/finally`. The switch
disables itself while it waits, and a **throw** (the Supabase write at the end is
a bare network call that can reject) would skip the re-enable and leave the switch
dead for the life of the modal with no toast either — a control that does nothing,
forever, from one unlucky tap, which is indistinguishable from the denied state
above.

Deliberately kept: **no badge.** `aps` carries no `badge`, and
`presentationOptions` is `["banner", "sound"]` — the omission of `"badge"` from
that list is the load-bearing part, so don't "complete" it. Updates has no count
on the nav and no dot on the tab — it tells you nothing until you choose to look
— and a number on the app icon is that badge by another route. What the two
words that ARE there buy is the foreground case: the list was unset until 1.2,
which the plugin reads as "present nothing", so a notification arriving while
Tria was open was delivered silently and only discoverable by going to look for
it. A banner is not ambient pressure the way a badge is — it says something just
happened and then it leaves.
See `supabase/PUSH-SETUP.md` for the .p8 and the secrets, which only Zoe can do.

**Tria adopts UIScene, as of 2026-08-27, and it had to.** Building against the
iOS 26 SDK logs *"UIScene life cycle is now required when building with the
latest SDKs. Apps that don't adopt will fail to launch."* Tria was on the old
`@UIApplicationMain` + `UIMainStoryboardFile` model, which is exactly what that
warning is aimed at — and Capacitor 8 does not help here, there is no
`UIWindowScene` or `UISceneDelegate` anywhere in its Swift, so adoption is
entirely on our side.

What it cost was small, because both of the delegate methods UIScene takes away
were **already dead**: `application(_:open:)` needs a `CFBundleURLTypes` (Tria
registers none) and `application(_:continue:)` needs an associated-domains
entitlement (Tria has only `aps-environment`). So nothing that ever ran stopped
running. `Info.plist` gains a `UIApplicationSceneManifest` naming
`$(PRODUCT_MODULE_NAME).SceneDelegate` and `Main`, and loses
`UIMainStoryboardFile`; the six empty lifecycle stubs Xcode's template shipped
are deleted, since those are precisely the methods a scene app stops calling.

Three things about it are load-bearing:

- **`SceneDelegate` is EMPTY, and that is the correct version.** The manifest
  names `Main` as the scene's storyboard, so UIKit builds the window,
  instantiates the initial view controller (`TriaViewController`) and assigns it
  to `window` on its own. The classic way to get a black screen is to implement
  `scene(_:willConnectTo:)` and not redo the setup UIKit was already doing. Don't
  add one speculatively.
- **It lives in `AppDelegate.swift`, not a file of its own.** The project lists
  its sources individually (`objectVersion = 60`, no filesystem-synchronized
  group), so a new file must be registered in `project.pbxproj` by hand — and a
  Swift file present on disk but absent from the target compiles to nothing,
  which surfaces as `UISceneDelegateClassName` naming a class that isn't there:
  a launch failure with no build error, the same shape as the missing push
  plugin. A class in a file already in the target cannot fail that way. Swift
  class names are module-scoped, so the manifest resolves it wherever it sits.
- **The APNs forwards did NOT move.** A device token belongs to the app, not to
  a window, and `UIApplicationDelegate` is still where APNs delivers it.

Verified end to end rather than reasoned: `BUILD SUCCEEDED` against
iPhoneSimulator26.5, `nm` finds `_$s3App13SceneDelegateC…` in the binary, the
built Info.plist reads `App.SceneDelegate` (variable expanded, matching the
symbol), and the app launches on an iPhone 17 Pro simulator through the splash
to a rendered feed.

**The app icon is an Icon Composer file, and the build setting has to name it.**
`ASSETCATALOG_COMPILER_APPICON_NAME = TriaAppIcon`, not `AppIcon` — the
`AppIcon.appiconset` held Xcode's default blue placeholder, and while that
setting pointed at it, the icon that would have shipped was the template. Apple
rejects the stock Xcode icon, and it's the one thing nobody proofreads because
everyone assumes the designer's icon is the icon. Check `CFBundlePrimaryIcon` in
the built Info.plist, not the Xcode sidebar. The appiconset now carries the
wordmark tile too (2026-09-17), so the fallback nobody looks at is at least
Tria's; the setting is still what makes the real icon ship.

**The LAUNCH SCREEN is the boot splash, held still.** `LaunchScreen.storyboard`
aspect-fills the `Splash` imageset, and that was Capacitor's blue mark on white
until 2026-09-17 — a foreign logo on a flash nobody reviews, because it is gone
by the time the screenshot is taken. It is now the same wordmark on the same
paper, sized so the mark lands at the HTML splash's own `28vw` once iOS crops
the square to the screen (13% of 2732; see `gen-icons` in
[design.md](design.md)), and it ships a **dark** variant so a dark-mode launch
doesn't open on a white page. The handoff is then invisible: native paints the
band at rest, the web view's own splash starts its turn from the same stop.

A **simulator run is a separate gate from the headless boot pass** and catches
what it can't — the install-tutorial bug was a clean Chromium boot and a clean
`BUILD SUCCEEDED`. Build, install, launch, screenshot. The simulator has no
haptic hardware, so a bridge call can only be verified as *resolving*, not as
felt; do that by probing from the gitignored `www/` copy (never the source), and
regenerate with `ios-sync.sh` after.

**No button may be left dead by a dropped connection.** Every control that waits
on the network disables itself so a second tap can't double-submit, and every one
of them has to hand the control BACK on *every* path — including a rejected
promise, which is the common case on a phone (a dropped connection, an app sent
to the background mid-upload). Half of them had a `try/finally` and half returned
the button only on a *refusal*, so a **throw** sailed past the restore and left
the control disabled for the life of the view, with nothing on screen to say why.
Fifteen sites; the worst was the composer, stuck reading "Sharing…" with the
whole post still in the form. The fix is deliberately the small one — a
`.catch(() => null)` on the await and an unconditional re-enable, not a wrapper
every caller has to be bent to fit — because a rejected write and a refused one
mean the same thing to the person tapping. The audit is a grep: every
`disabled = true` that has an `await` under it needs a `.catch` or a `finally`
AND a hand-back.

**The heart is the ONE reaction that paints before it asks**, and the reason is
worth knowing before copying it. A like is private, so the count belongs to the
post's author and there is nothing of *yours* to recompute — the whole visible
change is one class on one button, needing no cache and no rebuild. So it flips,
buzzes and sparkles on the frame after the finger lifts, and puts itself back if
the write is refused. It is also deliberately **not** `disabled` while it waits.
The RSVP, the poll and the repost all redraw from the cache, so none of them can
do this without the store moving first — and making the store move first is the
optimistic-write layer that was built, measured, and **reverted** for being more
machinery than the problem was worth. Don't rebuild it without a measurement from
a real device.

**The rating pop up is Apple's** (2027-01-02, Zoe: "add a pop up asking people
to review on the app store"). `reviewSoon` in app.js, run as every page lands,
calls `TriaSettings.askReview` (StoreKit's `requestReview`), because guideline
5.6.1 refuses a home made one. It asks 2.5s after a page lands within three
minutes of sharing a post, only of an account two weeks old with five posts,
once in 120 days a device (`tria:review-asked`), and never over a sheet, a
Moment, a game or a field. iOS decides whether it really shows: three times a
year at most, **never in TestFlight, always in a build run from Xcode**, and it
never says which, so there is nothing to thank anybody for. **Needs a new
binary**; an older one never answers and nothing is kept.
