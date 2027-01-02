import Foundation

/// Something that happened to a lock.
public struct Activity: Codable, Equatable, Identifiable, Sendable {
  public var id: String
  /// A name and not a case: a kind this version has never heard of is left out of the story.
  public var type: String
  public var data: Details
  public var createdAt: Date

  /// Which of these it has depends on its type.
  public struct Details: Codable, Equatable, Sendable {
    public var requestId: String?
    public var kind: Request.Kind?
    public var blocks: [String]?
    public var minutes: Int?
    public var reason: String?
    public var guardian: String?
    public var character: Plush?
    public var message: String?
    public var device: String?

    public init(
      requestId: String? = nil, kind: Request.Kind? = nil, blocks: [String]? = nil,
      minutes: Int? = nil, reason: String? = nil, guardian: String? = nil,
      character: Plush? = nil, message: String? = nil, device: String? = nil
    ) {
      self.requestId = requestId
      self.kind = kind
      self.blocks = blocks
      self.minutes = minutes
      self.reason = reason
      self.guardian = guardian
      self.character = character
      self.message = message
      self.device = device
    }
  }

  public init(id: String, type: String, data: Details = Details(), createdAt: Date) {
    self.id = id
    self.type = type
    self.data = data
    self.createdAt = createdAt
  }
}

/// One page of the story, newest first.
public struct ActivityPage: Codable, Equatable, Sendable {
  public var items: [Activity]
  /// Asks for the page before this one; nil on the first thing that ever happened.
  public var before: String?

  public init(items: [Activity], before: String? = nil) {
    self.items = items
    self.before = before
  }
}
