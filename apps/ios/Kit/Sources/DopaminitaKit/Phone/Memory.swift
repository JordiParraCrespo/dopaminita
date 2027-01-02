import Foundation

/// Where things are put down by name. On the phone it is the app group, which
/// the app and its extensions share.
public protocol Shelf: Sendable {
  func read(_ name: String) -> Data?
  func write(_ name: String, _ data: Data?)
}

/// What this iPhone remembers between one look at the lock and the next.
///
/// Each thing has a place of its own, because the app and its extensions write
/// at the same time: one file with everything would lose what the other wrote.
public struct Memory: Sendable {
  private let shelf: any Shelf

  public init(_ shelf: any Shelf) { self.shelf = shelf }

  /// The lock this phone keeps.
  public var snapshot: Snapshot? {
    get { value("snapshot") }
    nonmutating set { keep("snapshot", newValue) }
  }

  public struct KnownDevice: Codable, Equatable, Sendable {
    public var ownerId: String
    public var id: String
    public var protection: Protection
    public var version: String
    public var seenAt: Date
  }

  /// This phone as the server knows it.
  public var device: KnownDevice? {
    get { value("device") }
    nonmutating set { keep("device", newValue) }
  }

  /// Made up once, so that signing in again is not a new device.
  public var installId: UUID {
    if let id: UUID = value("install") { return id }
    let id = UUID()
    keep("install", id)
    return id
  }

  /// The apps that were chosen for each thing, as Apple's picker gave them:
  /// which ones they are, nobody else can read.
  public var choices: [String: Data] {
    get { value("choices") ?? [:] }
    nonmutating set { keep("choices", newValue) }
  }

  /// Whether no app at all may be deleted while the guardians hold the keys.
  public var keepsApps: Bool {
    get { value("keepsApps") ?? false }
    nonmutating set { keep("keepsApps", newValue) }
  }

  /// The answers that were told, so that each is told once.
  public var told: [String] {
    get { value("told") ?? [] }
    nonmutating set { keep("told", newValue) }
  }

  /// The language of the app, which its extensions are not told.
  public var language: Copy.Language? {
    get { value("language") }
    nonmutating set { keep("language", newValue) }
  }

  /// What the person tapped "ask" on, in front of a locked app.
  public var wanted: Wanted? {
    get { value("wanted") }
    nonmutating set { keep("wanted", newValue) }
  }

  public struct Wanted: Codable, Equatable, Sendable {
    public var blockId: String?
    public var at: Date

    public init(blockId: String?, at: Date) {
      self.blockId = blockId
      self.at = at
    }
  }

  private func value<Value: Decodable>(_ name: String) -> Value? {
    shelf.read(name).flatMap { try? JSONDecoder().decode(Value.self, from: $0) }
  }

  private func keep<Value: Encodable>(_ name: String, _ value: Value?) {
    shelf.write(name, value.flatMap { try? JSONEncoder().encode($0) })
  }
}
