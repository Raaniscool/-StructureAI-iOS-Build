import SwiftUI
import WebKit

struct ContentView: View {
    var body: some View {
        WildLandsWebView()
            .background(Color(red: 0.07, green: 0.11, blue: 0.08))
            .ignoresSafeArea()
    }
}

private struct WildLandsWebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.07, green: 0.11, blue: 0.08, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.scrollView.bounces = false
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsBackForwardNavigationGestures = false

        if let gameURL = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "WildLands") {
            webView.loadFileURL(gameURL, allowingReadAccessTo: gameURL.deletingLastPathComponent())
        } else {
            webView.loadHTMLString("<html><body style='background:#18251d;color:#fff;font-family:sans-serif;padding:32px'><h2>Wild Lands could not load.</h2><p>The bundled game files are missing.</p></body></html>", baseURL: nil)
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
