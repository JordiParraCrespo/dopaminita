import XCTest

/// TEMPORARY: a guardian on an iPhone, in the iPhone's own Safari, and then
/// from the Home Screen. `e2e/iphone-safari/owner.mjs` is the owner.
@MainActor
final class SafariTests: XCTestCase {
  private let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  private let installed = XCUIApplication(bundleIdentifier: "com.apple.webapp")
  private let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  private let folder = URL(filePath: ProcessInfo.processInfo.environment["SHOTS"] ?? "/tmp")
  private var count = 0

  override func setUp() async throws { continueAfterFailure = true }

  // MARK: - What it tells whoever reads the log

  private func picture(_ name: String, after seconds: Double = 1.2) {
    Thread.sleep(forTimeInterval: seconds)
    count += 1
    let file = folder.appending(path: String(format: "%02d-%@.png", count, name))
    try? XCUIScreen.main.screenshot().pngRepresentation.write(to: file)
  }

  private func tree(_ app: XCUIApplication, _ name: String) {
    write(app.debugDescription, to: "tree-\(name).txt")
  }

  private func write(_ text: String, to name: String) {
    try? text.write(to: folder.appending(path: name), atomically: true, encoding: .utf8)
  }

  private func waits(for name: String, seconds: Int = 40) -> String? {
    let file = folder.appending(path: name)
    for _ in 0..<seconds {
      if let text = try? String(contentsOf: file, encoding: .utf8) { return text }
      Thread.sleep(forTimeInterval: 1)
    }
    return nil
  }

  // MARK: - Hands

  private func find(_ label: String, in app: XCUIApplication) -> XCUIElement {
    app.descendants(matching: .any)
      .matching(NSPredicate(format: "label == %@ OR identifier == %@", label, label)).firstMatch
  }

  private func says(_ text: String, in app: XCUIApplication) -> XCUIElement {
    app.descendants(matching: .any)
      .matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
  }

  @discardableResult
  private func tap(_ label: String, in app: XCUIApplication, seconds: Double = 15) -> Bool {
    let found = find(label, in: app)
    guard found.waitForExistence(timeout: seconds) else {
      picture("missing-\(label.filter(\.isLetter))")
      tree(app, "missing-\(label.filter(\.isLetter))")
      XCTFail("There is no \(label)")
      return false
    }
    found.tap()
    return true
  }

  private func open(_ address: String) {
    safari.open(URL(string: address)!)
    Thread.sleep(forTimeInterval: 2)
  }

  // MARK: - The guardian

  func test1AGuardian() throws {
    let invite = try XCTUnwrap(waits(for: "invite"))
    safari.launch()
    picture("safari-itself", after: 4)
    for hello in ["Continue", "Not Now", "OK"] where find(hello, in: safari).exists {
      find(hello, in: safari).tap()
    }
    open(invite)
    XCTAssertTrue(find("I will hold the key", in: safari).waitForExistence(timeout: 40))
    picture("join")
    tree(safari, "safari")
    tap("I will hold the key", in: safari)
    XCTAssertTrue(says("key", in: safari).waitForExistence(timeout: 20))
    picture("taken", after: 3)
    safari.swipeUp()
    picture("how-to-install")
    _ = waits(for: "handed-over")
    safari.swipeDown()
    safari.swipeDown()
    picture("holds", after: 6)

    putOnTheHomeScreen()
    fromTheHomeScreen()
  }

  private func putOnTheHomeScreen() {
    // As the page says it: Share, and if it is not there, the three dots first.
    var share = find("Share", in: safari)
    if !share.waitForExistence(timeout: 3) {
      for dots in ["More", "MoreMenuButton", "Page Menu", "PageFormatMenuButton"] {
        let button = find(dots, in: safari)
        if button.exists {
          button.tap()
          break
        }
      }
      picture("after-the-dots")
      tree(safari, "after-the-dots")
      share = find("Share", in: safari)
    }
    guard share.waitForExistence(timeout: 5) else { return XCTFail("There is no Share") }
    share.tap()
    picture("share", after: 3)
    tree(safari, "share")

    let add = says("Add to Home Screen", in: safari)
    for _ in 0..<5 where !(add.exists && add.isHittable) {
      let more = find("View More", in: safari)
      if more.exists && more.isHittable { more.tap() } else { safari.swipeUp() }
      Thread.sleep(forTimeInterval: 1)
    }
    picture("share-further")
    tree(safari, "share-further")
    guard add.exists else { return XCTFail("There is no Add to Home Screen") }
    add.tap()
    picture("adding", after: 4)
    tree(safari, "adding")
    tap("Add", in: safari)
    picture("added", after: 4)
  }

  private func fromTheHomeScreen() {
    XCUIDevice.shared.press(.home)
    picture("home-screen", after: 2)
    tree(home, "home-screen")
    let icon = home.icons.matching(
      NSPredicate(format: "label CONTAINS 'Alex' OR label CONTAINS 'Dopaminita key'")
    ).firstMatch
    guard icon.waitForExistence(timeout: 10) else { return XCTFail("It is not on the Home Screen") }
    icon.tap()
    picture("installed", after: 7)
    tree(installed, "installed")

    if find("Turn on notifications", in: installed).waitForExistence(timeout: 15) {
      tap("Turn on notifications", in: installed)
      picture("asks-to-notify", after: 3)
      tree(home, "asks-to-notify")
      let allow = home.buttons["Allow"].firstMatch
      if allow.waitForExistence(timeout: 8) { allow.tap() } else { XCTFail("iOS did not ask") }
      picture("notifications", after: 10)
    } else {
      XCTFail("The installed page does not offer notifications")
    }

    // Asked while the page is closed, as it will be.
    XCUIDevice.shared.press(.home)
    write("Leo sent me a recipe", to: "ask-1")
    let note = home.descendants(matching: .any)
      .matching(NSPredicate(format: "label CONTAINS 'wants to open'")).firstMatch
    let isShown = note.waitForExistence(timeout: 30)
    picture("notified", after: 0.3)
    tree(home, "notified")
    XCTAssertTrue(isShown, "No notification")
    if isShown { note.tap() } else { icon.tap() }
    picture("asked", after: 5)

    tap("Give a PIN", in: installed)
    picture("pin", after: 3)
    tree(installed, "pin")
    let digits = installed.descendants(matching: .any)
      .matching(NSPredicate(format: "label MATCHES '[0-9] [0-9] [0-9] [0-9]'")).firstMatch
    let single = installed.staticTexts
      .matching(NSPredicate(format: "label MATCHES '[0-9]'")).allElementsBoundByIndex
      .prefix(4).map(\.label).joined()
    let pin = digits.exists ? digits.label.filter(\.isNumber) : single
    write(pin, to: "pin-1")
    XCTAssertNotNil(waits(for: "opened-1", seconds: 20), "The PIN \(pin) did not open it")
    picture("opened", after: 12)

    // And Safari still knows them.
    safari.activate()
    picture("safari-afterwards", after: 5)
  }

  // MARK: - The rest of it in Safari

  func test2TheLanding() {
    safari.launch()
    open("http://localhost:3004/")
    picture("landing", after: 4)
    for _ in 0..<7 {
      safari.swipeUp()
      picture("landing", after: 1.5)
    }
  }

  func test3TheOwner() throws {
    let owner = try XCTUnwrap(waits(for: "owner")).split(separator: " ").map(String.init)
    safari.launch()
    open("http://localhost:3000/login")
    let email = safari.webViews.textFields.firstMatch
    XCTAssertTrue(email.waitForExistence(timeout: 30))
    picture("login")
    email.tap()
    email.typeText(owner[0])
    let password = safari.webViews.secureTextFields.firstMatch
    password.tap()
    password.typeText(owner[1])
    picture("login-typed")
    password.typeText("\n")
    for _ in 0..<2 {
      for app in [home, safari] {
        let no = app.buttons["Not Now"].firstMatch
        if no.waitForExistence(timeout: 4) { no.tap() }
      }
    }
    picture("owner-chat", after: 4)
    tree(safari, "owner-chat")
    let ask = says("Ask to open something", in: safari)
    if ask.waitForExistence(timeout: 10) {
      ask.tap()
      picture("owner-asks", after: 2)
      let why = safari.webViews.textFields.firstMatch
      if why.waitForExistence(timeout: 5) {
        why.tap()
        picture("owner-asks-keyboard", after: 2)
        why.typeText("One message\n")
        picture("owner-asked", after: 4)
      }
    }
    for page in ["apps", "guardians", "devices", "settings"] {
      open("http://localhost:3000/\(page)")
      picture("owner-\(page)", after: 3)
    }
  }
}
