#if os(iOS)
  import DopaminitaKit
  import SwiftUI

  extension Color {
    public init(hex: UInt32) {
      self.init(
        red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255,
        blue: Double(hex & 0xFF) / 255)
    }

    /// One colour for the light theme and one for the dark.
    public init(light: UInt32, dark: UInt32) {
      self.init(
        uiColor: UIColor { traits in
          UIColor(Color(hex: traits.userInterfaceStyle == .dark ? dark : light))
        })
    }

    /// The page behind everything.
    public static let page = Color(light: 0xFFFFFF, dark: 0x121213)
    /// What Dopaminita says, and every card.
    public static let card = Color(light: 0xF3F3F5, dark: 0x232325)
    /// What the owner says, and the one thing to press.
    public static let own = Color(hex: 0x2F6FE4)
    /// The same blue for words and symbols, where a dark page would swallow it.
    public static let ownInk = Color(light: 0x1669E3, dark: 0x4A95FA)
    /// What goes well, what goes wrong and what the key is for, in words. iOS
    /// makes its green, red and yellow for symbols: as letters on a light card
    /// they can hardly be read. These are the web's, where a test measures them.
    public static let goodInk = Color(light: 0x007538, dark: 0x43C67F)
    public static let badInk = Color(light: 0xC2232F, dark: 0xFF7A7E)
    public static let keyInk = Color(light: 0x975500, dark: 0xF0AD4B)
    /// The plush.
    public static let plush = Color(hex: 0xF27BA5)
    /// The key.
    public static let key = Color(hex: 0xF2A922)
    /// Behind a plush, in both themes.
    public static let stage = Color.black
  }

  extension View {
    /// The one thing to press: what it says is white, so its colour is the same
    /// in both themes.
    public func prominent(_ color: Color = .own) -> some View {
      buttonStyle(.glassProminent).tint(color)
    }
  }

  extension Mood {
    /// The light of the room: what the glass has to bend.
    public var light: [Color] {
      switch self {
      case .guarding, .asleep, .idle: [Color(hex: 0x3A5BD9), Color(hex: 0x7A3FB8)]
      case .ask, .wait: [Color(hex: 0xB04FD0), Color(hex: 0xF27BA5)]
      case .open: [Color(hex: 0xF2A922), Color(hex: 0xF27BA5)]
      case .no: [Color(hex: 0xE5484D), Color(hex: 0x7A3FB8)]
      }
    }
  }
#endif
