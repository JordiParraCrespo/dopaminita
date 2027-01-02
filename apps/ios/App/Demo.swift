#if DEBUG
  import DopaminitaFakes
  import DopaminitaKit
  import DopaminitaPhone
  import Foundation

  /// The app with a made-up lock in it, for the simulator, where nothing can be
  /// blocked: `DEMO` names a `LockScene`. With `DEMO_ANSWERS`, the guardians
  /// answer by themselves so many seconds after they are asked, and with
  /// `DEMO_STILL` no plush breathes.
  @MainActor
  enum Demo {
    static func app() -> AppModel? {
      let environment = ProcessInfo.processInfo.environment
      guard let scene = environment["DEMO"].flatMap(LockScene.init(rawValue:)) else { return nil }
      let copy = Copy(Copy.preferred(among: Bundle.main.preferredLocalizations))
      let memory = Memory(MemoryShelf())
      let stage = scene.stage(copy.language, for: memory)
      if let seconds = environment["DEMO_ANSWERS"].flatMap(Double.init) {
        Task { await stage.fake.answerAlone(after: seconds) }
      }

      let engine = StandInEngine(scene == .setup ? .off : .on)
      let server = stage.server()
      let clock: @Sendable () -> Date = { stage.clock.now }
      let keeper = Keeper(
        server: server, memory: memory, engine: engine, teller: StandInTeller(),
        phone: ThisPhone(name: "iPhone", version: Build.version), copy: copy, clock: clock)
      let follower = LockFollower(copy: copy)
      let store = LockStore(
        server: server, keeper: keeper, memory: memory, engine: engine, copy: copy, clock: clock
      ) { follower.follow($0) }
      return AppModel(
        store: store, access: GrantedAccess(engine: engine),
        isStill: environment["DEMO_STILL"] != nil)
    }
  }

  /// Everything iOS could be asked for, allowed without asking.
  private struct GrantedAccess: PhoneAccess {
    let engine: StandInEngine

    func askForScreenTime() async throws { engine.set(.on) }
    func askForNotifications() async -> Bool { true }
    func hasNotifications() async -> Bool? { true }
  }
#endif
