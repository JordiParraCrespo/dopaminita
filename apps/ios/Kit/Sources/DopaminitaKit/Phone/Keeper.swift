import Foundation

/// What is different from one iPhone to the next.
public struct ThisPhone: Sendable {
  public var name: String
  public var version: String

  public init(name: String, version: String) {
    self.name = name
    self.version = version
  }
}

/// Asks for the lock and makes this iPhone agree with it: the app does so while
/// it is open, and the system wakes an extension to do it when it is not.
public actor Keeper {
  public struct Look: Sendable {
    public var snapshot: Snapshot?
    /// Whose lock the server told, which may not be the one this phone keeps.
    public var readOwnerId: String?
    public var failure: Failure?
  }

  private let server: Server
  private let memory: Memory
  private let engine: any Engine
  private let teller: any Teller
  private let phone: ThisPhone
  private let copy: Copy
  private let clock: @Sendable () -> Date
  private var last: Task<Void, Never>?

  public init(
    server: Server, memory: Memory, engine: any Engine, teller: any Teller, phone: ThisPhone,
    copy: Copy, clock: @escaping @Sendable () -> Date = { Date() }
  ) {
    self.server = server
    self.memory = memory
    self.engine = engine
    self.teller = teller
    self.phone = phone
    self.copy = copy
    self.clock = clock
  }

  /// One look at a time, each starting after the one before it ended: whoever
  /// changed the lock and then asks for this knows that what they changed is in
  /// place when it is done.
  @discardableResult
  public func look() async -> Look { await inTurn { await self.lookNow() } }

  /// The account is gone, and its lock with it: everything opens, and nothing
  /// is left of whose phone this was.
  public func letGo() async { await inTurn { await self.letGoNow() } }

  private func inTurn<Result: Sendable>(
    _ work: @escaping @Sendable () async -> Result
  ) async -> Result {
    let before = last
    let turn = Task {
      await before?.value
      return await work()
    }
    last = Task { _ = await turn.value }
    return await turn.value
  }

  /// Puts in place what is already known, for a moment when there is no time
  /// to ask: something that was open has to be shut now.
  public nonisolated func agree(at phoneTime: Date) {
    guard let snapshot = memory.snapshot else { return }
    let now = snapshot.serverTime(phoneTime)
    engine.shut(
      snapshot.lock.shieldPlan(at: now, choices: memory.choices, keepsApps: memory.keepsApps))
    engine.wake(at: snapshot.lock.changes(after: now).map(snapshot.phoneTime))
  }

  private func lookNow() async -> Look {
    let (read, failure) = await read()
    if await isOrphan(read, failure) { await letGoNow() }
    let now = clock()
    let before = memory.snapshot
    let snapshot = settle(before, with: read, at: now)
    if snapshot != before { memory.snapshot = snapshot }

    if let snapshot, snapshot.lock.ownerId == read?.ownerId { forget(goneFrom: snapshot.lock) }
    agree(at: now)
    if let snapshot {
      let serverNow = snapshot.serverTime(now)
      await tell(snapshot, at: serverNow)
      if snapshot.lock.ownerId == read?.ownerId {
        await sayWhatIsChosen(snapshot.lock)
        await report(snapshot.lock, at: now)
      }
    }
    return Look(snapshot: snapshot, readOwnerId: read?.ownerId, failure: failure)
  }

  private func read() async -> (Lock?, Failure?) {
    guard server.isSignedIn else { return (nil, .signedOut) }
    do {
      return (try await server.lock(), nil)
    } catch {
      return (nil, error as? Failure ?? .unreachable)
    }
  }

  /// The account behind the lock that is kept was deleted. Nobody can sign in
  /// to it again and no guardian is left to ask, so what it shut would stay shut.
  private func isOrphan(_ read: Lock?, _ failure: Failure?) async -> Bool {
    guard let owner = memory.snapshot?.lock.ownerId, owner != read?.ownerId,
      failure == nil || failure == .signedOut
    else { return false }
    return await server.hasLeft(owner)
  }

  private func letGoNow() async {
    memory.snapshot = nil
    memory.choices = [:]
    memory.keepsApps = false
    memory.device = nil
    memory.told = []
    engine.shut(.nothing)
    engine.wake(at: [])
    await teller.plan([])
  }

  /// The apps of what is no longer blocked.
  private func forget(goneFrom lock: Lock) {
    let choices = memory.choices
    let kept = choices.filter { id, _ in lock.blocks.contains { $0.id == id } }
    if kept.count < choices.count { memory.choices = kept }
  }

  private func tell(_ snapshot: Snapshot, at now: Date) async {
    let lock = snapshot.lock
    let told = memory.told
    let news = lock.news(at: now, told: told, copy)
    if !news.isEmpty {
      // Written down before it is shown: twice is worse than never, and the app shows it anyway.
      memory.told = lock.stillTold(told) + news.map(\.id)
      await teller.tell(news)
    }
    await teller.plan(lock.plannedNotes(at: now, lag: snapshot.lag, copy))
  }

  /// Which things have their apps chosen here. Only ever a yes: the server
  /// takes a no for loosening, and another iPhone may have them.
  private func sayWhatIsChosen(_ lock: Lock) async {
    for block in lock.blocks where !block.onPhone && memory.choices[block.id] != nil {
      try? await server.editBlock(block.id, onPhone: true)
    }
  }

  private static let checkInEvery: TimeInterval = 30 * 60

  /// Keeps this iPhone on its owner's list of devices, and says whether it can
  /// still block: the guardians are told when it no longer can, and when
  /// nothing is heard of it for too long.
  private func report(_ lock: Lock, at now: Date) async {
    let ownerId = lock.ownerId
    // Allowed to block, and no longer knowing what: iOS forgets the apps when
    // Screen Time is switched off, so switching it on again is not enough.
    let hasForgotten = !lock.forgotten(by: Set(memory.choices.keys)).isEmpty
    let protection = hasForgotten ? .off : await engine.protection()
    if var device = memory.device, device.ownerId == ownerId {
      let isNews = device.protection != protection || device.version != phone.version
      if !isNews, now.timeIntervalSince(device.seenAt) < Self.checkInEvery { return }
      do {
        try await server.checkIn(device.id, protection: protection, version: phone.version)
        (device.protection, device.version, device.seenAt) = (protection, phone.version, now)
        memory.device = device
        return
      } catch let failure as Failure where failure.code == "DEVICE_001" {
        // Forgotten on another screen: it signs up again.
      } catch {
        return
      }
    }
    let new = NewDevice(
      name: phone.name, installId: memory.installId, protection: protection, version: phone.version)
    guard let id = try? await server.register(new) else { return }
    memory.device = .init(
      ownerId: ownerId, id: id, protection: protection, version: phone.version, seenAt: now)
  }
}
