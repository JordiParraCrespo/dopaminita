#if os(iOS)
  import DopaminitaKit
  import Foundation

  /// The names this build goes by, which its `Info.plist` has from `project.yml`.
  public enum Build {
    /// What the app and its extensions share their memory under.
    public static let group = value("DopaminitaGroup")
    public static let api = URL(string: value("DopaminitaAPI"))!
    /// The web app, where the guardians' pages and the papers are.
    public static let web = URL(string: value("DopaminitaWeb"))!
    public static let version =
      Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""

    private static func value(_ key: String) -> String {
      guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String, !value.isEmpty
      else { fatalError("\(key) is missing from the Info.plist of \(Bundle.main.bundlePath)") }
      return value
    }
  }

  /// The app group's own defaults: each thing is written whole, so that the app
  /// and an extension that write at once do not undo each other.
  public struct GroupShelf: Shelf, @unchecked Sendable {
    private let defaults: UserDefaults

    public init(group: String = Build.group) {
      guard let defaults = UserDefaults(suiteName: group) else {
        fatalError("There is no app group \(group)")
      }
      self.defaults = defaults
    }

    public func read(_ name: String) -> Data? { defaults.data(forKey: name) }

    public func write(_ name: String, _ data: Data?) {
      if let data { defaults.set(data, forKey: name) } else { defaults.removeObject(forKey: name) }
    }
  }
#endif
