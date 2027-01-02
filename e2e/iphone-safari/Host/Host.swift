import SwiftUI
import WebKit

/// TEMPORARY: tests of Safari need an app to belong to. It shows a page inside
/// of itself when it is given one, as other apps do with a link in a message.
@main
struct Host: App {
  private let inside = ProcessInfo.processInfo.environment["INSIDE"].flatMap { URL(string: $0) }

  var body: some Scene {
    WindowGroup {
      if let inside { Page(url: inside) } else { Text("Host") }
    }
  }
}

private struct Page: UIViewRepresentable {
  let url: URL

  func makeUIView(context: Context) -> WKWebView {
    let view = WKWebView()
    view.load(URLRequest(url: url))
    return view
  }

  func updateUIView(_ view: WKWebView, context: Context) {}
}
