import XCTest

/// TEMPORARY: the app as it is, with the API behind it, and a guardian in
/// Safari. `e2e/iphone-safari/phone.mjs` helps from outside.
@MainActor
final class RealTests: Walk {
  private let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  private let folder = URL(filePath: ProcessInfo.processInfo.environment["SHOTS"] ?? "/tmp")

  /// One thing that is not there must not hide what comes after it.
  override func setUp() async throws { continueAfterFailure = true }

  private func write(_ text: String, to name: String) {
    try? text.write(to: folder.appending(path: name), atomically: true, encoding: .utf8)
  }

  private func waits(for name: String, seconds: Int = 60) -> String? {
    let file = folder.appending(path: name)
    for _ in 0..<seconds {
      if let text = try? String(contentsOf: file, encoding: .utf8) { return text }
      Thread.sleep(forTimeInterval: 1)
    }
    return nil
  }

  private func inSafari(_ label: String, seconds: Double = 40) -> XCUIElement {
    let found = safari.descendants(matching: .any)
      .matching(NSPredicate(format: "label == %@", label)).firstMatch
    XCTAssertTrue(found.waitForExistence(timeout: seconds), "Safari does not show \(label)")
    return found
  }

  private func allowsWhateverIsAsked(_ phone: Phone) {
    for name in ["Allow", "Continue", "OK"] {
      let button = phone.home.buttons[name].firstMatch
      if button.waitForExistence(timeout: 3) { return button.tap() }
    }
  }

  /// A tile takes no tap while the one before is on its way to the server.
  private func add(_ service: String, on phone: Phone) {
    for _ in 0..<3 {
      phone.tap("add-\(service)")
      if phone["add-\(service)"].wait(for: \.isSelected, toEqual: true, timeout: 6) { return }
    }
    XCTFail("\(service) was not added")
  }

  func testTheWholeOfIt() throws {
    let email = "app-\(Int(Date().timeIntervalSince1970))@e2e.dopaminita.test"
    let password = "Sup3rSecret!Pass"
    let phone = Phone(nil)
    phone.tap("welcome-start")
    for (field, text) in [("First name", "Alex"), ("Last name", "User"), ("Email", email)] {
      phone.tap(phone.app.textFields[field].firstMatch)
      phone.app.textFields[field].firstMatch.typeText(text)
    }
    let secret = phone.app.secureTextFields.firstMatch
    phone.tap(secret)
    Thread.sleep(forTimeInterval: 1)
    Phone.picture("real/01-signing-up")
    for owner in [phone.app, phone.home] {
      let own = owner.buttons
        .matching(NSPredicate(format: "label CONTAINS[c] 'own password'")).firstMatch
      if own.exists { own.tap() }
    }
    secret.typeText(password)
    Phone.picture("real/01-typed")
    phone.tap(button: "Create account")
    phone.keepsNoPassword()
    write("\(email) \(password)", to: "real-owner")
    Phone.picture("real/02-signed-up")

    phone.tap("allow-screen-time")
    allowsWhateverIsAsked(phone)
    Phone.picture("real/03-screen-time")
    phone.tap("setup-add-app")
    add("x", on: phone)
    add("instagram", on: phone)
    Phone.picture("real/04-adding")
    phone.tap("added")
    phone.sees("who holds the key")
    Phone.picture("real/05-added")
    phone.tap("setup-invite")
    phone.type("Mum", in: "guardian-name")
    phone.tap("make-link")
    Phone.picture("real/06-link")
    phone.tap("copy-link")
    write("yes", to: "copied")
    let invite = try XCTUnwrap(waits(for: "real-invite").flatMap { URL(string: $0) })
    phone.tap("link-done")
    Phone.picture("real/07-invited")

    safari.launch()
    for hello in ["Continue", "Not Now", "OK"] {
      let button = safari.buttons[hello].firstMatch
      if button.waitForExistence(timeout: 2) { button.tap() }
    }
    safari.open(invite)
    inSafari("I will hold the key").tap()
    Phone.picture("real/08-in-safari")
    phone.app.activate()
    phone.sees("Ready")
    Phone.picture("real/09-ready")
    phone.tap("hand-over")
    phone.tap(button: "Hand them over")
    allowsWhateverIsAsked(phone)
    XCTAssertTrue(phone["hand-over"].waitForNonExistence(timeout: 15))
    Phone.picture("real/10-on-guard")

    phone.tap("lock-bar")
    phone.tap(button: "X")
    phone.type("I want to answer one message", in: "reason")
    Phone.picture("real/11-asking")
    phone.tap("send-request")
    Phone.picture("real/12-waiting")

    safari.activate()
    Phone.picture("real/13-safari-hears")
    inSafari("Give a PIN").tap()
    Phone.picture("real/14-safari-pin")
    let pin = safari.staticTexts.matching(NSPredicate(format: "label MATCHES '[0-9]'"))
      .allElementsBoundByIndex.prefix(4).map(\.label).joined()
    let whole = safari.descendants(matching: .any)
      .matching(NSPredicate(format: "label MATCHES '[0-9] [0-9] [0-9] [0-9]'")).firstMatch
    let said = whole.exists ? whole.label.filter(\.isNumber) : pin
    XCTAssertEqual(said.count, 4, "The PIN is \(said)")

    phone.app.activate()
    XCTAssertTrue(phone["pin"].waitForExistence(timeout: 20))
    Phone.picture("real/15-has-a-pin")
    let wrong = said == "1111" ? "2222" : "1111"
    phone.type(wrong, in: "pin")
    phone.sees("4 tries left")
    phone.type(said, in: "pin")
    Phone.picture("real/16-opened")
    phone.tap("opened-done")
    Phone.picture("real/17-open")

    // What it knows after iOS closed it.
    phone.app.terminate()
    phone.app.launch()
    XCTAssertTrue(phone["close-now"].waitForExistence(timeout: 20))
    Phone.picture("real/18-after-a-restart")
    phone.tap("close-now")
    XCTAssertTrue(phone["close-now"].waitForNonExistence(timeout: 15))
    Phone.picture("real/19-closed")

    safari.activate()
    Phone.picture("real/20-safari-knows")
  }
}
