import Foundation

public struct InviteLink: Codable, Equatable, Sendable {
  /// The guardian it makes, or brings back.
  public var id: String
  public var url: URL
  public var expiresAt: Date

  public init(id: String, url: URL, expiresAt: Date) {
    self.id = id
    self.url = url
    self.expiresAt = expiresAt
  }
}

/// What the owner asks their guardians for.
public struct Ask: Codable, Equatable, Sendable {
  public var kind: Request.Kind
  public var blockIds: [String]
  public var minutes: Int
  public var reason: String
  public var source: Request.Source

  public static func open(_ blockIds: [String], minutes: Int, reason: String) -> Ask {
    Ask(kind: .open, blockIds: blockIds, minutes: minutes, reason: reason, source: .iphone)
  }

  public static func change(reason: String) -> Ask {
    Ask(
      kind: .change, blockIds: [], minutes: Limits.openMinutes[0], reason: reason, source: .iphone)
  }
}

/// Whether Screen Time lets the app block.
public enum Protection: String, Codable, Sendable {
  case on, off
}

public struct NewDevice: Codable, Equatable, Sendable {
  public var kind: Device.Kind = .iphone
  public var name: String
  public var installId: UUID
  public var protection: Protection
  public var version: String

  public init(name: String, installId: UUID, protection: Protection, version: String) {
    self.name = name
    self.installId = installId
    self.protection = protection
    self.version = version
  }
}

extension Server {
  private struct Made: Decodable { var id: String }

  public func lock() async throws -> Lock { try await ask(.get, "api/v1/lock") }

  /// Gives the guardians the keys, and ends the time they gave to change the rules.
  public func handOver() async throws { try await tell(.post, "api/v1/lock/hand-over") }

  public func turnOff() async throws { try await tell(.delete, "api/v1/lock") }

  // MARK: What is blocked

  @discardableResult
  public func addBlock(_ service: Service, name: String, domains: [String]? = nil) async throws
    -> String
  {
    struct Body: Encodable {
      var service: Service
      var name: String
      var domains: [String]?
    }
    return try await ask(
      .post, "api/v1/blocks", body: Body(service: service, name: name, domains: domains),
      as: Made.self
    ).id
  }

  public func editBlock(
    _ id: String, name: String? = nil, domains: [String]? = nil, onPhone: Bool? = nil
  ) async throws {
    struct Body: Encodable {
      var name: String?
      var domains: [String]?
      var onPhone: Bool?
    }
    try await tell(
      .patch, "api/v1/blocks/\(id)", body: Body(name: name, domains: domains, onPhone: onPhone))
  }

  public func removeBlock(_ id: String) async throws {
    try await tell(.delete, "api/v1/blocks/\(id)")
  }

  // MARK: Who holds the keys

  public func inviteGuardian(name: String, character: Plush, locale: String) async throws
    -> InviteLink
  {
    struct Body: Encodable {
      var name: String
      var character: Plush
      var locale: String
    }
    return try await ask(
      .post, "api/v1/guardians", body: Body(name: name, character: character, locale: locale))
  }

  public func editGuardian(_ id: String, name: String, character: Plush) async throws {
    struct Body: Encodable {
      var name: String
      var character: Plush
    }
    try await tell(.patch, "api/v1/guardians/\(id)", body: Body(name: name, character: character))
  }

  public func renewInvite(_ id: String) async throws -> InviteLink {
    try await ask(.post, "api/v1/guardians/\(id)/invite")
  }

  public func removeGuardian(_ id: String) async throws {
    try await tell(.delete, "api/v1/guardians/\(id)")
  }

  // MARK: Asking them

  @discardableResult
  public func make(_ request: Ask) async throws -> String {
    try await ask(.post, "api/v1/requests", body: request, as: Made.self).id
  }

  /// Without a PIN once nobody answered for a day.
  public func open(_ requestId: String, pin: String?) async throws {
    struct Body: Encodable { var pin: String? }
    try await tell(.post, "api/v1/requests/\(requestId)/open", body: Body(pin: pin))
  }

  public func nudge(_ requestId: String) async throws {
    try await tell(.post, "api/v1/requests/\(requestId)/nudge")
  }

  public func cancel(_ requestId: String) async throws {
    try await tell(.post, "api/v1/requests/\(requestId)/cancel")
  }

  public func close(_ requestId: String) async throws {
    try await tell(.post, "api/v1/requests/\(requestId)/close")
  }

  // MARK: Where it is kept

  public func register(_ device: NewDevice) async throws -> String {
    try await ask(.post, "api/v1/devices", body: device, as: Made.self).id
  }

  public func checkIn(_ deviceId: String, protection: Protection, version: String) async throws {
    struct Body: Encodable {
      var protection: Protection
      var version: String
    }
    try await tell(
      .post, "api/v1/devices/\(deviceId)/check-in",
      body: Body(protection: protection, version: version))
  }

  public func forgetDevice(_ id: String) async throws {
    try await tell(.delete, "api/v1/devices/\(id)")
  }

  /// Whether somebody deleted their account, which a phone has to hear also
  /// when nobody is signed in on it. No answer is a no.
  public func hasLeft(_ ownerId: String) async -> Bool {
    struct Farewell: Decodable { var leftAt: Date? }
    let farewell: Farewell? = try? await ask(.get, "api/v1/farewells/\(ownerId)")
    return farewell?.leftAt != nil
  }

  // MARK: What happened

  public func activity(before: String? = nil, limit: Int = 30) async throws -> ActivityPage {
    var query = ["limit": String(limit)]
    query["before"] = before
    return try await ask(.get, "api/v1/activity", query: query)
  }
}
