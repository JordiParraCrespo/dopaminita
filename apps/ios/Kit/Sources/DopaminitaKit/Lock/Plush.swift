/// The plush friend a guardian is, by the name of its pictures.
///
/// A name and not a case, so that one this version has never heard of is still
/// a guardian: the pictures fall back.
public struct Plush: RawRepresentable, Hashable, Codable, Sendable {
  public var rawValue: String

  public init(rawValue: String) { self.rawValue = rawValue }
}
