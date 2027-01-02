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

  /// Letter by letter, as a thumb does it.
  private func thumb(_ text: String, on phone: Phone) {
    for letter in text {
      let key = phone.app.keyboards.keys[String(letter)].firstMatch
      guard key.waitForExistence(timeout: 5) else { return XCTFail("There is no key \(letter)") }
      key.tap()
    }
  }

  private func signUp(_ email: String, _ password: String, on phone: Phone) {
    phone.tap("welcome-start")
    // The return key leads from each field to the next.
    phone.tap(phone.app.textFields["First name"].firstMatch)
    for text in ["Alex\n", "User\n", email + "\n"] { phone.app.typeText(text) }
    let secret = phone.app.secureTextFields.firstMatch
    let isThere = (secret.value(forKey: "hasKeyboardFocus") as? Bool) == true
    XCTAssertTrue(isThere, "The return key did not lead to the password")
    if !isThere { phone.tap(secret) }
    Thread.sleep(forTimeInterval: 2)
    Phone.picture("real/01-signing-up")
    write(phone.app.debugDescription, to: "tree-new-password.txt")
    // iOS offers a password of its own where the keyboard would be, and takes one
    // letter of what XCTest types while it does.
    let offer = phone.app.buttons["xmark"].firstMatch
    if offer.waitForExistence(timeout: 5) { offer.tap() }
    Phone.picture("real/01-keyboard")
    thumb(password, on: phone)
    Phone.picture("real/01-typed")
    let create = phone.app.buttons["Create account"].firstMatch
    if !create.wait(for: \.isEnabled, toEqual: true, timeout: 5) {
      XCTFail("The thumb's password did not arrive")
      write(phone.app.debugDescription, to: "tree-typed.txt")
      write(phone.home.debugDescription, to: "tree-around-typed.txt")
      secret.typeText(password)
    }
    phone.tap(create)
  }

  func testTheWholeOfIt() throws {
    let email = "app-\(Int(Date().timeIntervalSince1970))@e2e.dopaminita.test"
    let password = "correcthorse"
    let phone = Phone(nil)
    signUp(email, password, on: phone)
    write("\(email) \(password)", to: "real-owner")
    Phone.picture("real/02-signed-up")
    // iOS asks once the form is gone, which takes as long as the server does.
    let isIn = phone["setup-add-app"].waitForExistence(timeout: 40)
    phone.keepsNoPassword()
    if !isIn, !phone["allow-screen-time"].exists {
      XCTFail("There is no new account")
      write(phone.app.debugDescription, to: "tree-not-signed-up.txt")
      write("yes", to: "no-account")
      XCTAssertNotNil(waits(for: "real-account"))
      phone.tap(button: "Close")
      phone.tap("welcome-sign-in")
      phone.type(email, in: "email")
      phone.type(password, in: "password")
      phone.tap("sign-in")
      phone.keepsNoPassword()
    }

    Phone.picture("real/03-first-step")
    // A simulated iPhone has no Screen Time to allow.
    if phone["allow-screen-time"].exists {
      phone.tap("allow-screen-time")
      allowsWhateverIsAsked(phone)
    }
    phone.tap("setup-add-app")
    if !phone["add-x"].waitForExistence(timeout: 10) { phone.tap("setup-add-app") }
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

/// TEMPORARY: every form with the keyboard up, where there is the least room.
@MainActor
final class SmallTests: Walk {
  override func setUp() async throws { continueAfterFailure = true }

  /// The keyboard is there, and whatever iOS offers over it is not.
  private func settles(_ phone: Phone) {
    let offer = phone.app.buttons["xmark"].firstMatch
    if offer.waitForExistence(timeout: 4) { offer.tap() }
    _ = phone.app.keyboards.firstMatch.waitForExistence(timeout: 10)
  }

  func testForms() {
    let new = Phone("welcome", language: "es")
    new.tap("welcome-start")
    new.tap(new.app.textFields.firstMatch)
    for text in ["Alex\n", "User\n"] { new.app.typeText(text) }
    settles(new)
    new.picture("small/new-email")
    new.app.typeText("alex@example.com\n")
    settles(new)
    new.picture("small/new-password")

    let back = Phone("welcome", language: "es")
    back.tap("welcome-sign-in")
    back.type("alex@example.com\n", in: "email")
    settles(back)
    back.picture("small/sign-in")

    let asks = Phone("guarding", language: "es")
    asks.tap("lock-bar")
    asks.tap(button: "X")
    asks.type("Leo me ha mandado una receta", in: "reason")
    asks.picture("small/asks")

    let adds = Phone("rules", language: "es")
    adds.open(tab: 1)
    adds.tap("add-app")
    adds.tap("custom-app")
    adds.type("Marca", in: "app-name")
    adds.picture("small/adds")

    let invites = Phone("rules", language: "es")
    invites.open(tab: 2)
    invites.tap("invite")
    invites.type("Leo", in: "guardian-name")
    invites.picture("small/invites")

    let pin = Phone("pin", language: "es")
    pin.type("42", in: "pin")
    pin.picture("small/pin")
  }
}
