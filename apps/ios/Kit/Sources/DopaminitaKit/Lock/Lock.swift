import Foundation

/// A lock, as the server tells it to its owner.
public struct Lock: Codable, Equatable, Sendable {
  public var ownerId: String
  /// The server's clock when it answered.
  public var now: Date
  public var lock: Keys
  public var blocks: [Block]
  public var guardians: [Guardian]
  /// The last one made, whatever became of it.
  public var request: Request?
  public var devices: [Device]

  public struct Keys: Codable, Equatable, Sendable {
    /// Whether the guardians hold them. Nothing is blocked before.
    public var isOn: Bool
    public var lockedAt: Date?
    public var changesUntil: Date?

    public init(isOn: Bool, lockedAt: Date? = nil, changesUntil: Date? = nil) {
      self.isOn = isOn
      self.lockedAt = lockedAt
      self.changesUntil = changesUntil
    }
  }

  public init(
    ownerId: String, now: Date, lock: Keys, blocks: [Block] = [], guardians: [Guardian] = [],
    request: Request? = nil, devices: [Device] = []
  ) {
    self.ownerId = ownerId
    self.now = now
    self.lock = lock
    self.blocks = blocks
    self.guardians = guardians
    self.request = request
    self.devices = devices
  }
}

/// Something the owner put out of reach: a known service, or sites and apps of their own.
public struct Block: Codable, Equatable, Identifiable, Sendable {
  public var id: String
  public var name: String
  public var service: Service
  /// Each covers its subdomains.
  public var domains: [String]
  /// Whether apps were chosen for it on an iPhone.
  public var onPhone: Bool
  public var openUntil: Date?
  /// The request that keeps it open: closing that one locks it again.
  public var openRequestId: String?

  public init(
    id: String, name: String, service: Service, domains: [String] = [], onPhone: Bool = false,
    openUntil: Date? = nil, openRequestId: String? = nil
  ) {
    self.id = id
    self.name = name
    self.service = service
    self.domains = domains
    self.onPhone = onPhone
    self.openUntil = openUntil
    self.openRequestId = openRequestId
  }
}

/// A friend who holds a key, as the owner sees them.
public struct Guardian: Codable, Equatable, Identifiable, Sendable {
  public enum Reach: String, Codable, Sendable {
    case push, email
  }

  public struct Browser: Codable, Equatable, Sendable {
    public var label: String
    public var lastSeenAt: Date

    public init(label: String, lastSeenAt: Date) {
      self.label = label
      self.lastSeenAt = lastSeenAt
    }
  }

  public var id: String
  public var name: String
  public var character: Plush
  public var joinedAt: Date?
  public var inviteExpiresAt: Date?
  /// How a request reaches them; nil when nothing does unless the owner tells them.
  public var reach: Reach?
  public var browsers: [Browser]

  public init(
    id: String, name: String, character: Plush, joinedAt: Date? = nil,
    inviteExpiresAt: Date? = nil, reach: Reach? = nil, browsers: [Browser] = []
  ) {
    self.id = id
    self.name = name
    self.character = character
    self.joinedAt = joinedAt
    self.inviteExpiresAt = inviteExpiresAt
    self.reach = reach
    self.browsers = browsers
  }
}

/// One time of asking the guardians.
public struct Request: Codable, Equatable, Identifiable, Sendable {
  public enum Kind: String, Codable, Sendable {
    case open, change
  }

  public enum Status: String, Codable, Sendable {
    case waiting, opened, declined, cancelled
  }

  public enum Source: String, Codable, Sendable {
    case iphone, chrome, web
  }

  public enum Opener: String, Codable, Sendable {
    case pin, wait
  }

  /// What was asked for, as it was called when it was asked.
  public struct Thing: Codable, Equatable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var service: Service

    public init(id: String, name: String, service: Service) {
      self.id = id
      self.name = name
      self.service = service
    }
  }

  public struct Answer: Codable, Equatable, Sendable {
    public enum Word: String, Codable, Sendable {
      case yes, no
    }

    public var guardianId: String
    public var answer: Word
    public var message: String
    public var answeredAt: Date
    public var pinUntil: Date?

    public init(
      guardianId: String, answer: Word, message: String = "", answeredAt: Date,
      pinUntil: Date? = nil
    ) {
      self.guardianId = guardianId
      self.answer = answer
      self.message = message
      self.answeredAt = answeredAt
      self.pinUntil = pinUntil
    }
  }

  public var id: String
  public var kind: Kind
  public var status: Status
  /// Empty for a change of the rules.
  public var blocks: [Thing]
  public var minutes: Int
  public var reason: String
  public var source: Source
  public var createdAt: Date
  public var answers: [Answer]
  /// When it opens without a PIN; nil once somebody said no, or it is over.
  public var aloneAt: Date?
  /// When the guardians may be reminded; nil when they may be now.
  public var nextNudgeAt: Date?
  public var openedAt: Date?
  public var openedBy: Opener?
  public var openUntil: Date?

  public init(
    id: String, kind: Kind = .open, status: Status = .waiting, blocks: [Thing] = [],
    minutes: Int = 15, reason: String = "", source: Source = .iphone, createdAt: Date,
    answers: [Answer] = [], aloneAt: Date? = nil, nextNudgeAt: Date? = nil,
    openedAt: Date? = nil, openedBy: Opener? = nil, openUntil: Date? = nil
  ) {
    self.id = id
    self.kind = kind
    self.status = status
    self.blocks = blocks
    self.minutes = minutes
    self.reason = reason
    self.source = source
    self.createdAt = createdAt
    self.answers = answers
    self.aloneAt = aloneAt
    self.nextNudgeAt = nextNudgeAt
    self.openedAt = openedAt
    self.openedBy = openedBy
    self.openUntil = openUntil
  }
}

/// An iPhone or a Chrome that keeps the lock.
public struct Device: Codable, Equatable, Identifiable, Sendable {
  public enum Kind: String, Codable, Sendable {
    case iphone, chrome
  }

  public enum State: String, Codable, Sendable {
    case on, off, quiet, gone
  }

  public var id: String
  public var kind: Kind
  public var name: String
  public var state: State
  public var lastSeenAt: Date

  public init(id: String, kind: Kind, name: String, state: State, lastSeenAt: Date) {
    self.id = id
    self.kind = kind
    self.name = name
    self.state = state
    self.lastSeenAt = lastSeenAt
  }
}
