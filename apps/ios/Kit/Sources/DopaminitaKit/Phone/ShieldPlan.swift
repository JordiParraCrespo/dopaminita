import Foundation

/// What this iPhone has to keep shut right now.
public struct ShieldPlan: Equatable, Sendable {
  /// The apps chosen for each thing that is locked, as Apple's picker gave them.
  public var shut: [Data]
  /// The same for what is open. An app in a locked category opens when it was
  /// asked for by itself; one that two things name stays shut until both open.
  public var open: [Data]
  public var domains: [String]
  /// No app can be deleted, this one included.
  public var keepsApps: Bool

  public static let nothing = ShieldPlan(shut: [], open: [], domains: [], keepsApps: false)

  public init(shut: [Data], open: [Data], domains: [String], keepsApps: Bool) {
    self.shut = shut
    self.open = open
    self.domains = domains
    self.keepsApps = keepsApps
  }
}

/// How many sites iOS shuts at once.
private let domainLimit = 50

extension Lock {
  public func shieldPlan(at now: Date, choices: [String: Data], keepsApps: Bool) -> ShieldPlan {
    guard lock.isOn else { return .nothing }
    let locked = lockedBlocks(at: now)
    return ShieldPlan(
      shut: locked.compactMap { choices[$0.id] },
      open: openBlocks(at: now).compactMap { choices[$0.id] },
      domains: Self.domains(of: locked),
      keepsApps: keepsApps && !isLoose(at: now))
  }

  /// The first site of everything before the second of anything: over the
  /// limit, each thing at least loses only its lesser names.
  private static func domains(of blocks: [Block]) -> [String] {
    var domains: [String] = []
    for place in 0..<(blocks.map(\.domains.count).max() ?? 0) {
      for block in blocks where place < block.domains.count {
        let domain = block.domains[place]
        if !domains.contains(domain) { domains.append(domain) }
      }
    }
    return Array(domains.prefix(domainLimit))
  }
}
