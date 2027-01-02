import ActivityKit
import DopaminitaKit
import DopaminitaPhone
import Foundation

/// Keeps the Lock Screen and the Dynamic Island with what the lock is doing.
@MainActor
final class LockFollower {
  private let copy: Copy
  private var last: Task<Void, Never>?

  init(copy: Copy) { self.copy = copy }

  func follow(_ snapshot: Snapshot?) {
    let state = snapshot.flatMap { LockActivity.ContentState($0, at: Date(), copy) }
    let before = last
    // One after the other, or two changes at once would start it twice.
    last = Task {
      await before?.value
      await Self.show(state)
    }
  }

  /// Off the main actor, where the running ones belong to nobody else.
  private nonisolated static func show(_ state: LockActivity.ContentState?) async {
    let running = Activity<LockActivity>.activities.filter { $0.activityState == .active }
    guard let state else {
      for activity in running { await activity.end(nil, dismissalPolicy: .immediate) }
      return
    }
    let content = ActivityContent(state: state, staleDate: staleDate(of: state))
    if let activity = running.first {
      if activity.content.state != state { await activity.update(content) }
    } else if ActivityAuthorizationInfo().areActivitiesEnabled {
      _ = try? Activity.request(attributes: LockActivity(), content: content)
    }
  }

  /// When it stops being true with nobody there to say so.
  private nonisolated static func staleDate(of state: LockActivity.ContentState) -> Date {
    if case .open(_, _, let until) = state { return until }
    return Date(timeIntervalSinceNow: 4 * 3600)
  }
}
