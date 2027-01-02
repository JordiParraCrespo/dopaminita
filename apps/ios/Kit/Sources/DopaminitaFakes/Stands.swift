import DopaminitaKit
import Foundation

/// A shelf that is emptied with the process.
public final class MemoryShelf: Shelf, @unchecked Sendable {
  private let lock = NSLock()
  private var things: [String: Data] = [:]

  public init() {}

  public func read(_ name: String) -> Data? { lock.withLock { things[name] } }
  public func write(_ name: String, _ data: Data?) { lock.withLock { things[name] = data } }
}

/// An engine that shuts nothing and remembers what it was told.
public final class StandInEngine: Engine, @unchecked Sendable {
  private let lock = NSLock()
  private var _plan = ShieldPlan.nothing
  private var _moments: [Date] = []
  private var _protection: Protection

  public init(_ protection: Protection = .on) { _protection = protection }

  public var plan: ShieldPlan { lock.withLock { _plan } }
  public var moments: [Date] { lock.withLock { _moments } }

  public func set(_ protection: Protection) { lock.withLock { _protection = protection } }

  public func protection() async -> Protection { lock.withLock { _protection } }
  public func shut(_ plan: ShieldPlan) { lock.withLock { _plan = plan } }
  public func wake(at moments: [Date]) { lock.withLock { _moments = moments } }

  /// A choice here is a list of names with commas between them.
  private func names(_ choice: Data) -> Set<Substring> {
    Set(String(decoding: choice, as: UTF8.self).split(separator: ","))
  }

  public func loosens(_ old: Data, to new: Data) -> Bool { !names(old).isSubset(of: names(new)) }

  public func count(_ choices: [Data]) -> Int {
    choices.reduce(into: Set<Substring>()) { $0.formUnion(names($1)) }.count
  }
}

/// A teller that only writes down.
public final class StandInTeller: Teller, @unchecked Sendable {
  private let lock = NSLock()
  private var _told: [Note] = []
  private var _planned: [Note] = []

  public init() {}

  public var told: [Note] { lock.withLock { _told } }
  public var planned: [Note] { lock.withLock { _planned } }

  public func tell(_ notes: [Note]) async { lock.withLock { _told += notes } }
  public func plan(_ notes: [Note]) async { lock.withLock { _planned = notes } }
}
