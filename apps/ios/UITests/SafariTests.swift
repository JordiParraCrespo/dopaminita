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

  private func fill(_ field: XCUIElement, with text: String) {
    for _ in 0..<4 {
      field.tap()
      Thread.sleep(forTimeInterval: 1.5)
      if (field.value(forKey: "hasKeyboardFocus") as? Bool) == true { break }
      tree(safari, "no-keyboard")
    }
    field.typeText(text)
  }

  private func open(_ address: String) {
    safari.open(URL(string: address)!)
    Thread.sleep(forTimeInterval: 2)
  }

  // MARK: - The guardian

  /// A link that another app opened inside of itself.
  func test0InsideAnotherApp() throws {
    let invite = try XCTUnwrap(waits(for: "invite-es"))
    let app = XCUIApplication()
    app.launchEnvironment["INSIDE"] = invite
    app.launch()
    let note = says("Open this in your browser first", in: app)
    XCTAssertTrue(note.waitForExistence(timeout: 60), "It takes the app for a browser")
    picture("inside")
    tap("Copy the link", in: app)
    picture("inside-copied", after: 0.6)
    tree(app, "inside")
    for _ in 0..<5 {
      tap("I will hold the key", in: app)
      if says("You will hold", in: app).waitForExistence(timeout: 25) { break }
    }
    XCTAssertTrue(says("Get an email instead", in: app).waitForExistence(timeout: 10))
    picture("inside-taken")
    app.terminate()
  }

  func test1AGuardian() throws {
    let invite = try XCTUnwrap(waits(for: "invite"))
    safari.launch()
    picture("safari-itself", after: 4)
    for hello in ["Continue", "Not Now", "OK"] where find(hello, in: safari).exists {
      find(hello, in: safari).tap()
    }
    open(invite)
    for _ in 0..<3 {
      if find("I will hold the key", in: safari).waitForExistence(timeout: 30) { break }
      picture("has-not-come")
      let again = find("Try again", in: safari)
      if again.exists { again.tap() } else { open(invite) }
    }
    XCTAssertTrue(find("I will hold the key", in: safari).waitForExistence(timeout: 10))
    picture("join")
    tree(safari, "safari")
    for _ in 0..<5 {
      tap("I will hold the key", in: safari)
      if says("You will hold", in: safari).waitForExistence(timeout: 25) { break }
      picture("no-answer")
    }
    XCTAssertTrue(says("You will hold", in: safari).waitForExistence(timeout: 5))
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
    tap("MoreMenuButton", in: safari)
    picture("page-menu")
    tree(safari, "page-menu")
    tap("ShareButton", in: safari)
    picture("share", after: 3)

    let add = find("Add to Home Screen", in: safari)
    if !add.exists { tap("View More", in: safari) }
    for _ in 0..<5 where !(add.exists && add.isHittable) {
      safari.swipeUp()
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
    picture("home-screen", after: 2)
    tree(home, "home-screen")
    let icon = home.icons.matching(
      NSPredicate(format: "label CONTAINS 'Alex' OR label CONTAINS 'Dopaminita key'")
    ).firstMatch
    guard icon.waitForExistence(timeout: 10) else { return XCTFail("It is not on the Home Screen") }
    if !icon.isHittable { XCUIDevice.shared.press(.home) }
    for _ in 0..<3 where !icon.isHittable {
      home.swipeLeft()
      Thread.sleep(forTimeInterval: 1.5)
    }
    picture("its-icon")
    icon.tap()
    let isThere = installed.wait(for: .runningForeground, timeout: 10)
    write("In front: \(isThere), \(installed.state.rawValue)", to: "state.txt")
    picture("installed", after: 5)
    tree(installed, "installed")
    tree(home, "around-the-installed")

    if find("Turn on notifications", in: installed).waitForExistence(timeout: 15) {
      tap("Turn on notifications", in: installed)
      picture("asks-to-notify", after: 3)
      tree(home, "asks-to-notify")
      let allow = home.buttons["Allow"].firstMatch
      if allow.waitForExistence(timeout: 8) { allow.tap() } else { XCTFail("iOS did not ask") }
      picture("notifications", after: 10)
      picture("notifications-later", after: 28)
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

  func test3TheOwner() throws {
    let owner = try XCTUnwrap(waits(for: "owner")).split(separator: " ").map(String.init)
    safari.launch()
    open("http://localhost:3000/login")
    let email = safari.webViews.textFields.firstMatch
    XCTAssertTrue(email.waitForExistence(timeout: 30))
    picture("login")
    fill(email, with: owner[0])
    picture("login-email")
    let password = safari.webViews.secureTextFields.firstMatch
    // It is behind the bar over the keyboard, whose arrow leads there.
    tap("Next", in: safari)
    Thread.sleep(forTimeInterval: 1.5)
    picture("login-next")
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
        fill(why, with: "One message")
        picture("owner-asks-keyboard", after: 2)
        why.typeText("\n")
        picture("owner-asked", after: 4)
      }
    }
    for page in ["apps", "guardians", "devices", "settings"] {
      open("http://localhost:3000/\(page)")
      picture("owner-\(page)", after: 3)
    }
  }

  /// Where the page sends whoever said no: "in Settings, under Notifications".
  func test4WhereToAllowThem() {
    let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
    settings.launch()
    let notifications = find("Notifications", in: settings)
    for _ in 0..<4 where !(notifications.exists && notifications.isHittable) { settings.swipeUp() }
    // A simulated iPhone has no such row, and keeps them with each app.
    let list = notifications.exists ? notifications : find("Apps", in: settings)
    picture("settings")
    guard list.exists else { return tree(settings, "settings") }
    list.tap()
    picture("settings-notifications", after: 2)
    tree(settings, "settings-notifications")
    let page = says("Alex", in: settings)
    for _ in 0..<4 where !(page.exists && page.isHittable) { settings.swipeUp() }
    guard page.exists else { return XCTFail("The page is not under Notifications") }
    page.tap()
    picture("settings-page", after: 2)
  }

  /// On an iPhone in Spanish, with the words that iOS has for it there.
  func test5InSpanish() throws {
    let invite = try XCTUnwrap(waits(for: "invite-es"))
    safari.launch()
    Thread.sleep(forTimeInterval: 5)
    open(invite)
    XCTAssertTrue(find("Guardaré la llave", in: safari).waitForExistence(timeout: 40))
    picture("es-join")
    tap("Guardaré la llave", in: safari)
    picture("es-taken", after: 5)
    safari.swipeUp()
    picture("es-how-to-install")
    tap("MoreMenuButton", in: safari)
    picture("es-page-menu")
    tree(safari, "es-page-menu")
    tap("ShareButton", in: safari)
    picture("es-share", after: 6)
    tree(safari, "es-share")
    let actions = safari.cells.matching(identifier: "actionGroupCell")
    if actions.count > 3 { actions.element(boundBy: 3).tap() }
    picture("es-share-further", after: 2)
    tree(safari, "es-share-further")
  }
}
