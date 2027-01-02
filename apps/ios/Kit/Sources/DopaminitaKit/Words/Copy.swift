import Foundation

/// The app's words: the same ones the web app and the extension have.
///
/// `scripts/resources.mjs` picks them from `packages/translations` by looking
/// for the keys `copy` is called with, so one that a language lacks never gets here.
public struct Copy: Sendable {
  public enum Language: String, CaseIterable, Codable, Sendable {
    case en, es
  }

  public let language: Language
  public let locale: Locale
  private let words: [String: String]

  public init(_ language: Language) {
    self.language = language
    // The phone's region says how a date is written, and the language with which words.
    locale = Self.locale(language, region: Locale.current.region?.identifier)
    words = Self.words(language)
  }

  /// The language iOS chose for the app among those it speaks.
  public static func preferred(among languages: [String]) -> Language {
    languages.lazy.compactMap { Language(rawValue: String($0.prefix(2))) }.first ?? .en
  }

  static func locale(_ language: Language, region: String?) -> Locale {
    Locale(identifier: region.map { "\(language.rawValue)_\($0)" } ?? language.rawValue)
  }

  private static func words(_ language: Language) -> [String: String] {
    guard let url = Bundle.module.url(forResource: language.rawValue, withExtension: "json"),
      let data = try? Data(contentsOf: url),
      let words = try? JSONDecoder().decode([String: String].self, from: data)
    else { return [:] }
    return words
  }

  /// The words under a key, with what goes in their `{{holes}}`. With a count,
  /// the words for one or for several.
  public func callAsFunction(_ key: String, _ values: [String: String] = [:], count: Int? = nil)
    -> String
  {
    var text: String
    var values = values
    if let count {
      text = words[key + (count == 1 ? "_one" : "_other")] ?? words[key] ?? key
      values["count"] = String(count)
    } else {
      text = words[key] ?? key
    }
    for (name, value) in values { text = text.replacing("{{\(name)}}", with: value) }
    return text
  }

  /// Nil for a key without words, for those that come from outside.
  func existing(_ key: String) -> String? { words[key] }
}
