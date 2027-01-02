import Foundation

/// What is going on right now, the most urgent first: what the bar over the
/// tabs, the widgets and the Lock Screen have room for.
public enum LockState: Equatable, Sendable {
  /// The guardians do not hold the keys yet.
  case setup
  /// These guardians have a PIN to read out.
  case pin([String])
  /// A day went by and nobody answered.
  case alone
  case waiting([String])
  /// The rules can be changed.
  case rules(until: Date)
  case open([String], until: Date)
  case guarding
}

extension Lock {
  public func state(at now: Date) -> LockState {
    guard lock.isOn else { return .setup }
    if let request, request.isWaiting {
      let pins = request.pins(at: now).compactMap { guardian($0.guardianId)?.name }
      if !pins.isEmpty { return .pin(pins) }
      if request.canOpenAlone(at: now) { return .alone }
      let refused = Set(request.answers.filter { $0.answer == .no }.map(\.guardianId))
      return .waiting(holders.filter { !refused.contains($0.id) }.map(\.name))
    }
    if let until = lock.changesUntil, until > now { return .rules(until: until) }
    let open = openBlocks(at: now)
    if let until = open.compactMap(\.openUntil).min() {
      return .open(open.map(\.name), until: until)
    }
    return .guarding
  }

  /// The moments `state` changes by itself from here on, soonest first: for
  /// the widgets, which are drawn ahead of time.
  public func stateChanges(after now: Date) -> [Date] {
    let request = request.flatMap { $0.isWaiting ? $0 : nil }
    let turns = changes(after: now) + [request?.aloneAt] + (request?.answers.map(\.pinUntil) ?? [])
    return Set(turns.compactMap(\.self).filter { $0 > now }).sorted()
  }
}
