import XCTest

/// The app with a made-up lock in it: a `LockScene`, by its name.
@MainActor
struct Phone {
  static let pin = "4271"

  let app = XCUIApplication()

  init(_ scene: String?, language: String = "en", answers: Double? = nil) {
    if let scene { app.launchEnvironment["DEMO"] = scene }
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
    // What is still moving in is there before it can be tapped.
    _ = element.wait(for: \.isHittable, toEqual: true, timeout: 5)
    element.tap()
  }

  func type(_ text: String, in name: String, file: StaticString = #filePath, line: UInt = #line) {
    tap(name, file: file, line: line)
    self[name].typeText(text)
  }

  func sees(_ text: String, file: StaticString = #filePath, line: UInt = #line) {
    let found = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", text))
      .firstMatch
    XCTAssertTrue(
      found.waitForExistence(timeout: 20), "Nothing says \(text)", file: file, line: line)
  }

  /// The tabs, from the left.
  func open(tab: Int) { app.tabBars.buttons.element(boundBy: tab).tap() }

  /// A picture of the whole screen, in the folder `SHOTS`, once it is still.
  func picture(_ name: String) {
    guard let folder = ProcessInfo.processInfo.environment["SHOTS"] else { return }
    Thread.sleep(forTimeInterval: 1.5)
    let file = URL(filePath: folder).appending(path: "\(name).png")
    try? FileManager.default.createDirectory(
      at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
    try? XCUIScreen.main.screenshot().pngRepresentation.write(to: file)
  }
}
