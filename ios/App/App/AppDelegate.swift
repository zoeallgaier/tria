import UIKit
import BackgroundTasks
import Capacitor
import UserNotifications

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Apple's rule is that this delegate is set before launch finishes, and
        // Capacitor's is set when the bridge is built, which under UIScene is
        // after it. See TriaLaunchTap.
        UNUserNotificationCenter.current().delegate = TriaLaunchTap.shared
        // Has to be registered before launch finishes too.
        TriaRefresh.register()
        return true
    }

    /* The six empty lifecycle stubs Xcode's template ships (willResignActive,
       didEnterBackground, willEnterForeground, didBecomeActive, willTerminate)
       are gone. They did nothing: Capacitor listens for the equivalent
       UIApplication notifications on NotificationCenter rather than through this
       delegate, and Tria's own foreground re-pull runs off the webview's
       visibilitychange. They are also the exact methods UIScene stops calling,
       so deleting them removes the only part of this file that would have
       quietly become dead on adoption. What stays here is what genuinely belongs
       to the APP rather than to a scene: the two APNs forwards below. */

    // APNs hands its answer to the app delegate and nowhere else. The Capacitor
    // push plugin listens on NotificationCenter for these two names, so without
    // these forwards it never learns the device token: `register()` resolves
    // happily, the `registration` event never fires, and push is silently dead —
    // no error, no log, just a switch in the profile that turns on and does
    // nothing. Everything the web gets from `pushManager.subscribe()` arrives
    // through this method instead.
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

/// Background App Refresh, just a little of it (Zoe, 2026-12-29).
///
/// Asked for each time the app goes away, an hour out at the soonest; iOS picks
/// the real moment, by how often the app is opened. The work is the page's own
/// (`triaRefreshBehind` in app.js), so there is one way to load the world. If iOS
/// has let the web view go there is nothing to call, and the next launch paints
/// the kept world and catches up as ever. Off in Settings, or force-quit, it
/// never runs. The identifier is also in Info.plist, and the two must match.
enum TriaRefresh {
    private static let id = "com.triaonline.tria.refresh"
    private static let soonest: TimeInterval = 60 * 60

    static func register() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: id, using: .main, launchHandler: run)
    }

    static func schedule() {
        let request = BGAppRefreshTaskRequest(identifier: id)
        request.earliestBeginDate = Date(timeIntervalSinceNow: soonest)
        // Throws on the simulator and with the setting off. Neither matters.
        try? BGTaskScheduler.shared.submit(request)
    }

    private static func run(_ task: BGTask) {
        schedule()
        var done = false
        let finish = { (ok: Bool) in
            guard !done else { return }
            done = true
            task.setTaskCompleted(success: ok)
        }
        task.expirationHandler = { DispatchQueue.main.async { finish(false) } }
        let page = UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.windows }
            .joined()
            .compactMap { $0.rootViewController as? CAPBridgeViewController }
            .first?.webView
        guard let page else { return finish(true) }
        page.callAsyncJavaScript("return !!(await window.triaRefreshBehind?.())",
                                 arguments: [:], in: nil, in: .page) { result in
            if case .success = result { finish(true) } else { finish(false) }
        }
    }
}

/// Holds the notification that launched the app until the bridge can take it.
///
/// A tap on a closed app is answered once, to whoever is the notification
/// center's delegate at that moment. Capacitor's `NotificationRouter` only takes
/// that seat as the bridge is built, inside the scene's view controller, so this
/// sits in it from launch. If the tap comes first it is kept here, and
/// `TriaViewController.capacitorDidLoad` replays it into the router, whose plugin
/// retains the event until app.js listens. If the bridge comes first the router
/// has the seat and this never hears about it, so a tap lands exactly once.
final class TriaLaunchTap: NSObject, UNUserNotificationCenterDelegate {
    static let shared = TriaLaunchTap()
    private var held: UNNotificationResponse?

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        held = response
        completionHandler()
    }

    func replay(into router: NotificationRouter) {
        guard let response = held else { return }
        held = nil
        router.userNotificationCenter(.current(), didReceive: response) {}
    }
}

/* ── UIScene ─────────────────────────────────────────────────────────────────
   Adopted because the newer SDKs require it: an app still built on the
   "the app IS its one window" model gets a console warning today and, per that
   warning, will FAIL TO LAUNCH once Apple enforces it. Nothing to do with what
   Tria shows — it is about the app being able to be asked for a second window
   (iPad side-by-side, Stage Manager, the folding phones), even though Tria says
   no to that: UIApplicationSupportsMultipleScenes is false.

   This class is EMPTY ON PURPOSE and that is the safe version, not a stub to
   fill in later. Info.plist's scene configuration names `Main` as the scene's
   storyboard, so UIKit builds the window, instantiates the storyboard's initial
   view controller (TriaViewController) and assigns it to `window` itself. The
   classic way to get a black screen here is to implement
   `scene(_:willConnectTo:)` and not do the window setup UIKit was already doing.
   So: don't add one unless something actually needs it.

   It also lives in AppDelegate.swift rather than in a SceneDelegate.swift of its
   own. The Xcode project lists its source files individually (objectVersion 60,
   no filesystem-synchronized group), so a NEW file has to be registered in
   project.pbxproj by hand — and a Swift file that exists on disk but is missing
   from the target compiles to nothing, which would surface as
   `UISceneDelegateClassName` naming a class that isn't there, i.e. a launch
   failure with no build error. A class in a file already in the target cannot
   fail that way. Swift class names are module-scoped, so
   `$(PRODUCT_MODULE_NAME).SceneDelegate` resolves to App.SceneDelegate wherever
   it is declared.

   What did NOT move: the two APNs forwards above. A device token belongs to the
   APP, not to a window, and UIApplicationDelegate is still where APNs delivers
   it. Both `open url` and `continue userActivity` above are dead code: under
   UIScene, UIKit hands a URL or an activity to the SCENE, never to the app
   delegate.

   UNIVERSAL LINKS land here (2026-10-24). The associated-domains entitlement
   went in on 2026-09-22 and this class stayed empty, so a scanned profile code
   or a tapped triaonline.com/u/… link opened Tria and went nowhere: iOS
   delivered the link to these two methods and nothing was listening. Both now
   pass it to Capacitor's proxy, which keeps it as `lastURL` and posts
   `.capacitorOpenUniversalLink`; TriaSettingsPlugin carries it to app.js,
   which routes it. A cold launch brings it in `willConnectTo`, a running app in
   `continue`. Neither touches the window, so the storyboard still builds it. */
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        connectionOptions.userActivities.forEach(forward)
    }

    func sceneDidEnterBackground(_ scene: UIScene) { TriaRefresh.schedule() }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        forward(userActivity)
    }

    private func forward(_ activity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: activity, restorationHandler: { _ in })
    }
}
