import SwiftUI
import WebKit

struct GameView: UIViewRepresentable {
    var isActive: Bool
    var onReady: () -> Void

    func makeCoordinator() -> GameBridge {
        GameBridge(onReady: onReady)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.preferences.isTextInteractionEnabled = false
        configuration.dataDetectorTypes = []
        configuration.userContentController = context.coordinator.makeContentController()

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(resource: .ink)
        webView.allowsLinkPreview = false
        webView.allowsBackForwardNavigationGestures = false
        webView.navigationDelegate = context.coordinator

        let scrollView = webView.scrollView
        scrollView.backgroundColor = UIColor(resource: .ink)
        scrollView.isScrollEnabled = false
        scrollView.bounces = false
        scrollView.contentInsetAdjustmentBehavior = .never
        scrollView.minimumZoomScale = 1
        scrollView.maximumZoomScale = 1

        #if DEBUG
        webView.isInspectable = true
        #endif

        context.coordinator.attach(webView)
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        context.coordinator.onReady = onReady
        if !isActive {
            context.coordinator.suspend()
        }
    }

    static func dismantleUIView(_ webView: WKWebView, coordinator: GameBridge) {
        coordinator.detach()
    }
}
