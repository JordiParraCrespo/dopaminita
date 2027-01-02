#if os(iOS)
  import DeviceActivity
  import DopaminitaKit
  import FamilyControls
  import Foundation
  import ManagedSettings

  /// Shuts apps and sites with Screen Time.
  public struct ScreenTimeEngine: Engine {
    public init() { _ = launch }

    public func protection() async -> Protection {
      // For a moment after a launch the answer is "not determined", whatever it
      // is, and the guardians would be told that blocking was switched off.
      while !isAllowed, launch.duration(to: .now) < .seconds(2) {
        try? await Task.sleep(for: .milliseconds(200))
      }
      return isAllowed ? .on : .off
    }

    private var isAllowed: Bool {
      // There is more than one way to be approved, and more of them with each iOS.
      let status = AuthorizationCenter.shared.authorizationStatus
      return status != .notDetermined && status != .denied
    }

    public func shut(_ plan: ShieldPlan) {
      let shut = plan.shut.compactMap(FamilyActivitySelection.init(choice:))
      let open = plan.open.compactMap(FamilyActivitySelection.init(choice:))
      let apps = Set(shut.flatMap(\.applicationTokens))
      let sites = Set(shut.flatMap(\.webDomainTokens))
      let categories = Set(shut.flatMap(\.categoryTokens))
      let openApps = Set(open.flatMap(\.applicationTokens)).subtracting(apps)
      let openSites = Set(open.flatMap(\.webDomainTokens)).subtracting(sites)

      let store = ManagedSettingsStore(named: .lock)
      set(apps.isEmpty ? nil : apps, \.shield.applications, in: store)
      set(sites.isEmpty ? nil : sites, \.shield.webDomains, in: store)
      set(
        categories.isEmpty ? nil : .specific(categories, except: openApps),
        \.shield.applicationCategories, in: store)
      set(
        categories.isEmpty ? nil : .specific(categories, except: openSites),
        \.shield.webDomainCategories, in: store)
      set(
        plan.domains.isEmpty ? nil : .specific(Set(plan.domains.map { WebDomain(domain: $0) })),
        \.webContent.blockedByFilter, in: store)
      set(plan.keepsApps ? true : nil, \.application.denyAppRemoval, in: store)
    }

    /// Only what is different: the app looks every few seconds, and each time
    /// something is written iOS draws every shield again.
    private func set<Value: Equatable>(
      _ value: Value?, _ setting: ReferenceWritableKeyPath<ManagedSettingsStore, Value?>,
      in store: ManagedSettingsStore
    ) {
      if store[keyPath: setting] != value { store[keyPath: setting] = value }
    }

    public func wake(at moments: [Date]) {
      let center = DeviceActivityCenter()
      let turns = moments.prefix(8).map(Turn.init(at:))
      let names = Set(turns.map(\.name) + Watch.all.map(\.name))
      center.stopMonitoring(center.activities.filter { !names.contains($0) })

      let running = Set(center.activities)
      for turn in turns where !running.contains(turn.name) {
        try? center.startMonitoring(turn.name, during: turn.schedule)
      }
      for watch in Watch.all where !running.contains(watch.name) {
        try? center.startMonitoring(watch.name, during: watch.schedule)
      }
    }

    public func loosens(_ old: Data, to new: Data) -> Bool {
      guard let old = FamilyActivitySelection(choice: old) else { return false }
      guard let new = FamilyActivitySelection(choice: new) else { return true }
      return !old.applicationTokens.isSubset(of: new.applicationTokens)
        || !old.categoryTokens.isSubset(of: new.categoryTokens)
        || !old.webDomainTokens.isSubset(of: new.webDomainTokens)
    }

    public func count(_ choices: [Data]) -> Int {
      choices.compactMap(FamilyActivitySelection.init(choice:))
        .reduce(into: Set<ApplicationToken>()) { $0.formUnion($1.applicationTokens) }.count
    }
  }

  private let launch = ContinuousClock.now

  extension ManagedSettingsStore.Name {
    static var lock: Self { Self("lock") }
  }

  /// A moment when something that is open has to be shut.
  ///
  /// iOS watches stretches of a quarter of an hour or more, and wakes the
  /// extension when one starts: so the stretch starts when the app closes, and
  /// what it is open for can be as short as it likes.
  private struct Turn {
    let name: DeviceActivityName
    let schedule: DeviceActivitySchedule

    init(at moment: Date) {
      // Not before its time by a fraction, or it would still be open when asked.
      let start = Date(timeIntervalSince1970: moment.timeIntervalSince1970.rounded(.up) + 1)
      let parts: Set<Calendar.Component> = [.year, .month, .day, .hour, .minute, .second]
      name = .init("turn.\(Int(start.timeIntervalSince1970))")
      schedule = DeviceActivitySchedule(
        intervalStart: Calendar.current.dateComponents(parts, from: start),
        intervalEnd: Calendar.current.dateComponents(parts, from: start + 16 * 60), repeats: false)
    }
  }

  /// A few times a day, whatever happens: what a turn missed is put right, and
  /// the server hears that this phone is still there.
  private struct Watch {
    let name: DeviceActivityName
    let schedule: DeviceActivitySchedule

    static var all: [Watch] {
      [0, 6, 12, 18].map { hour in
        Watch(
          name: .init("watch.\(hour)"),
          schedule: DeviceActivitySchedule(
            intervalStart: DateComponents(hour: hour, minute: 0),
            intervalEnd: DateComponents(hour: hour + 5, minute: 59), repeats: true))
      }
    }
  }

  extension FamilyActivitySelection {
    /// As it is kept: what iOS cannot read any more is no choice.
    public init?(choice: Data) {
      guard let selection = try? PropertyListDecoder().decode(Self.self, from: choice) else {
        return nil
      }
      self = selection
    }

    public var choice: Data? { try? PropertyListEncoder().encode(self) }

    public var isEmpty: Bool {
      applicationTokens.isEmpty && categoryTokens.isEmpty && webDomainTokens.isEmpty
    }
  }

  extension Memory {
    /// Which of the things that are blocked an app, a site or a category is.
    public func block(where isIt: (FamilyActivitySelection) -> Bool) -> String? {
      choices.first { FamilyActivitySelection(choice: $0.value).map(isIt) ?? false }?.key
    }
  }
#endif
