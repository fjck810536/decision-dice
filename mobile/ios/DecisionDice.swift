import SwiftUI
import WebKit

@main
struct DecisionDice: App {
    var body: some Scene {
        WindowGroup {
            PlayerView().background(Color.black).preferredColorScheme(.dark)
        }
    }
}

struct PlayerView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        let page = WKWebView(frame: .zero, configuration: config)
        page.navigationDelegate = context.coordinator
        page.isOpaque = false
        page.backgroundColor = .black
        page.scrollView.backgroundColor = .black
        page.scrollView.bounces = false
        page.scrollView.contentInsetAdjustmentBehavior = .never
        page.allowsBackForwardNavigationGestures = false
        context.coordinator.load(page)
        return page
    }

    func updateUIView(_ page: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate {
        private let file = Bundle.main.url(forResource: "index", withExtension: "html")!
        func load(_ page: WKWebView) {
            page.loadFileURL(file, allowingReadAccessTo: file)
        }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.request.url == file ? .allow : .cancel)
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            load(webView)
        }
    }
}
