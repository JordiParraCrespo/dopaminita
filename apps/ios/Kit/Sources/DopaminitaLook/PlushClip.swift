#if os(iOS)
  import DopaminitaKit
  import ImageIO
  import SwiftUI

  /// A plush that moves, or its still for who asked for less motion.
  public struct PlushClip: View {
    private let who: String
    private let clip: String
    private let size: CGFloat
    @Environment(\.accessibilityReduceMotion) private var hasLessMotion
    @Environment(\.isStill) private var isStill
    @Environment(\.displayScale) private var scale
    @State private var shown: Frames?

    public init(_ mood: Mood, size: CGFloat) {
      (who, clip, self.size) = ("dopaminita", mood.rawValue, size)
    }

    public init(_ plush: Plush, gives: Bool = false, size: CGFloat) {
      (who, clip, self.size) = (plush.rawValue, gives ? "give" : "idle", size)
    }

    private var moves: Bool { !hasLessMotion && !isStill }

    private var key: Frames.Key {
      Frames.Key(who: who, clip: clip, pixels: Int((size * scale).rounded()))
    }

    public var body: some View {
      Group {
        if let shown, moves {
          TimelineView(.animation(minimumInterval: 1 / Frames.perSecond)) { context in
            Image(decorative: shown.at(context.date), scale: scale).resizable()
          }
        } else if let still = PlushFile.image(who, "\(clip)-still") {
          Image(uiImage: still).resizable()
        }
      }
      .scaledToFit()
      .frame(width: size, height: size)
      .accessibilityHidden(true)
      .task(id: key) {
        // The one before stays until this one is ready: nothing blinks.
        if moves, let frames = await Frames.load(key) { shown = frames }
      }
    }
  }

  /// The pictures of a clip, already at the size they are shown.
  final class Frames: @unchecked Sendable {
    struct Key: Hashable, Sendable {
      var who: String
      var clip: String
      var pixels: Int
    }

    /// As `packages/mascots` renders them.
    static let perSecond: Double = 12

    private let images: [CGImage]

    private init?(_ key: Key) {
      guard let url = PlushFile.url(key.who, key.clip),
        let source = CGImageSourceCreateWithURL(url as CFURL, nil)
      else { return nil }
      let options =
        [
          kCGImageSourceCreateThumbnailFromImageAlways: true,
          kCGImageSourceShouldCacheImmediately: true,
          kCGImageSourceThumbnailMaxPixelSize: key.pixels,
        ] as CFDictionary
      images = (0..<CGImageSourceGetCount(source)).compactMap {
        CGImageSourceCreateThumbnailAtIndex(source, $0, options)
      }
      if images.isEmpty { return nil }
    }

    func at(_ date: Date) -> CGImage {
      let frame = Int(date.timeIntervalSinceReferenceDate * Self.perSecond)
      return images[frame % images.count]
    }

    /// The last few, and none once iOS wants the memory back.
    private nonisolated(unsafe) static let cache = {
      let cache = NSCache<NSString, Frames>()
      cache.countLimit = 4
      return cache
    }()

    @concurrent
    static func load(_ key: Key) async -> Frames? {
      let name = "\(key.who)/\(key.clip)/\(key.pixels)" as NSString
      if let frames = cache.object(forKey: name) { return frames }
      guard let frames = Frames(key) else { return nil }
      cache.setObject(frames, forKey: name)
      return frames
    }
  }
#endif
