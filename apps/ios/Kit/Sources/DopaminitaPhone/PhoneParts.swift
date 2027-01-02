#if os(iOS)
  import DopaminitaKit
  import Foundation

  /// Everything wired up, for the app and for each of its extensions.
  public struct PhoneParts: Sendable {
    public let memory: Memory
    public let server: Server
    public let engine: any Engine
    public let keeper: Keeper
    public let copy: Copy

    /// In an extension the language comes from the app, which iOS lets have one of its own.
    public init(language: Copy.Language? = nil) {
      memory = Memory(GroupShelf())
      copy = Copy(
        language ?? memory.language ?? Copy.preferred(among: Bundle.main.preferredLocalizations))
      server = Server(address: Build.api, transport: NetworkTransport(), tokens: KeychainToken())
      #if targetEnvironment(simulator)
        engine = NoEngine()
      #else
        engine = ScreenTimeEngine()
      #endif
      keeper = Keeper(
        server: server, memory: memory, engine: engine, teller: NotificationTeller(),
        phone: ThisPhone(name: "iPhone", version: Build.version), copy: copy)
    }
  }

  #if targetEnvironment(simulator)
    /// The simulator has no Screen Time: everything works but the blocking.
    private struct NoEngine: Engine {
      func protection() async -> Protection { .on }
      func shut(_ plan: ShieldPlan) {}
      func wake(at moments: [Date]) {}
      func loosens(_ old: Data, to new: Data) -> Bool { false }
      func count(_ choices: [Data]) -> Int { choices.count }
    }
  #endif
#endif
