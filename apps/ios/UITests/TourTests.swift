import XCTest

/// A picture of every screen, for a person to look at. `LOOK` says whether the
/// simulator is light or dark.
@MainActor
final class TourTests: Walk {
  private let look = ProcessInfo.processInfo.environment["LOOK"] ?? "light"
  /// The light one reads English and the dark one Spanish: that is both.
  private var language: String { look == "dark" ? "es" : "en" }

  override func setUp() async throws {
    try await super.setUp()
    try XCTSkipIf(
      ProcessInfo.processInfo.environment["SHOTS"] == nil, "There is no folder for the pictures")
  }

  func testEveryScreen() {
    Phone("welcome", language: language).picture("\(look)/welcome", with: "welcome-start")
    for scene in ["setup", "ready", "waiting", "open", "refused", "alone"] {
      Phone(scene, language: language).picture("\(look)/\(scene)", with: "lock-bar")
    }
    Phone("pin", language: language).picture("\(look)/pin", with: "pin")

    let guarding = Phone("guarding", language: language)
    guarding.picture("\(look)/guarding", with: "lock-bar")
    guarding.tap("lock-bar")
    guarding.picture("\(look)/ask", with: "send-request")

    let rules = Phone("rules", language: language)
    rules.picture("\(look)/rules", with: "lock-bar")
    rules.open(tab: 1)
    rules.picture("\(look)/apps")
    rules.tap("add-app")
    rules.picture("\(look)/add-app")
    rules.tap("custom-app")
    rules.type("Marca", in: "app-name")
    rules.picture("\(look)/custom-app")

    let people = Phone("rules", language: language)
    people.open(tab: 2)
    people.picture("\(look)/guardians")
    people.tap("invite")
    people.type("Leo", in: "guardian-name")
    people.picture("\(look)/invite")
    people.tap("make-link")
    people.picture("\(look)/link", with: "link-done")

    let settings = Phone("guarding", language: language)
    settings.open(tab: 3)
    settings.picture("\(look)/settings")
    settings.app.swipeUp()
    settings.picture("\(look)/settings-more")
  }

  /// The two that are on the landing page.
  func testForTheLanding() {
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

  /// What is left of it when it is closed: the Dynamic Island, the Lock Screen
  /// and the widgets.
  func testFromOutside() {
    let phone = Phone("open", language: language)
    phone.picture("\(look)/open", with: "lock-bar")
    XCUIDevice.shared.press(.home)
    phone.picture("\(look)/island")
    phone.at(0.5, 0.035).press(forDuration: 1.5)
    phone.picture("\(look)/island-open")
    XCUIDevice.shared.press(.home)
    phone.at(0.2, 0).press(forDuration: 0.1, thenDragTo: phone.at(0.2, 0.9))
    phone.picture("\(look)/lock-screen")
    XCUIDevice.shared.press(.home)

    phone.at(0.5, 0.72).press(forDuration: 2)
    phone.tap(phone.home.buttons["Edit"].firstMatch)
    phone.tap(phone.home.buttons["Add Widget"].firstMatch)
    phone.tap(phone.home.searchFields.firstMatch)
    phone.home.typeText("Dopaminita")
    phone.picture("\(look)/widget-search")
    phone.tap(phone.home.staticTexts["Dopaminita"].firstMatch)
    phone.picture("\(look)/widget-small")
    phone.home.swipeLeft()
    phone.picture("\(look)/widget-medium")
  }
}
