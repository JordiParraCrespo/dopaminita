import FamilyControls
import Foundation
import UserNotifications

/// What iOS asks the person about before the app may do it.
protocol PhoneAccess: Sendable {
  func askForScreenTime() async throws
  func askForNotifications() async -> Bool
  /// Nil before they were asked.
  func hasNotifications() async -> Bool?
}

struct SystemAccess: PhoneAccess {
  func askForScreenTime() async throws {
    #if !targetEnvironment(simulator)
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
    #endif
  }

  func askForNotifications() async -> Bool {
    let options: UNAuthorizationOptions = [.alert, .sound, .badge]
    return (try? await UNUserNotificationCenter.current().requestAuthorization(options: options))
      ?? false
  }

  func hasNotifications() async -> Bool? {
    switch await UNUserNotificationCenter.current().notificationSettings().authorizationStatus {
    case .notDetermined: nil
    case .denied: false
    default: true
    }
  }
}
