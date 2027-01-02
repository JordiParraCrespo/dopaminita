import XCTest

/// A picture of every screen, for a person to look at. `LOOK` says whether the
/// simulator is light or dark.
@MainActor
final class TourTests: Walk {
  private let look = ProcessInfo.processInfo.environment["LOOK"] ?? "light"
  /// Both are read. Spanish is the longer one, so the small iPhone gets it.
  private var language: String { look == "light" ? "en" : "es" }

  override func setUp() async throws {
    try await super.setUp()
    try XCTSkipIf(
      ProcessInfo.processInfo.environment["SHOTS"] == nil, "There is no folder for the pictures")
  }

  func testEveryScreen() {
    let welcome = Phone("welcome", language: language)
    welcome.picture("\(look)/welcome", with: "welcome-start")
    welcome.tap("welcome-start")
    welcome.picture("\(look)/sign-up")
    welcome.tap(welcome.app.navigationBars.buttons.firstMatch)
    welcome.tap("welcome-sign-in")
    welcome.picture("\(look)/sign-in", with: "email")
    Phone("another", language: language).picture("\(look)/another", with: "another-sign-out")

    let setup = Phone("setup", language: language)
    setup.picture("\(look)/setup", with: "lock-bar")
    setup.open(tab: 1)
    setup.picture("\(look)/no-apps")
    setup.open(tab: 2)
    setup.picture("\(look)/no-guardians")
    for scene in ["ready", "waiting", "open", "refused", "alone"] {
      Phone(scene, language: language).picture("\(look)/\(scene)", with: "lock-bar")
    }

    let pin = Phone("pin", language: language)
    // The first keyboard of a new iPhone takes its time, and until it is there
    // the screen shows what came before.
    XCTAssertTrue(
      pin.app.keyboards.firstMatch.waitForExistence(timeout: 30), "There is no keyboard")
    pin.picture("\(look)/pin", with: "pin")
    pin.type(Phone.pin, in: "pin")
    pin.picture("\(look)/opened", with: "opened-done")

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
