import Foundation
import Observation

/// Typing a PIN: it is tried as soon as it is whole.
@MainActor
@Observable
public final class PinPad {
  public private(set) var digits = ""
  public private(set) var isTrying = false
  public private(set) var problem: String?
  /// Goes up with every wrong one, for what shakes.
  public private(set) var misses = 0

  private let copy: Copy

  public init(copy: Copy) { self.copy = copy }

  /// Somebody gave a new PIN: what was wrong with the last one is over.
  public func start() { problem = nil }

  /// Takes what is in the field now. What is not a number is left out, so a
  /// PIN pasted with its sentence works too.
  public func type(_ text: String, try open: (String) async throws -> Void) async {
    guard !isTrying else { return }
    let typed = String(text.filter { $0.isASCII && $0.isNumber }.prefix(Limits.pinLength))
    guard typed != digits else { return }
    digits = typed
    if !typed.isEmpty { problem = nil }
    guard typed.count == Limits.pinLength else { return }

    isTrying = true
    defer { isTrying = false }
    do {
      try await open(typed)
    } catch is CancellationError {
      return
    } catch {
      problem = copy.text(for: error)
      misses += 1
    }
    digits = ""
  }
}
