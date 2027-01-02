import XCTest

/// TEMPORARY: whether the app ever stops answering, over hundreds of launches.
@MainActor
final class StallTests: Walk {
  func testOpeningItOverAndOver() {
    let others = ["waiting", "open", "refused", "alone", "setup", "guarding", "rules"]
    for round in 0..<50 {
      for scene in ["ready", others[round % others.count]] {
        let start = Date()
        let phone = Phone(scene, language: "es")
        XCTAssertTrue(phone["lock-bar"].waitForExistence(timeout: 20), scene)
        print("OPENED \(round) \(scene) \(Int(Date().timeIntervalSince(start) * 1000)) ms")
      }
    }
  }
}
