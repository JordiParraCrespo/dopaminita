import Foundation

/// What shuts apps on this iPhone: Screen Time, or a stand-in for the
/// simulator, which has none.
public protocol Engine: Sendable {
  /// Whether it is allowed to.
  func protection() async -> Protection
  /// Makes the phone agree with the plan. Doing it twice changes nothing.
  func shut(_ plan: ShieldPlan)
  /// Looks at the lock again at these moments, whether or not the app is running.
  func wake(at moments: [Date])
  /// Whether a new choice leaves something out that the old one had.
  func loosens(_ old: Data, to new: Data) -> Bool
  /// How many apps these choices are: iOS only shuts so many, and counts a
  /// whole category as none.
  func count(_ choices: [Data]) -> Int
}

/// What tells the person something while they are elsewhere.
public protocol Teller: Sendable {
  func tell(_ notes: [Note]) async
  /// Takes the place of everything that was planned before.
  func plan(_ notes: [Note]) async
}

/// One notification.
public struct Note: Equatable, Sendable {
  public var id: String
  public var title: String
  public var body: String
  /// Nil for right now.
  public var at: Date?

  public init(id: String, title: String, body: String, at: Date? = nil) {
    self.id = id
    self.title = title
    self.body = body
    self.at = at
  }
}
