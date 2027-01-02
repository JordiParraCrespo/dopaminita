#if os(iOS)
  import ActivityKit
  import DopaminitaKit
  import Foundation

  /// What the Lock Screen and the Dynamic Island follow: a request that waits,
  /// or something that is open.
  public struct LockActivity: ActivityAttributes {
    public enum ContentState: Codable, Hashable, Sendable {
      case waiting(String)
      case pin(String)
      case open(String, from: Date, until: Date)

      /// Nothing to follow when there is nothing to wait for. In this phone's time.
      public init?(_ snapshot: Snapshot, at phoneTime: Date, _ copy: Copy) {
        let now = snapshot.serverTime(phoneTime)
        let state = snapshot.lock.state(at: now)
        switch state {
        case .waiting, .alone: self = .waiting(copy.bar(state))
        case .pin: self = .pin(copy.bar(state))
        case .open(let names, let until):
          let from = snapshot.lock.request?.openedAt ?? now
          self = .open(
            copy.all(names), from: snapshot.phoneTime(from), until: snapshot.phoneTime(until))
        case .setup, .rules, .guarding: return nil
        }
      }

      public var mood: Mood {
        switch self {
        case .waiting, .pin: .wait
        case .open: .open
        }
      }
    }

    public init() {}
  }
#endif
