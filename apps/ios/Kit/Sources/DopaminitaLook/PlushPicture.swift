#if os(iOS)
  import DopaminitaKit
  import ImageIO
  import SwiftUI
  import WidgetKit

  /// The pictures of `packages/mascots`, which ship as they are.
  enum PlushFile {
    /// The app carries the whole folder, and its extensions a few files of it.
    static func url(_ who: String, _ picture: String) -> URL? {
      Bundle.main.url(
        forResource: picture, withExtension: "webp", subdirectory: "assets/\(who)")
        ?? Bundle.main.url(forResource: picture, withExtension: "webp")
    }

    static func image(_ who: String, _ picture: String) -> UIImage? {
      url(who, picture).flatMap { UIImage(contentsOfFile: $0.path(percentEncoded: false)) }
    }

    /// Read at the size it is shown: an extension has little memory, and iOS
    /// draws no picture in the Dynamic Island that is larger than its place.
    static func thumbnail(_ who: String, _ picture: String, size: CGFloat, scale: CGFloat)
      -> UIImage?
    {
      guard let url = url(who, picture),
        let source = CGImageSourceCreateWithURL(url as CFURL, nil)
      else { return nil }
      let options =
        [
          kCGImageSourceCreateThumbnailFromImageAlways: true,
          kCGImageSourceThumbnailMaxPixelSize: Int((size * scale).rounded()),
        ] as CFDictionary
      return CGImageSourceCreateThumbnailAtIndex(source, 0, options)
        .map { UIImage(cgImage: $0, scale: scale, orientation: .up) }
    }
  }

  /// Dopaminita, not moving: for the widgets and the shield.
  public struct DopaminitaStill: View {
    private let mood: Mood
    private let size: CGFloat
    @Environment(\.displayScale) private var scale

    public init(_ mood: Mood, size: CGFloat) { (self.mood, self.size) = (mood, size) }

    public var body: some View {
      if let image = Self.picture(mood, size: size, scale: scale) {
        Image(uiImage: image)
          .resizable()
          // A Home Screen that is all glass would otherwise paint it one colour.
          .widgetAccentedRenderingMode(.fullColor)
          .scaledToFit()
          .frame(width: size, height: size)
          .accessibilityHidden(true)
      }
    }

    /// For the page over a locked app, which iOS asks for off the main thread.
    nonisolated public static func picture(_ mood: Mood, size: CGFloat, scale: CGFloat)
      -> UIImage?
    {
      PlushFile.thumbnail("dopaminita", "\(mood.rawValue)-still", size: size, scale: scale)
    }
  }

  /// The head of a guardian, in a circle.
  public struct PlushFace: View {
    private let plush: Plush
    private let size: CGFloat

    public init(_ plush: Plush, size: CGFloat = 40) {
      self.plush = plush
      self.size = size
    }

    public var body: some View {
      // A plush this version has never heard of looks like the first one.
      let image =
        PlushFile.image(plush.rawValue, "face") ?? PlushFile.image(Plush.all[0].rawValue, "face")
      Image(uiImage: image ?? UIImage())
        .resizable()
        .scaledToFit()
        .frame(width: size, height: size)
        .background(Color.stage)
        .clipShape(.circle)
        .accessibilityHidden(true)
    }
  }
#endif
