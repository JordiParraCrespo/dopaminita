import Foundation
import Observation

/// What every screen shows, and everything a person can do about it.
@MainActor
@Observable
public final class LockStore {
  public enum Phase: Equatable, Sendable {
    /// Nothing is known yet.
    case starting
    case signedOut
    /// Somebody else signed in on a phone that keeps the lock of the first.
    case another
    case ready
  }

  public private(set) var phase = Phase.starting
  /// The lock this phone keeps, signed in or not.
  public private(set) var snapshot: Snapshot?
  /// What is going on, which also changes by itself: see `keepTime`.
  public private(set) var state = LockState.guarding
  /// The server did not answer the last time.
  public private(set) var isAway = false
  /// Newest first.
  public private(set) var story: [Activity] = []
  public private(set) var earlier: String?
  public private(set) var profile: Profile?
  /// Nil until Screen Time said so.
  public private(set) var protection: Protection?
  /// The things that have their apps chosen on this phone.
  public private(set) var chosen: Set<String> = []
  public private(set) var keepsApps = false
  /// Counts the times a request of this phone was opened, for what is worth celebrating.
  public private(set) var openings = 0

  public let copy: Copy
  public let server: Server
  private let keeper: Keeper
  private let memory: Memory
  private let engine: any Engine
  private let clock: @Sendable () -> Date
  private let onChange: @MainActor (Snapshot?) -> Void

  public init(
    server: Server, keeper: Keeper, memory: Memory, engine: any Engine, copy: Copy,
    clock: @escaping @Sendable () -> Date = { Date() },
    onChange: @escaping @MainActor (Snapshot?) -> Void = { _ in }
  ) {
    self.server = server
    self.keeper = keeper
    self.memory = memory
    self.engine = engine
    self.copy = copy
    self.clock = clock
    self.onChange = onChange
    snapshot = memory.snapshot
    chosen = Set(memory.choices.keys)
    keepsApps = memory.keepsApps
    state = snapshot?.lock.state(at: serverTime()) ?? .guarding
    if !server.isSignedIn {
      phase = .signedOut
    } else if snapshot != nil {
      // What was there the last time, at once: the server may take a while, or be away.
      phase = .ready
    }
  }

  public var lock: Lock? { snapshot?.lock }

  /// This phone, on the list of its owner's devices.
  public var deviceId: String? { memory.device?.id }

  /// What has to be chosen again before this phone blocks it.
  public var forgotten: [Block] { lock?.forgotten(by: chosen) ?? [] }

  /// The server's time, which is the one everything about a lock is told in.
  public func serverTime(_ phoneTime: Date? = nil) -> Date {
    let phoneTime = phoneTime ?? clock()
    return snapshot?.serverTime(phoneTime) ?? phoneTime
  }

  public func phoneTime(_ serverTime: Date) -> Date {
    snapshot?.phoneTime(serverTime) ?? serverTime
  }

  // MARK: Looking

  public func look() async {
    let look = await keeper.look()
    let before = snapshot
    snapshot = look.snapshot
    isAway = look.failure == .unreachable || look.failure == .unreadable
    protection = await engine.protection()
    chosen = Set(memory.choices.keys)
    keepsApps = memory.keepsApps
    phase = phase(after: look)
    tellTime()
    if snapshot != before { onChange(snapshot) }
    guard phase == .ready, !isAway else { return }
    if profile == nil { profile = try? await server.profile() }
    if story.isEmpty || news(since: before) { await loadStory() }
  }

  private func phase(after look: Keeper.Look) -> Phase {
    if look.failure == .signedOut { return .signedOut }
    if let owner = look.readOwnerId, let kept = look.snapshot?.lock.ownerId, owner != kept {
      return .another
    }
    return look.snapshot == nil ? .starting : .ready
  }

  /// Notices what changes by itself, such as an app whose time is up.
  func tellTime() {
    let next = snapshot?.lock.state(at: serverTime()) ?? .guarding
    guard next != state else { return }
    state = next
    keeper.agree(at: clock())
  }

  /// Keeps up with the clock for as long as it is on the screen.
  public func keepTime() async {
    while !Task.isCancelled {
      tellTime()
      try? await Task.sleep(for: .seconds(1))
    }
  }

  /// Keeps looking for as long as it is on the screen: often while a guardian
  /// may answer.
  public func keepLooking() async {
    while !Task.isCancelled {
      await look()
      let pause: Duration =
        switch (phase, snapshot?.lock.request?.isWaiting) {
        case (.ready, true?): .seconds(4)
        case (.starting, _): .seconds(3)
        default: .seconds(20)
        }
      try? await Task.sleep(for: pause)
    }
  }

  /// Whether something happened that the story does not tell yet. The time of
  /// the answer and when a device was last seen are not that.
  private func news(since before: Snapshot?) -> Bool {
    func told(_ lock: Lock?) -> Lock? {
      var lock = lock
      lock?.now = .distantPast
      for index in lock?.devices.indices ?? 0..<0 { lock?.devices[index].lastSeenAt = .distantPast }
      for index in lock?.guardians.indices ?? 0..<0 { lock?.guardians[index].browsers = [] }
      return lock
    }
    return told(before?.lock) != told(snapshot?.lock)
  }

  private func loadStory() async {
    guard let page = try? await server.activity() else { return }
    // What was read before stays: the page only brings what is new.
    let known = Set(page.items.map(\.id))
    let older = story.filter { !known.contains($0.id) }
    let isContinuous =
      story.isEmpty || page.items.contains { item in story.contains { $0.id == item.id } }
    story = isContinuous ? page.items + older : page.items
    if older.isEmpty || !isContinuous { earlier = page.before }
  }

  public func loadEarlier() async {
    guard let before = earlier, let page = try? await server.activity(before: before) else {
      return
    }
    guard before == earlier else { return }
    story += page.items
    earlier = page.before
  }

  // MARK: Who is signed in

  public func signedIn() async {
    phase = .starting
    profile = nil
    story = []
    earlier = nil
    await look()
  }

  /// What is asleep stays asleep.
  public func signOut() async {
    await server.signOut()
    forgetPerson()
  }

  public func deleteAccount(password: String?) async throws {
    try await server.deleteAccount(password: password)
    // The lock went with the account, so there is nothing left to keep.
    memory.snapshot = nil
    memory.choices = [:]
    memory.device = nil
    memory.keepsApps = false
    engine.shut(.nothing)
    engine.wake(at: [])
    snapshot = nil
    state = .guarding
    chosen = []
    keepsApps = false
    forgetPerson()
    onChange(nil)
  }

  private func forgetPerson() {
    profile = nil
    story = []
    earlier = nil
    phase = .signedOut
  }

  // MARK: Asking

  public func ask(_ ask: Ask) async throws {
    try await act { _ = try await server.make(ask) }
  }

  /// Without a PIN once nobody answered for a day.
  public func open(pin: String?) async throws {
    guard let request = lock?.request else { return }
    try await act { try await server.open(request.id, pin: pin) }
    openings += 1
  }

  public func nudge() async throws {
    guard let request = lock?.request else { return }
    try await act { try await server.nudge(request.id) }
  }

  public func cancel() async throws {
    guard let request = lock?.request else { return }
    try await act { try await server.cancel(request.id) }
  }

  public func close(_ spell: OpenSpell) async throws {
    try await act { try await server.close(spell.requestId) }
  }

  // MARK: The rules

  public func handOver() async throws { try await act { try await server.handOver() } }

  public func turnOff() async throws { try await act { try await server.turnOff() } }

  /// Answers the id of what was added, to choose its apps next.
  @discardableResult
  public func add(_ service: Service, name: String, domains: [String]? = nil) async throws -> String
  {
    var id = ""
    try await act { id = try await server.addBlock(service, name: name, domains: domains) }
    return id
  }

  public func edit(_ block: Block, name: String, domains: [String]) async throws {
    try await act { try await server.editBlock(block.id, name: name, domains: domains) }
  }

  public func remove(_ block: Block) async throws {
    try await act { try await server.removeBlock(block.id) }
  }

  public func invite(name: String, character: Plush, locale: Copy.Language) async throws
    -> InviteLink
  {
    let link = try await server.inviteGuardian(
      name: name, character: character, locale: locale.rawValue)
    await look()
    return link
  }

  public func renewInvite(_ guardian: Guardian) async throws -> InviteLink {
    let link = try await server.renewInvite(guardian.id)
    await look()
    return link
  }

  public func edit(_ guardian: Guardian, name: String, character: Plush) async throws {
    try await act { try await server.editGuardian(guardian.id, name: name, character: character) }
  }

  public func remove(_ guardian: Guardian) async throws {
    try await act { try await server.removeGuardian(guardian.id) }
  }

  public func forget(_ device: Device) async throws {
    try await act { try await server.forgetDevice(device.id) }
  }

  /// Does it, and shows what became of it: also when it was refused, because
  /// then something changed that this screen has not seen.
  private func act(_ work: () async throws -> Void) async throws {
    do {
      try await work()
    } catch {
      await look()
      throw error
    }
    await look()
  }

  // MARK: What only this phone knows

  public enum ChoiceProblem: Error, Equatable {
    /// It leaves out an app that is locked.
    case loosens
    /// More apps than iOS shuts.
    case tooMany
  }

  private static let appLimit = 50

  public func choice(for blockId: String) -> Data? { memory.choices[blockId] }

  /// Which apps a thing is, here. More of them is always fine; fewer needs the
  /// rules open.
  public func choose(_ choice: Data, for blockId: String) async throws {
    if let old = memory.choices[blockId], let lock, !lock.isLoose(at: serverTime()),
      engine.loosens(old, to: choice)
    {
      throw ChoiceProblem.loosens
    }
    let others = memory.choices.filter { $0.key != blockId }.values
    guard engine.count(others + [choice]) <= Self.appLimit else { throw ChoiceProblem.tooMany }
    memory.choices[blockId] = choice
    chosen.insert(blockId)
    await look()
  }

  /// iOS throws the choices away when Screen Time is switched off: what is
  /// left of them shuts nothing.
  public func voidChoices() async {
    memory.choices = [:]
    chosen = []
    await look()
  }

  /// Answers false when the rules are locked and it would loosen them.
  @discardableResult
  public func keepApps(_ keeps: Bool) -> Bool {
    if !keeps, let lock, !lock.isLoose(at: serverTime()) { return false }
    memory.keepsApps = keeps
    keepsApps = keeps
    keeper.agree(at: clock())
    return true
  }

  /// What somebody tapped "ask" on, in front of a locked app, if it was just now.
  public func takeWanted() -> Memory.Wanted? {
    guard let wanted = memory.wanted else { return nil }
    memory.wanted = nil
    return clock().timeIntervalSince(wanted.at) < 5 * 60 ? wanted : nil
  }
}
