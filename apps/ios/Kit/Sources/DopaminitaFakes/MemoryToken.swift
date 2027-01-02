import DopaminitaKit
import Foundation

/// A token that is forgotten with the process.
public final class MemoryToken: TokenKeeping, @unchecked Sendable {
  private let lock = NSLock()
  private var value: String?

  public init(_ value: String? = nil) { self.value = value }

  public func token() -> String? { lock.withLock { value } }
  public func keep(_ token: String?) { lock.withLock { value = token } }
}
