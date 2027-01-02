import Foundation

extension Copy {
  /// What went wrong, and what to do about it.
  public func text(for error: any Error) -> String {
    let copy = self
    switch error as? Failure {
    case .unreachable: return copy("errors.unreachable")
    case .signedOut: return copy("errors.byCode.SESSION_EXPIRED")
    case .refused(let problem):
      return pinText(for: problem) ?? existing("errors.byCode.\(problem.code)")
        ?? copy("errors.fallback")
    case .unreadable, nil: return copy("errors.fallback")
    }
  }

  /// What was wrong with a PIN, said so that the next step is clear.
  private func pinText(for problem: Problem) -> String? {
    let copy = self
    switch problem.code {
    case "REQUEST_005": return copy("lock.request.pinBurned")
    case "REQUEST_004":
      guard let left = problem.attemptsLeft, left > 0 else { return copy("lock.request.pinBurned") }
      return copy("lock.request.pinWrong", count: left)
    default: return nil
    }
  }
}

extension Failure {
  public var code: String? {
    if case .refused(let problem) = self { problem.code } else { nil }
  }
}
