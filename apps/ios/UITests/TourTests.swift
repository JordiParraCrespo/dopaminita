import XCTest

/// A picture of every screen, for a person to look at.
@MainActor
final class TourTests: XCTestCase {
  override func setUp() async throws { continueAfterFailure = false }

  func testInTheLight() throws { try tour(language: "en", .light) }
  func testInTheDark() throws { try tour(language: "es", .dark) }

  private func tour(language: String, _ appearance: XCUIDevice.Appearance) throws {
    try XCTSkipIf(
      ProcessInfo.processInfo.environment["SHOTS"] == nil, "There is no folder for the pictures")
    XCUIDevice.shared.appearance = appearance
    let folder = appearance == .dark ? "dark" : "light"

    for scene in ["welcome", "setup", "ready", "waiting", "pin", "open", "refused", "alone"] {
      let phone = Phone(scene, language: language)
      phone.picture("\(folder)/\(scene)")
    }

    let guarding = Phone("guarding", language: language)
    guarding.picture("\(folder)/guarding")
    guarding.tap("lock-bar")
    guarding.picture("\(folder)/ask")

    let rules = Phone("rules", language: language)
    rules.picture("\(folder)/rules")
    rules.open(tab: 1)
    rules.picture("\(folder)/apps")
    rules.tap("add-app")
    rules.picture("\(folder)/add-app")
    rules.tap("custom-app")
    rules.picture("\(folder)/custom-app")
    rules.app.terminate()

    let people = Phone("rules", language: language)
    people.open(tab: 2)
    people.picture("\(folder)/guardians")
    people.tap("invite")
    people.picture("\(folder)/invite")
    people.app.terminate()

    let settings = Phone("guarding", language: language)
    settings.open(tab: 3)
    settings.picture("\(folder)/settings")
    settings.app.swipeUp()
    settings.picture("\(folder)/settings-more")
    XCUIDevice.shared.press(.home)
    settings.picture("\(folder)/home")
  }
}
