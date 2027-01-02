import Foundation
import Observation

/// Something a person asked for that is on its way, for the button that started
/// it: it waits, and says what went wrong.
@MainActor
@Observable
public final class Attempt {
  public private(set) var isRunning = false
  public var problem: String?

  public init() {}

  /// Answers whether it worked. Asked again while it runs, it does nothing.
  @discardableResult
  public func run(_ copy: Copy, _ work: () async throws -> Void) async -> Bool {
    guard !isRunning else { return false }
    isRunning = true
    problem = nil
    defer { isRunning = false }
    do {
      try await work()
      return true
    } catch is CancellationError {
      return false
    } catch LockStore.ChoiceProblem.loosens {
      problem = copy("iphone.choose.loosens")
    } catch LockStore.ChoiceProblem.tooMany {
      problem = copy("iphone.choose.tooMany")
    } catch {
      problem = copy.text(for: error)
    }
    return false
  }
}
