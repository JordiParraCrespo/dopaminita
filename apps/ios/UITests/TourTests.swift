import XCTest

/// A picture of every screen, for a person to look at.
@MainActor
final class TourTests: Walk {
  func testInTheLight() throws { try tour(language: "en", .light) }
  func testInTheDark() throws { try tour(language: "es", .dark) }

  /// The two that are on the landing page, each way the page can be read.
  func testForTheLanding() throws {
    try needsAFolder()
    for (look, appearance) in [("light", XCUIDevice.Appearance.light), ("dark", .dark)] {
      XCUIDevice.shared.appearance = appearance
      for language in ["en", "es"] {
        let pin = Phone("pin", language: language)
        pin.type(String(Phone.pin.prefix(2)), in: "pin")
        pin.picture("landing/iphone-pin-\(look)-\(language)")

        let ask = Phone("guarding", language: language)
        ask.tap("lock-bar")
        ask.tap(button: "X")
        ask.tap(ask.app.segmentedControls.buttons.element(boundBy: 1))
        ask.picture("landing/iphone-ask-\(look)-\(language)")
      }
    }
  }

  private func tour(language: String, _ appearance: XCUIDevice.Appearance) throws {
    try needsAFolder()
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

    let people = Phone("rules", language: language)
    people.open(tab: 2)
    people.picture("\(folder)/guardians")
    people.tap("invite")
    people.picture("\(folder)/invite")

    let settings = Phone("guarding", language: language)
    settings.open(tab: 3)
    settings.picture("\(folder)/settings")
    settings.app.swipeUp()
    settings.picture("\(folder)/settings-more")
    XCUIDevice.shared.press(.home)
    settings.picture("\(folder)/home")
  }

  private func needsAFolder() throws {
    try XCTSkipIf(
      ProcessInfo.processInfo.environment["SHOTS"] == nil, "There is no folder for the pictures")
  }
}
