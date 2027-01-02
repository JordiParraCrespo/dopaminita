import UIKit
import XCTest

/// Stops at the first thing that is wrong, and keeps a picture of it.
@MainActor
class Walk: XCTestCase {
  override func setUp() async throws { continueAfterFailure = false }

  nonisolated override func record(_ issue: XCTIssue) {
    let test = name.filter(\.isLetter)
    MainActor.assumeIsolated { Phone.picture("failed/\(test)") }
    super.record(issue)
  }
}

/// The app with a made-up lock in it: a `LockScene`, by its name.
@MainActor
struct Phone {
  static let pin = "4271"

  let app = XCUIApplication()
  /// Everything around it: the Home Screen, the Dynamic Island, the alerts of iOS.
  let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  private let screen = CGRect(origin: .zero, size: XCUIScreen.main.screenshot().image.size)

  init(_ scene: String?, language: String = "en", answers: Double? = nil) {
    if let scene { app.launchEnvironment = ["DEMO": scene, "DEMO_STILL": "1"] }
    if let answers { app.launchEnvironment["DEMO_ANSWERS"] = String(answers) }
    app.launchArguments = [
      "-AppleLanguages", "(\(language))", "-AppleLocale", language == "es" ? "es_ES" : "en_GB",
    ]
    app.launch()
  }

  /// Whatever it is, by the name the app gives it for this.
  subscript(_ name: String) -> XCUIElement {
    app.descendants(matching: .any).matching(identifier: name).firstMatch
  }

  /// A guardian may be on their way, so it waits.
  func tap(_ name: String, file: StaticString = #filePath, line: UInt = #line) {
    tap(self[name], file: file, line: line)
  }

  func tap(button title: String, file: StaticString = #filePath, line: UInt = #line) {
    tap(app.buttons[title].firstMatch, file: file, line: line)
  }

  func tap(_ element: XCUIElement, file: StaticString = #filePath, line: UInt = #line) {
    XCTAssertTrue(
      element.waitForExistence(timeout: 20), "There is no \(element)", file: file, line: line)
    // What is still moving in is there before it can be tapped, and then the
    // tap lands on what was under it. Until it is on the screen it must not
    // even be asked whether it can be tapped: XCTest fails the test for that.
    var place = CGRect.null
    for _ in 0..<25 {
      let now = element.frame
      if now == place, !now.isEmpty, screen.intersects(now) { break }
      place = now
      Thread.sleep(forTimeInterval: 0.2)
    }
    _ = element.wait(for: \.isHittable, toEqual: true, timeout: 5)
    element.tap()
  }

  func type(_ text: String, in name: String, file: StaticString = #filePath, line: UInt = #line) {
    tap(name, file: file, line: line)
    self[name].typeText(text)
  }

  /// A password cannot be read back, so what to erase is said.
  func erase(_ text: String, in name: String) {
    tap(name)
    self[name].typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: text.count))
  }

  /// Writes it before what is there. Where in the text a tap lands is up to
  /// iOS, so whatever was before the tap goes, and is written again.
  func prepend(_ text: String, in name: String) {
    let all = self[name].value as? String ?? ""
    erase(all, in: name)
    let left = self[name].value as? String ?? ""
    self[name].typeText(text + (all.hasSuffix(left) ? all.dropLast(left.count) : all[...]))
  }

  func sees(_ text: String, file: StaticString = #filePath, line: UInt = #line) {
    let found = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", text))
      .firstMatch
    XCTAssertTrue(
      found.waitForExistence(timeout: 20), "Nothing says \(text)", file: file, line: line)
  }

  /// iOS offers to keep a password that was typed, over whatever comes next.
  func keepsNoPassword() {
    for owner in [home, app] {
      let no = owner.buttons["Not Now"].firstMatch
      if no.waitForExistence(timeout: 5) { return no.tap() }
    }
  }

  /// The tabs, from the left. A tap is lost while something of iOS is on its
  /// way out over them, so it makes sure, once.
  func open(tab: Int, file: StaticString = #filePath, line: UInt = #line) {
    let button = app.tabBars.buttons.element(boundBy: tab)
    for _ in 0..<2 {
      tap(button, file: file, line: line)
      if button.wait(for: \.isSelected, toEqual: true, timeout: 5) { return }
    }
    XCTFail("Tab \(tab) does not open", file: file, line: line)
  }

  /// A place on the screen, whatever is there: from 0 to 1, from the top left.
  func at(_ x: Double, _ y: Double) -> XCUICoordinate {
    home.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
  }

  /// A picture of the whole screen, in the folder `SHOTS`, once what has to be
  /// in it is there and nothing moves.
  func picture(
    _ name: String, with wanted: String? = nil, file: StaticString = #filePath, line: UInt = #line
  ) {
    if let wanted {
      XCTAssertTrue(
        self[wanted].waitForExistence(timeout: 20), "There is no \(wanted)", file: file, line: line)
    }
    Self.picture(name)
  }

  static func picture(_ name: String) {
    guard let folder = ProcessInfo.processInfo.environment["SHOTS"] else { return }
    Thread.sleep(forTimeInterval: 1.5)
    let file = URL(filePath: folder).appending(path: "\(name).png")
    try? FileManager.default.createDirectory(
      at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
    try? XCUIScreen.main.screenshot().pngRepresentation.write(to: file)
  }
}
