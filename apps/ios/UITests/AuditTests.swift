import XCTest

/// TEMPORARY: what Apple's own checker says about every screen.
@MainActor
final class AuditTests: XCTestCase {
  private let look = ProcessInfo.processInfo.environment["LOOK"] ?? "dark"
  private var found: [String] = []

  override func setUp() async throws { continueAfterFailure = true }

  private func audit(_ phone: Phone, _ screen: String, with wanted: String? = nil) {
    if let wanted { _ = phone[wanted].waitForExistence(timeout: 20) }
    Thread.sleep(forTimeInterval: 1.5)
    found.append("== \(screen)")
    do {
      try phone.app.performAccessibilityAudit(for: .all) { issue in
        let element = issue.element
        let what = element.map {
          "\($0.elementType.rawValue) '\($0.label)' #\($0.identifier) \($0.frame)"
        }
        self.found.append("\(issue.compactDescription) | \(what ?? "nothing named")")
        return true
      }
    } catch {
      found.append("it stopped: \(error.localizedDescription)")
    }
  }

  func testEveryScreen() throws {
    let welcome = Phone("welcome")
    audit(welcome, "welcome", with: "welcome-start")
    welcome.tap("welcome-start")
    audit(welcome, "sign-up")
    welcome.tap(welcome.app.navigationBars.buttons.firstMatch)
    welcome.tap("welcome-sign-in")
    audit(welcome, "sign-in", with: "email")
    audit(Phone("another"), "another", with: "another-sign-out")

    let setup = Phone("setup")
    audit(setup, "setup", with: "lock-bar")
    setup.open(tab: 1)
    audit(setup, "no-apps")
    setup.open(tab: 2)
    audit(setup, "no-guardians")
    for scene in ["ready", "waiting", "open", "refused", "alone"] {
      audit(Phone(scene), scene, with: "lock-bar")
    }

    let pin = Phone("pin")
    _ = pin.app.keyboards.firstMatch.waitForExistence(timeout: 30)
    audit(pin, "pin", with: "pin")
    pin.type(Phone.pin, in: "pin")
    audit(pin, "opened", with: "opened-done")

    let guarding = Phone("guarding")
    audit(guarding, "guarding", with: "lock-bar")
    guarding.tap("lock-bar")
    audit(guarding, "ask", with: "send-request")

    let rules = Phone("rules")
    audit(rules, "rules", with: "lock-bar")
    rules.open(tab: 1)
    audit(rules, "apps")
    rules.tap("add-app")
    audit(rules, "add-app")
    rules.tap("custom-app")
    audit(rules, "custom-app", with: "app-name")

    let people = Phone("rules")
    people.open(tab: 2)
    audit(people, "guardians")
    people.tap("invite")
    audit(people, "invite", with: "guardian-name")

    let settings = Phone("guarding")
    settings.open(tab: 3)
    audit(settings, "settings")
    settings.app.swipeUp()
    audit(settings, "settings-more")

    let folder = URL(filePath: ProcessInfo.processInfo.environment["SHOTS"] ?? "/tmp")
    try found.joined(separator: "\n")
      .write(to: folder.appending(path: "audit-\(look).txt"), atomically: true, encoding: .utf8)
  }
}
