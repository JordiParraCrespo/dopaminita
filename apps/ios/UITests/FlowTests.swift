import XCTest

/// What a person does with the app, from end to end, with guardians who answer
/// by themselves.
@MainActor
final class FlowTests: XCTestCase {
  override func setUp() async throws { continueAfterFailure = false }

  func testFromNothingToHandingOverTheKeys() {
    let phone = Phone("setup", answers: 1)
    phone.tap("allow-screen-time")
    phone.tap("setup-add-app")
    phone.tap("add-x")
    phone.tap("add-instagram")
    phone.picture("flow/1-adding")
    phone.tap("added")
    phone.sees("who holds the key")

    phone.tap("setup-invite")
    phone.type("Mum", in: "guardian-name")
    phone.picture("flow/2-inviting")
    phone.tap("make-link")
    phone.picture("flow/3-the-link")
    phone.tap("link-done")

    phone.sees("Ready")
    phone.picture("flow/4-ready")
    phone.tap("hand-over")
    phone.tap(button: "Hand them over")
    XCTAssertTrue(phone["hand-over"].waitForNonExistence(timeout: 10))
    phone.picture("flow/5-on-guard")
  }

  func testAskingForAPin() {
    let phone = Phone("guarding", answers: 2)
    phone.tap("lock-bar")
    phone.tap(button: "X")
    phone.type("I want to answer one message", in: "reason")
    phone.picture("flow/6-asking")
    phone.tap("send-request")

    phone.type(Phone.pin, in: "pin")
    phone.tap("opened-done")
    phone.picture("flow/7-open")
    phone.tap("close-now")
    XCTAssertTrue(phone["close-now"].waitForNonExistence(timeout: 10))
  }

  func testAWrongPinOpensNothingAndTheRightOneStillDoes() {
    let phone = Phone("pin")
    phone.type("1111", in: "pin")
    phone.sees("4 tries left")
    phone.picture("flow/8-wrong-pin")
    phone.type(Phone.pin, in: "pin")
    XCTAssertTrue(phone["opened-done"].waitForExistence(timeout: 10))
    phone.picture("flow/9-opened")
  }

  func testSigningInAndOut() {
    let phone = Phone("welcome")
    phone.tap("welcome-sign-in")
    phone.type("ada@example.com", in: "email")
    phone.type("wrong", in: "password")
    phone.tap("sign-in")
    XCTAssertTrue(phone["problem"].waitForExistence(timeout: 10))
    phone.type("correct-horse", in: "password")
    phone.tap("sign-in")
    phone.sees("Ada")

    phone.open(tab: 3)
    phone.tap("sign-out")
    phone.tap(
      phone.app.buttons.matching(NSPredicate(format: "label == 'Sign out'")).element(boundBy: 1))
    XCTAssertTrue(phone["welcome-start"].waitForExistence(timeout: 10))
  }

  func testItStartsWithoutAMadeUpLock() {
    let phone = Phone(nil)
    XCTAssertTrue(phone["welcome-start"].waitForExistence(timeout: 20))
  }
}
