import DopaminitaKit
import DopaminitaPhone
import FamilyControls
import ManagedSettings
import UserNotifications

/// What the buttons of that page do.
final class ShieldButtons: ShieldActionDelegate {
  override func handle(
    action: ShieldAction, for application: ApplicationToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    answer(action, completionHandler) { $0.applicationTokens.contains(application) }
  }

  override func handle(
    action: ShieldAction, for webDomain: WebDomainToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    answer(action, completionHandler) { $0.webDomainTokens.contains(webDomain) }
  }

  override func handle(
    action: ShieldAction, for category: ActivityCategoryToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    answer(action, completionHandler) { $0.categoryTokens.contains(category) }
  }

  private func answer(
    _ action: ShieldAction, _ done: @escaping (ShieldActionResponse) -> Void,
    where isIt: (FamilyActivitySelection) -> Bool
  ) {
    guard action == .primaryButtonPressed else { return done(.close) }
    let memory = Memory(GroupShelf())
    let blockId = memory.block(where: isIt)
    memory.wanted = .init(blockId: blockId, at: Date())
    if #available(iOS 26.5, *) {
      done(.openParentalControlsApp)
    } else {
      callOver(memory, blockId)
      // Draws the page again, which now says to tap the notification.
      done(.defer)
    }
  }

  private func callOver(_ memory: Memory, _ blockId: String?) {
    let copy = Copy(memory.language ?? Copy.preferred(among: Bundle.main.preferredLocalizations))
    let name = memory.snapshot?.lock.blocks.first { $0.id == blockId }?.name
    let content = UNMutableNotificationContent()
    content.title =
      name.map { copy("iphone.notes.ask", ["name": $0]) } ?? copy("iphone.notes.askBare")
    content.body = copy("iphone.notes.askBody")
    content.sound = .default
    content.interruptionLevel = .timeSensitive
    UNUserNotificationCenter.current().add(
      UNNotificationRequest(identifier: "ask", content: content, trigger: nil))
  }
}
