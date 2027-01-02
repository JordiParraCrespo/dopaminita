import Foundation

/// What is left to do before the guardians can take the keys.
public enum SetupStep: Int, CaseIterable, Comparable, Sendable {
  case screenTime, apps, guardians, handOver

  public static func < (one: SetupStep, other: SetupStep) -> Bool { one.rawValue < other.rawValue }
}

extension Lock {
  /// The step a person is at. Each shows once the one before is done, and
  /// everything can be changed until the keys are handed over.
  public func setupStep(protection: Protection?) -> SetupStep {
    if protection == .off && blocks.isEmpty && guardians.isEmpty { return .screenTime }
    if blocks.isEmpty { return .apps }
    if guardians.isEmpty { return .guardians }
    return .handOver
  }
}
