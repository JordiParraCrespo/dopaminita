#if os(iOS)
  import DopaminitaKit
  import Foundation
  import UserNotifications

  /// Tells it with notifications of the phone itself.
  public struct NotificationTeller: Teller {
    private static let planned = "planned/"

    public init() {}

    public func tell(_ notes: [Note]) async {
      for note in notes { await add(note, as: note.id) }
    }

    public func plan(_ notes: [Note]) async {
      let center = UNUserNotificationCenter.current()
      let pending = await center.pendingNotificationRequests().map(\.identifier)
        .filter { $0.hasPrefix(Self.planned) }
      let wanted = Set(notes.map { Self.planned + $0.id })
      center.removePendingNotificationRequests(
        withIdentifiers: pending.filter { !wanted.contains($0) })
      for note in notes where !pending.contains(Self.planned + note.id) {
        await add(note, as: Self.planned + note.id)
      }
    }

    private func add(_ note: Note, as id: String) async {
      let content = UNMutableNotificationContent()
      content.title = note.title
      content.body = note.body
      content.sound = .default
      let wait = note.at?.timeIntervalSinceNow
      // One that was due while nobody looked is no news any more.
      if let wait, wait <= 0 { return }
      try? await UNUserNotificationCenter.current().add(
        UNNotificationRequest(
          identifier: id, content: content,
          trigger: wait.map { UNTimeIntervalNotificationTrigger(timeInterval: $0, repeats: false) })
      )
    }
  }
#endif
