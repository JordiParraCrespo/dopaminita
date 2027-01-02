import Foundation

/// What Dopaminita is up to, by the name of its clip.
public enum Mood: String, CaseIterable, Sendable {
  case ask, asleep, idle, no, open, wait
  case guarding = "guard"
}

extension LockState {
  public var mood: Mood {
    switch self {
    case .setup: .ask
    case .pin, .alone, .waiting: .wait
    case .rules, .open: .open
    case .guarding: .guarding
    }
  }

  /// When what it says stops being true by itself, in the server's time.
  public var until: Date? {
    switch self {
    case .rules(let until), .open(_, let until): until
    case .setup, .pin, .alone, .waiting, .guarding: nil
    }
  }
}

extension Copy {
  /// What Dopaminita is up to, under its name.
  public func status(_ state: LockState) -> String {
    let copy = self
    switch state {
    case .setup: return copy("lock.status.setup")
    case .pin: return copy("lock.status.pin")
    case .alone, .waiting: return copy("lock.status.waiting")
    case .rules: return copy("lock.status.change")
    case .open(let names, _): return copy("lock.status.open", ["things": all(names)])
    case .guarding: return copy("lock.status.guard")
    }
  }

  /// What there is to do about it, in the bar over the tabs.
  public func bar(_ state: LockState) -> String {
    let copy = self
    switch state {
    case .setup: return copy("iphone.bar.setup")
    case .pin(let names): return copy("iphone.bar.pin", ["names": any(names)])
    case .alone: return copy("iphone.bar.alone")
    case .waiting(let names):
      return names.isEmpty
        ? copy("iphone.live.waiting") : copy("iphone.bar.waiting", ["names": any(names)])
    case .rules: return copy("iphone.bar.rules")
    case .open(let names, _): return copy("iphone.bar.open", ["things": all(names)])
    case .guarding: return copy("iphone.bar.ask")
    }
  }

  /// The same for a widget, which has nothing to press.
  public func glance(_ state: LockState) -> String {
    let copy = self
    switch state {
    case .setup: return copy("iphone.widget.off")
    case .guarding: return copy("iphone.widget.guard")
    case .pin, .alone, .waiting, .rules, .open: return bar(state)
    }
  }
}
