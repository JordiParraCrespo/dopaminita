import Foundation

/// Why the server did not do what it was asked.
public enum Failure: Error, Equatable, Sendable {
  /// No answer: no network, or a server that is down.
  case unreachable
  /// The session is over, or there was none.
  case signedOut
  /// It said no, and why.
  case refused(Problem)
  /// It answered something this version cannot read.
  case unreadable
}

/// The server's "no": an RFC 7807 problem, or what Better Auth says in its place.
public struct Problem: Equatable, Sendable, Decodable {
  public var code: String
  /// Guesses left after a wrong PIN.
  public var attemptsLeft: Int?
  /// When it is worth trying again.
  public var retryAt: Date?

  public init(code: String, attemptsLeft: Int? = nil, retryAt: Date? = nil) {
    self.code = code
    self.attemptsLeft = attemptsLeft
    self.retryAt = retryAt
  }
}
