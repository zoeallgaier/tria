import WebKit

final class GameBridge: NSObject {
    private enum Message: String, CaseIterable {
        case haptic, sfx, best, ready
    }

    var onReady: () -> Void
    private weak var webView: WKWebView?
    private var haptics: Haptics?
    private let sound = Sound()
    private let contentController = WKUserContentController()

    init(onReady: @escaping () -> Void) {
        self.onReady = onReady
    }

    func makeContentController() -> WKUserContentController {
        let proxy = WeakMessageHandler(self)
        for message in Message.allCases {
            contentController.add(proxy, name: message.rawValue)
        }
        return contentController
    }

    func attach(_ webView: WKWebView) {
        self.webView = webView
        haptics = Haptics(view: webView)
        load()
    }

    func detach() {
        contentController.removeAllScriptMessageHandlers()
        contentController.removeAllUserScripts()
    }

    func suspend() {
        webView?.evaluateJavaScript("window.appSuspend?.()")
        sound.pause()
    }

    private func load() {
        guard let webView, let page = Bundle.main.url(forResource: "index", withExtension: "html") else { return }
        contentController.removeAllUserScripts()
        contentController.addUserScript(WKUserScript(
            source: "window.native = Object.freeze({ best: \(ScoreStore.best) });",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
        webView.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    fileprivate func receive(_ message: WKScriptMessage) {
        switch Message(rawValue: message.name) {
        case .haptic:
            if let kind = message.body as? String {
                haptics?.play(kind)
            }
        case .sfx:
            sound.play(message.body)
        case .best:
            if let waves = message.body as? Int {
                ScoreStore.record(waves)
            }
        case .ready:
            onReady()
        case nil:
            break
        }
    }
}

extension GameBridge: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        navigationAction.request.url?.isFileURL == true ? .allow : .cancel
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        load()
    }
}

private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: GameBridge?

    init(_ target: GameBridge) {
        self.target = target
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.receive(message)
    }
}
