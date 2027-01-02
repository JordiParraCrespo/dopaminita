import DeviceActivity
import DopaminitaPhone
import Foundation
import WidgetKit

/// iOS wakes it when something that is open has to close, and a few times a
/// day: see `ScreenTimeEngine.wake`.
final class LockWatch: DeviceActivityMonitor {
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    keep()
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    keep()
  }

  private func keep() {
    let parts = PhoneParts()
    // First what is known, which needs no network: iOS may be a moment early.
    parts.keeper.agree(at: Date(timeIntervalSinceNow: 2))

    // Then what the server says. iOS ends this process once this returns.
    let isDone = DispatchSemaphore(value: 0)
    Task.detached {
      await parts.keeper.look()
      isDone.signal()
    }
    _ = isDone.wait(timeout: .now() + 20)
    WidgetCenter.shared.reloadAllTimelines()
  }
}
