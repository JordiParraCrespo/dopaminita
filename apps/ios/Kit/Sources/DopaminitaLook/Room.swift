#if os(iOS)
  import DopaminitaKit
  import SwiftUI

  /// The page with the light of a mood on it, which is what the glass bends.
  public struct Room: View {
    private static let fade: CGFloat = 44

    private let mood: Mood
    private let end: CGFloat?
    @Environment(\.colorScheme) private var scheme

    public init(_ mood: Mood) { (self.mood, end) = (mood, nil) }

    /// Only its top, to lie over what scrolls: that fades into the page before
    /// it reaches a header which has no bar of its own. `end` is from the top of
    /// the screen.
    public init(_ mood: Mood, downTo end: CGFloat) { (self.mood, self.end) = (mood, end) }

    public var body: some View {
      GeometryReader { space in
        if let end {
          page(space.size).mask(alignment: .top) {
            VStack(spacing: 0) {
              Color.black.frame(height: max(end - Self.fade, 0))
              LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom)
                .frame(height: Self.fade)
              Spacer(minLength: 0)
            }
          }
        } else {
          page(space.size)
        }
      }
      .ignoresSafeArea()
      .allowsHitTesting(false)
      .accessibilityHidden(true)
    }

    private func page(_ space: CGSize) -> some View {
      let strength = scheme == .dark ? 0.5 : 0.26
      let size = max(space.width, space.height)
      return ZStack {
        Color.page
        glow(mood.light[0], size: size * 0.9)
          .position(x: space.width * 0.18, y: size * 0.04)
        glow(mood.light[1], size: size * 0.8)
          .position(x: space.width * 0.9, y: size * 0.16)
        glow(mood.light[0], size: size * 0.7)
          .position(x: space.width * 0.8, y: size * 1.02)
      }
      .compositingGroup()
      .animation(.smooth(duration: 1.2), value: mood)
      .overlay { Color.page.opacity(1 - strength) }
    }

    private func glow(_ color: Color, size: CGFloat) -> some View {
      RadialGradient(
        colors: [color, color.opacity(0)], center: .center, startRadius: 0, endRadius: size / 2
      )
      .frame(width: size, height: size)
    }
  }

  /// The sky of the welcome: slow, and still for who asked for less motion.
  public struct Aurora: View {
    @Environment(\.accessibilityReduceMotion) private var hasLessMotion
    @Environment(\.isStill) private var isStill

    public init() {}

    public var body: some View {
      let isPaused = hasLessMotion || isStill
      TimelineView(.animation(minimumInterval: 1 / 30, paused: isPaused)) { context in
        let time = context.date.timeIntervalSinceReferenceDate
        MeshGradient(
          width: 3, height: 3, points: points(at: time),
          colors: [
            Color(hex: 0x101423), Color(hex: 0x2A3A8F), Color(hex: 0x151A33),
            Color(hex: 0x6A35A8), Color(hex: 0xE0679A), Color(hex: 0x3B4FC4),
            Color(hex: 0x121213), Color(hex: 0x3A1F4D), Color(hex: 0x121213),
          ])
      }
      .ignoresSafeArea()
      .accessibilityHidden(true)
    }

    private func points(at time: TimeInterval) -> [SIMD2<Float>] {
      func sway(_ speed: Double, _ reach: Double) -> Float { Float(sin(time * speed) * reach) }
      return [
        [0, 0], [0.5 + sway(0.21, 0.12), 0], [1, 0],
        [0, 0.42 + sway(0.17, 0.1)], [0.5 + sway(0.13, 0.16), 0.38 + sway(0.19, 0.08)],
        [1, 0.46 + sway(0.23, 0.1)],
        [0, 1], [0.5 + sway(0.11, 0.14), 1], [1, 1],
      ]
    }
  }
#endif
