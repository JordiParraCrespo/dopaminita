import Foundation

/// The lock this iPhone keeps, and when it was read.
public struct Snapshot: Codable, Equatable, Sendable {
  /// This phone's clock when the server answered.
  public var readAt: Date
  public var lock: Lock

  public init(readAt: Date, lock: Lock) {
    self.readAt = readAt
    self.lock = lock
  }

  /// Seconds to add to this phone's clock to read the server's: a phone that
  /// is wrong about the time would otherwise open and shut at the wrong one.
  public var lag: TimeInterval { lock.now.timeIntervalSince(readAt) }

  public func serverTime(_ phoneTime: Date) -> Date { phoneTime.addingTimeInterval(lag) }

  public func phoneTime(_ serverTime: Date) -> Date { serverTime.addingTimeInterval(-lag) }
}

/// The lock this iPhone keeps, given what the server just said.
///
/// Silence changes nothing: signing out, or a server that is down, would
/// otherwise be the way around the guardians. Nor does another account's lock
/// while the guardians of the first one hold its keys, or a second account with
/// nothing blocked would open everything.
public func settle(_ before: Snapshot?, with read: Lock?, at phoneTime: Date) -> Snapshot? {
  guard let read else { return before }
  if let before, before.lock.ownerId != read.ownerId,
    !before.lock.isLoose(at: before.serverTime(phoneTime))
  {
    return before
  }
  return Snapshot(readAt: phoneTime, lock: read)
}
