import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import ManagedSettings
import ManagedSettingsUI
import UIKit

/// The page iOS draws over an app or a site that is asleep.
final class ShieldPage: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ShieldConfiguration {
    page(for: application.localizedDisplayName)
  }

  override func configuration(shielding application: Application, in category: ActivityCategory)
    -> ShieldConfiguration
  {
    page(for: application.localizedDisplayName)
  }

  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
    page(for: webDomain.domain)
  }

  override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory)
    -> ShieldConfiguration
  {
    page(for: webDomain.domain)
  }

  private func page(for name: String?) -> ShieldConfiguration {
    let memory = Memory(GroupShelf())
    let copy = Copy(memory.language ?? Copy.preferred(among: Bundle.main.preferredLocalizations))
    let state = memory.snapshot.map { $0.lock.state(at: $0.serverTime(Date())) } ?? .guarding
    let (body, button) = words(memory, state, copy)
    return ShieldConfiguration(
      backgroundBlurStyle: .systemUltraThinMaterialDark,
      backgroundColor: UIColor(red: 0.07, green: 0.07, blue: 0.09, alpha: 0.86),
      icon: DopaminitaStill.picture(.asleep, size: 110, scale: 3),
      title: .init(
        text: name.map { copy("iphone.shield.title", ["name": $0]) }
          ?? copy("iphone.shield.titleBare"), color: .white),
      subtitle: .init(text: body, color: UIColor(white: 1, alpha: 0.7)),
      primaryButtonLabel: .init(text: button, color: .white),
      primaryButtonBackgroundColor: UIColor(.own),
      secondaryButtonLabel: .init(text: copy("iphone.shield.leave"), color: .white))
  }

  /// What is under the name, and what the button says.
  private func words(_ memory: Memory, _ state: LockState, _ copy: Copy) -> (String, String) {
    if ShieldTapped.justNow(memory) {
      return (copy("iphone.shield.tapped"), copy("iphone.shield.ask"))
    }
    switch state {
    case .pin, .alone, .waiting: return (copy.bar(state), copy("lock.rules.waiting"))
    case .setup, .rules, .open, .guarding:
      let holders = memory.snapshot?.lock.holders.map(\.name) ?? []
      let body =
        holders.isEmpty
        ? copy("iphone.shield.bodyBare")
        : copy("iphone.shield.body", ["names": copy.any(holders)])
      return (body, copy("iphone.shield.ask"))
    }
  }
}

/// Before iOS 26.5 a shield opens no app: the button sends a notification that
/// does, and the page says to tap it.
private enum ShieldTapped {
  static func justNow(_ memory: Memory) -> Bool {
    if #available(iOS 26.5, *) { return false }
    return memory.wanted.map { Date().timeIntervalSince($0.at) < 20 } ?? false
  }
}
