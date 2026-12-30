import UIKit
import Capacitor

/// Capacitor's own bridge controller with two of its defaults turned back on.
///
/// `CAPBridgeViewController.prepareWebView` hard-sets both of these and exposes
/// no config key for either, so a `capacitor.config.json` entry can't reach
/// them — the only seam is a subclass, which is the whole reason this file
/// exists. `Main.storyboard` names it as the scene's `customClass`; if that ever
/// gets reset to `CAPBridgeViewController`, both features below go silent with
/// nothing in the log to say so.
class TriaViewController: CAPBridgeViewController {

    /// A plugin that lives in the app target rather than in a node module has to
    /// be handed to the bridge by name — Capacitor only auto-discovers the ones
    /// listed in `capacitor.config.json`'s `packageClassList`, which the CLI
    /// generates from `package.json` and would overwrite on the next
    /// `ios-sync.sh`. `capacitorDidLoad` is the documented seam for exactly
    /// this, and it runs before the web view loads, so `TriaSettings` is
    /// callable by the time app.js can ask for it.
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(TriaSettingsPlugin())
        // 1.4's native chrome, registered the same way and for the same reason.
        // Note what it costs: `verify-plugins.sh` reads `packageClassList` and
        // so cannot see either of these. A plugin that fails to compile in is
        // the missing-push failure again — no build error, no crash, one line in
        // the device log at the moment somebody taps — except this time the
        // thing that is missing is the app's navigation. That is why app.js
        // treats the CSS chrome as the default and only switches over once this
        // plugin has actually answered; see docs/native-chrome.md.
        bridge?.registerPluginInstance(TriaChromePlugin())
        // Sign in with Apple and the browser sheet the other providers go
        // through. Same seam, same invisibility to verify-plugins.sh, and a
        // gentler failure than the two above: if it doesn't compile in, the two
        // buttons on the gate reject and say so on the screen, where the email
        // form is still sitting right underneath them. See TriaAuthPlugin.swift.
        bridge?.registerPluginInstance(TriaAuthPlugin())
        /* Save image and Share to Instagram, and this line was MISSING until
           2026-09-23 while TriaSharePlugin.swift sat there compiling perfectly.
           The class was in the binary; the bridge had simply never been told
           about it, so `Capacitor.isPluginAvailable('TriaShare')` answered
           false and the two rows that depend on it degraded exactly as they are
           written to: Instagram hid itself, and Save image fell through to the
           browser's download path, which in a webview writes nothing anywhere
           and then says it saved. Nothing failed loudly. Nothing ever does
           here, which is the whole point of the paragraph above and of
           verify-plugins.sh, and neither of them covers a plugin nobody
           registered. */
        bridge?.registerPluginInstance(TriaSharePlugin())
        // A sticker charm's sheet (TriaStickerPlugin.swift). Missing, the
        // picker's New sticker tile falls back to the web's file picker.
        bridge?.registerPluginInstance(TriaStickerPlugin())
        // The composer's camera roll (TriaPhotosPlugin.swift). Missing, or on
        // iOS 15 and 16, the row never shows and the photo button is the way in.
        bridge?.registerPluginInstance(TriaPhotosPlugin())
        // The clip editor's cut, filmstrip and camera (TriaClipPlugin.swift).
        // Missing, the editor is the web's: one clip, posted as its original.
        bridge?.registerPluginInstance(TriaClipPlugin())
        // A Take on a place (TriaPlacesPlugin.swift): Apple Maps' search, the
        // tile's little map and the place card. Missing, the composer finds no
        // places and a place Take links out to maps.apple.com.
        bridge?.registerPluginInstance(TriaPlacesPlugin())
        // A tap that launched the app, if it beat the bridge here. See TriaLaunchTap.
        if let router = bridge?.notificationRouter { TriaLaunchTap.shared.replay(into: router) }
    }

    /// `--bg` from `css/tokens.css`, in the one form CSS can't reach: light
    /// `#edeef0`, dark `#0e1012`. A `UIColor` built from a trait closure
    /// re-resolves itself when the system scheme flips, so this needs no
    /// `traitCollectionDidChange` and can't drift out of step with the
    /// stylesheet's `prefers-color-scheme`. If the token ever changes, change it
    /// here too — these two literals are the copy.
    ///
    /// THE PAPER WEARS A COLOUR (2026-11-08): app.js tints `--bg` toward the
    /// reader's colour (or the profile's on screen) and sends the two hexes
    /// here (`TriaSettings.setPaper`); the reader's own is kept in
    /// UserDefaults so the next launch opens on it before the page paints.
    /// Nil is the neutral below. Read when a view takes its colour, so
    /// `repaper()` reassigns every surface that holds it.
    static let neutralPaper = UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0.055, green: 0.063, blue: 0.071, alpha: 1)  // #0e1012
            : UIColor(red: 0.929, green: 0.933, blue: 0.941, alpha: 1)  // #edeef0
    }
    static let paperKey = "tria.paper"
    static var paperHex: [String: String]? =
        UserDefaults.standard.dictionary(forKey: paperKey) as? [String: String]
    static var paper: UIColor {
        guard let hex = paperHex,
              let lt = hex["lt"].flatMap(colour), let dk = hex["dk"].flatMap(colour) else { return neutralPaper }
        return UIColor { $0.userInterfaceStyle == .dark ? dk : lt }
    }
    private static func colour(_ raw: String) -> UIColor? {
        let hex = raw.hasPrefix("#") ? String(raw.dropFirst()) : raw
        guard hex.count == 6, let v = UInt32(hex, radix: 16) else { return nil }
        return UIColor(red: CGFloat((v >> 16) & 0xff) / 255, green: CGFloat((v >> 8) & 0xff) / 255,
                       blue: CGFloat(v & 0xff) / 255, alpha: 1)
    }

    /// Lay the current paper on the three surfaces that show it (see viewDidLoad).
    /// `animated` eases it on the page's own clock (`--dur-move`, `--ease-soft`
    /// in tokens.css), so what shows past the page's edge moves with the page.
    func repaper(animated: Bool = false) {
        let paper = Self.paper
        let lay = { [weak self] in
            guard let self else { return }
            self.view.backgroundColor = paper
            self.webView?.backgroundColor = paper
            self.webView?.scrollView.backgroundColor = paper
            self.strips.forEach { $0.backgroundColor = paper }
        }
        guard animated, !UIAccessibility.isReduceMotionEnabled else { return lay() }
        UIViewPropertyAnimator(duration: 0.36, controlPoint1: CGPoint(x: 0.4, y: 0),
                               controlPoint2: CGPoint(x: 0.2, y: 1), animations: lay).startAnimation()
    }

    override func viewDidLoad() {
        // super creates the web view and applies Capacitor's defaults. Both
        // lines below are corrections to those defaults, so they have to run
        // after it, not before.
        super.viewDidLoad()

        // The rubber band IS Tria's pull-to-refresh. Capacitor sets
        // `bounces = false` to make a wrapped site feel less like a page, but
        // the ptr module in app.js reads the overscroll directly — a negative
        // window.scrollY is the pull, and with the bounce off that reading never
        // arrives, so the five-dot indicator could not appear no matter what the
        // web layer did. `alwaysBounceVertical` matters as much as `bounces`: a
        // short page (an empty feed, a quiet Updates) has nothing to scroll, and
        // without it the gesture is dead on exactly the screens where a refresh
        // is the thing you most want to try.
        webView?.scrollView.bounces = true
        webView?.scrollView.alwaysBounceVertical = true

        // No scroll indicator on the page (Zoe, 2026-10-22). It's chrome that
        // says where you are in an infinite list, and Tria isn't trying to be
        // one; it also slid over the refresh glow's edge. Panels that scroll
        // inside the page are hidden in CSS, under html[data-shell="installed"].
        webView?.scrollView.showsVerticalScrollIndicator = false
        webView?.scrollView.showsHorizontalScrollIndicator = false

        // Swipe from the left edge to go back, the way every other iOS app
        // works. Tria's routes are hash changes, which WebKit keeps in the
        // web view's own back-forward list, so the gesture drives `hashchange`
        // and the router picks it up unmodified — no bridge call, no JS gesture
        // handler competing with the scroll.
        webView?.allowsBackForwardNavigationGestures = true

        // BUT NEVER ON A TAB (Zoe, 2026-11-06: Profile swiped "back" to
        // Discover). A tab is a root, not a pushed page, so the history behind
        // it is just the last tab you were on, and sideways between tabs is
        // TriaPager's. The flag itself must stay ON everywhere: WebKit only
        // records a page's back-swipe snapshot while it is on, so switching it
        // off on the tabs (d72b312) left no picture of the tab, and swiping back
        // to it from a pushed page showed white. Instead an edge recognizer of
        // our own claims both edges on a tab (`TriaEdgeClaim`), and WebKit's
        // swipes wait for it to fail. It does nothing and runs alongside the
        // pager, so a drag from the edge still pages between tabs.
        for edge in [UIRectEdge.left, .right] {
            let claim = TriaEdgeClaim(target: nil, action: nil)
            claim.edges = edge
            claim.delegate = self
            webView?.addGestureRecognizer(claim)
        }

        // Swipe in from the left edge for the sidebar, on My Circle and Discover
        // (2026-11-01 on My Circle's right edge; the left, and Discover too,
        // since 2026-11-05). Native, because the web view's own back swipe holds
        // that edge whenever there is back history, and on a tab the edge must
        // never read as back. See the delegate at the foot.
        sideEdge.addTarget(self, action: #selector(sideEdgeSwiped))
        sideEdge.edges = .left
        sideEdge.delegate = self
        webView?.addGestureRecognizer(sideEdge)

        // What you see UNDER the page when the bounce above turns the rubber
        // band back on. The document's own fill stops at the end of the
        // document, so the overscroll gap is painted by the scroll view, and
        // `prepareWebView` fills it with `UIColor.systemBackground` when the
        // config names no colour — pure #ffffff or pure #000000, neither of
        // which is a colour Tria uses anywhere. So every pull opened a hard
        // white (or black) seam above a page of cool paper, which read as the
        // app coming apart rather than as a gesture. `backgroundColor` in
        // `capacitor.config.json` is a single static hex with no light/dark
        // form, so it can only ever be wrong in one scheme — hence the dynamic
        // colour above, set here rather than there.
        //
        // All three surfaces, because which one shows depends on state the
        // subclass shouldn't have to predict: the scroll view fills the
        // overscroll gap, the web view shows through wherever the document
        // isn't opaque, and the controller's own view is what's on screen
        // before the first paint and during a rotation.
        repaper()

        routeWatch = webView?.observe(\.url) { [weak self] _, _ in
            DispatchQueue.main.async { self?.clearSides() }
        }
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        clearSides()
    }

    /// THE PAGE STOPS AT THE SIDE STRIP. On an iPhone Duo the clock, the camera
    /// and the tab bar stand in a column down one side, and the web view runs
    /// under it. This narrows the page's own viewport to what is left, so every
    /// feed, fixed bar, sheet and `vw` is laid out beside the column and no
    /// stylesheet has to know it is there. Both sides are zero on every other
    /// iPhone held upright.
    private func clearSides() {
        guard #available(iOS 26.0, *), let webView else { return }
        // Mini City runs edge to edge, under the clock and the camera (Zoe,
        // 2026-12-29: "remove the white/black bar on the side"). The page still
        // gets the real safe area, and the game keeps its own bar clear with it.
        let safe = bleeds ? .zero : view.safeAreaInsets
        let sides = UIEdgeInsets(top: 0, left: safe.left, bottom: 0, right: safe.right)
        if webView.obscuredContentInsets != sides { webView.obscuredContentInsets = sides }
        let size = view.bounds.size
        for (strip, x, width) in [(strips[0], 0, safe.left), (strips[1], size.width - safe.right, safe.right)] {
            strip.frame = CGRect(x: x, y: 0, width: width, height: size.height)
            strip.isHidden = width <= 0
            if strip.superview == nil { view.insertSubview(strip, aboveSubview: webView.scrollView) }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        clearSides()
    }

    /// A page whose picture is the whole screen: no column beside it. Read off the
    /// route, which `routeWatch` hears change.
    private var bleeds: Bool { route == "/games/triacity" }
    private var routeWatch: NSKeyValueObservation?

    /// The paper beside the page, left and right, so it runs edge to edge.
    private let strips = [TriaSideStrip(), TriaSideStrip()]

    /// What the web has over the page (a sheet's dim, a photo's black), carried
    /// on across the strip. Nil is nothing. Sent with `setChrome`.
    func veilSides(_ colour: UIColor?) { strips.forEach { $0.veil(colour) } }

    fileprivate let sideEdge = UIScreenEdgePanGestureRecognizer()

    /// The route off the web view's URL: `/`, `/discover`, `/c/dnd`.
    fileprivate var route: String {
        let fragment = webView?.url?.fragment ?? ""
        return fragment.split(separator: "?", omittingEmptySubsequences: false).first.map(String.init) ?? ""
    }

    fileprivate var onMyCircle: Bool { route.isEmpty || route == "/" }

    private static let tabRoots: Set<String> = ["", "/", "/discover", "/updates", "/profile"]
    fileprivate var onTab: Bool { Self.tabRoots.contains(route) }
    /// A minigame (`#/games/cyberdefense`) fills the screen and is played with
    /// drags, a piece carried in from the pad among them, so its edges are the
    /// game's: a swipe that began at the edge must never walk out of a run (in
    /// two, that ends it for the partner too). The game's own back is the way out.
    fileprivate var inGame: Bool { route.hasPrefix("/games/") }

    @objc private func sideEdgeSwiped(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard gesture.state == .began else { return }
        webView?.evaluateJavaScript("window.triaOpenSide?.()", completionHandler: nil)
    }
}

extension TriaViewController: UIGestureRecognizerDelegate {
    /// My Circle only, read off the route: `#/` (or no hash on a first load).
    /// Discover left the sidebar on 2026-11-06 (its filter leads instead).
    /// Everywhere else the edge stays the web view's back swipe. Begun here, it
    /// owns the edge: back never runs under it.
    func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
        if let claim = gestureRecognizer as? TriaEdgeClaim {
            // My Circle's left edge is the sidebar's, which already holds it.
            return inGame || (onTab && !(claim.edges == .left && onMyCircle))
        }
        return onMyCircle
    }

    /// The web view's own edge swipes wait for these to fail, so on a tab the
    /// sidebar or the claim has the edge, and off the tabs back is untouched.
    /// The sidebar keeps its older, wider rule; a claim holds back WebKit's
    /// edge swipes only, never the pager or the scroll.
    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                           shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
        guard other.view === webView else { return false }
        guard gestureRecognizer is TriaEdgeClaim else { return true }
        return other is UIScreenEdgePanGestureRecognizer
            && other !== sideEdge && !(other is TriaEdgeClaim)
    }

    /// A claim is only there to be recognised; it lets the pager run with it.
    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                           shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
        gestureRecognizer is TriaEdgeClaim || other is TriaEdgeClaim
    }
}

/// The column beside the page on an iPhone Duo. See `clearSides`.
///
/// WebKit lays a flat fill of its own there, which is white whatever the paper
/// is, and adds it whenever it likes, so who is on top is said by `zPosition`
/// and not by order: that fill at 0, this over it, every bar over this.
final class TriaSideStrip: UIView {
    static let chromeZ: CGFloat = 2
    private let cover = UIView()

    init() {
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        isHidden = true
        layer.zPosition = 1
        backgroundColor = TriaViewController.paper
        cover.alpha = 0
        cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        addSubview(cover)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    /// On the sheets' own 0.22s, so the two dim as one.
    func veil(_ colour: UIColor?) {
        if let colour { cover.backgroundColor = colour }
        UIView.animate(withDuration: 0.22, delay: 0, options: [.beginFromCurrentState, .curveEaseOut]) {
            self.cover.alpha = colour == nil ? 0 : 1
        }
    }
}

/// Holds a screen edge on a tab so WebKit's back and forward swipes never run
/// there (see `viewDidLoad`). It has no action. `TriaPager` doesn't wait on it.
final class TriaEdgeClaim: UIScreenEdgePanGestureRecognizer {}
