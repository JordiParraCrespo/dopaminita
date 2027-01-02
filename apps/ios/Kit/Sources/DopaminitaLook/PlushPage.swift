#if os(iOS)
  import SwiftUI

  /// A big plush and the words under it, which it makes room for: on a small
  /// iPhone with large text it shrinks, and what then still does not fit can
  /// be scrolled to. Nothing is cut short.
  public struct PlushPage<Content: View>: View {
    private let size: CGFloat
    private let content: (CGFloat) -> Content

    public init(_ size: CGFloat, @ViewBuilder content: @escaping (CGFloat) -> Content) {
      self.size = size
      self.content = content
    }

    public var body: some View {
      ViewThatFits(in: .vertical) {
        content(size)
        content(size * 0.7)
        content(size * 0.45)
        ScrollView { content(size * 0.45) }
      }
    }
  }
#endif
