import DopaminitaKit
import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

/// A clock that can be behind the real one, to live a few days in an instant.
public final class SceneClock: @unchecked Sendable {
  private let lock = NSLock()
  private var behind: TimeInterval = 0

  public init() {}

  public var now: Date { lock.withLock { Date(timeIntervalSinceNow: -behind) } }

  /// So many minutes before now.
  func go(back minutes: Double) { lock.withLock { behind = minutes * 60 } }
}

/// A lock with a past, for looking at the app in the simulator and for its
/// pictures. What happened in it went through the same rules as anything else.
public enum LockScene: String, CaseIterable, Sendable {
  /// Nobody is signed in.
  case welcome
  /// A new account.
  case setup
  /// Everything chosen, and one guardian who accepted: the keys can be handed over.
  case ready
  case guarding
  /// Two guardians were asked just now.
  case waiting
  /// One of them has a PIN: 4271.
  case pin
  case open
  /// Everybody said no.
  case refused
  /// The rules can be changed.
  case rules
  /// A day went by.
  case alone
  /// Somebody else's guardians hold the keys of this phone.
  case another

  /// What the guardians read out in every scene.
  public static let guardiansPin = "4271"

  /// A server where it happened to the phone with this memory.
  public func stage(
    _ language: Copy.Language, for memory: Memory, clock: SceneClock = SceneClock()
  ) -> Stage {
    let ada = Profile(
      id: "6D0B5C1E-4C1F-4E43-9E0B-2B8E5C9A0000", email: "ada@example.com", firstName: "Ada",
      lastName: "Byron")
    let token = self == .welcome ? nil : "scene"
    let fake = FakeServer(
      person: .init(profile: ada, password: "correct-horse"),
      lock: Lock(ownerId: ada.id, now: clock.now, lock: .init(isOn: false)),
      signedInWith: token, clock: { clock.now })
    if self == .another {
      memory.snapshot = Snapshot(
        readAt: clock.now,
        lock: Lock(ownerId: UUID().uuidString, now: clock.now, lock: .init(isOn: true)))
    }
    let past = Task {
      do {
        try await play(
          on: fake,
          as: Server(address: Stage.address, transport: fake, tokens: MemoryToken(token)),
          memory, clock, Lines(language))
      } catch {
        assertionFailure("\(self) did not happen: \(error)")
      }
      clock.go(back: 0)
    }
    return Stage(fake: fake, past: past, token: MemoryToken(token), clock: clock)
  }

  private func play(
    on fake: FakeServer, as phone: Server, _ memory: Memory, _ clock: SceneClock, _ lines: Lines
  ) async throws {
    guard ![.welcome, .setup, .another].contains(self) else { return }
    let day: Double = 24 * 60

    clock.go(back: 3 * day + 40)
    var ids: [String] = []
    _ = try await phone.register(
      NewDevice(name: "iPhone", installId: memory.installId, protection: .on, version: "1.0.0"))
    for service in [Service.x, .instagram, .tiktok, .youtube] {
      let id = try await phone.addBlock(service, name: service.name)
      memory.choices[id] = Data(service.name.utf8)
      ids.append(id)
    }
    let mum = try await phone.inviteGuardian(
      name: lines.mum, character: Plush(rawValue: "mar"), locale: "en"
    ).id
    let bruna = try await phone.inviteGuardian(
      name: "Bruna", character: Plush(rawValue: "bruna"), locale: "en"
    ).id
    clock.go(back: 3 * day + 20)
    await fake.accept(mum)
    if self == .ready { return }
    await fake.accept(bruna)
    // It has looked in ever since, so it was last seen a moment ago.
    await fake.change { [seen = clock.now.addingTimeInterval(3 * day * 60)] lock in
      lock.devices.append(
        Device(id: UUID().uuidString, kind: .chrome, name: "Chrome", state: .on, lastSeenAt: seen))
    }
    clock.go(back: 3 * day + 10)
    try await phone.handOver()

    // Once it went well, and once it did not.
    clock.go(back: 2 * day)
    try await open([ids[0]], 15, lines.reasons[0], by: mum, fake, phone)
    clock.go(back: 2 * day - 9)
    try await close(fake, phone)
    clock.go(back: day + 3)
    _ = try await phone.make(.open([ids[1]], minutes: 30, reason: lines.reasons[1]))
    clock.go(back: day + 1)
    await fake.decline(mum, "walk")
    clock.go(back: day)
    try await cancel(fake, phone)
    clock.go(back: 0)

    switch self {
    case .welcome, .setup, .ready, .guarding, .another: break
    case .waiting:
      clock.go(back: 1)
      _ = try await phone.make(.open([ids[0]], minutes: 30, reason: lines.reasons[2]))
    case .pin:
      clock.go(back: 2)
      _ = try await phone.make(.open([ids[0]], minutes: 30, reason: lines.reasons[2]))
      clock.go(back: 1)
      await fake.approve(bruna, pin: Self.guardiansPin)
    case .open:
      clock.go(back: 6)
      try await open([ids[0]], 30, lines.reasons[2], by: mum, fake, phone)
    case .refused:
      clock.go(back: 5)
      _ = try await phone.make(.open([ids[3]], minutes: 60, reason: ""))
      clock.go(back: 3)
      await fake.decline(mum, "later")
      clock.go(back: 2)
      await fake.decline(bruna, lines.no)
    case .rules:
      clock.go(back: 4)
      _ = try await phone.make(.change(reason: lines.reasons[3]))
      await fake.approve(mum, pin: Self.guardiansPin)
      clock.go(back: 3)
      try await openNow(fake, phone)
    case .alone:
      clock.go(back: day + 2)
      _ = try await phone.make(.open([ids[0]], minutes: 30, reason: lines.reasons[2]))
    }
  }

  private func open(
    _ ids: [String], _ minutes: Int, _ reason: String, by guardianId: String, _ fake: FakeServer,
    _ phone: Server
  ) async throws {
    _ = try await phone.make(.open(ids, minutes: minutes, reason: reason))
    await fake.approve(guardianId, pin: Self.guardiansPin)
    try await openNow(fake, phone)
  }

  private func openNow(_ fake: FakeServer, _ phone: Server) async throws {
    guard let request = await fake.lock.request else { return }
    try await phone.open(request.id, pin: Self.guardiansPin)
  }

  private func close(_ fake: FakeServer, _ phone: Server) async throws {
    guard let request = await fake.lock.request else { return }
    try await phone.close(request.id)
  }

  private func cancel(_ fake: FakeServer, _ phone: Server) async throws {
    guard let request = await fake.lock.request else { return }
    try await phone.cancel(request.id)
  }
}

/// A scene that is on.
public struct Stage: Transport {
  static let address = URL(string: "https://dopaminita.example")!

  public let fake: FakeServer
  /// Nobody is let in before it is over.
  let past: Task<Void, Never>
  public let token: MemoryToken
  public let clock: SceneClock

  public func carry(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
    await past.value
    return try await fake.carry(request)
  }

  public func server() -> Server { Server(address: Self.address, transport: self, tokens: token) }
}

/// What people say in the scenes, which is in no product.
private struct Lines {
  let mum: String
  let reasons: [String]
  let no: String

  init(_ language: Copy.Language) {
    switch language {
    case .en:
      mum = "Mum"
      reasons = [
        "A friend sent me a thread", "I am bored", "I want to answer one message",
        "I want to add Reddit's other address",
      ]
      no = "You told me you would read tonight 📚"
    case .es:
      mum = "Mamá"
      reasons = [
        "Me han pasado un hilo", "Me aburro", "Quiero contestar un mensaje",
        "Quiero añadir la otra dirección de Reddit",
      ]
      no = "Me dijiste que hoy leerías 📚"
    }
  }
}
