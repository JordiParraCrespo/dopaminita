import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// What is out of reach, and which apps of this iPhone it is.
struct AppsScreen: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 18) {
          Text(
            store.lock?.lock.isOn == true
              ? copy("lock.apps.description") : copy("lock.apps.descriptionSetup")
          )
          .font(.subheadline)
          .foregroundStyle(.secondary)
          if let lock = store.lock {
            if lock.blocks.isEmpty {
              empty
            } else {
              LazyVGrid(
                columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible())], spacing: 12
              ) {
                ForEach(lock.blocks) { BlockCard(lock: lock, block: $0) }
              }
            }
            RulesNote(text: copy("lock.apps.lockedNote"))
          }
        }
        .padding(.horizontal, 16)
        .padding(.bottom, 24)
      }
      .background { Room(store.state.mood) }
      .navigationTitle(copy("lock.apps.title"))
      .toolbar {
        ToolbarItem(placement: .primaryAction) {
          Button {
            app.sheet = .addApp
          } label: {
            Label(copy("lock.apps.add"), systemImage: "plus")
          }
          .disabled((store.lock?.blocks.count ?? 0) >= Limits.blocks)
          .accessibilityIdentifier("add-app")
        }
      }
    }
  }

  private var empty: some View {
    ContentUnavailableView {
      Label {
        Text(copy("lock.apps.empty"))
      } icon: {
        PlushClip(.ask, size: 140)
      }
    } actions: {
      Button(copy("lock.apps.add")) { app.sheet = .addApp }.buttonStyle(.glassProminent)
    }
  }
}

/// While the guardians hold the keys: what needs them, and the way to ask.
struct RulesNote: View {
  let text: String
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    if let lock = store.lock, !lock.isLoose(at: store.serverTime()) {
      VStack(alignment: .leading, spacing: 10) {
        Text(text).font(.footnote).foregroundStyle(.secondary)
        if lock.request?.isWaiting == true {
          Button(copy("lock.rules.waiting")) { app.place = .chat }.buttonStyle(.glass)
        } else {
          Button(copy("lock.apps.askRules")) { app.sheet = .ask(blockId: nil) }.buttonStyle(.glass)
        }
      }
    }
  }
}

private struct BlockCard: View {
  let lock: Lock
  let block: Block
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isRemoving = false
  @State private var attempt = Attempt()

  var body: some View {
    let isLoose = lock.isLoose(at: store.serverTime())
    Menu {
      Button {
        app.choosing = [block]
      } label: {
        Label(
          isHere ? copy("iphone.choose.change") : copy("iphone.choose.button"),
          systemImage: "app.badge.checkmark")
      }
      Button {
        app.sheet = .editApp(block)
      } label: {
        Label(copy("lock.apps.edit"), systemImage: "globe")
      }
      .disabled(!isLoose)
      Button(role: .destructive) {
        isRemoving = true
      } label: {
        Label(copy("lock.apps.remove"), systemImage: "trash")
      }
      .disabled(!isLoose)
    } label: {
      VStack(alignment: .leading, spacing: 12) {
        HStack(alignment: .top) {
          ServiceTile(block.service, name: block.name, size: 54)
          Spacer()
          Image(systemName: symbol)
            .foregroundStyle(isOpen ? Color.key : .secondary)
            .font(.callout.weight(.semibold))
        }
        VStack(alignment: .leading, spacing: 2) {
          Text(block.name).font(.headline).foregroundStyle(.primary).lineLimit(1)
          Text(said).font(.caption).foregroundStyle(.secondary).lineLimit(1)
        }
        here
      }
      .padding(16)
      .frame(maxWidth: .infinity, alignment: .leading)
      .contentShape(.rect)
      .glassEffect(.regular.interactive(), in: .rect(cornerRadius: 26))
    }
    .buttonStyle(.plain)
    .accessibilityIdentifier("block-\(block.service.rawValue)")
    .alert(copy("lock.apps.removeTitle", ["name": block.name]), isPresented: $isRemoving) {
      Button(copy("common.cancel"), role: .cancel) {}
      Button(copy("lock.apps.remove"), role: .destructive) {
        Task { await attempt.run(copy) { try await store.remove(block) } }
      }
    } message: {
      Text(lock.lock.isOn ? copy("lock.apps.removeBody") : copy("lock.apps.removeBodySetup"))
    }
  }

  private var isHere: Bool { store.chosen.contains(block.id) }
  private var isOpen: Bool { lock.lock.isOn && block.isOpen(at: store.serverTime()) }

  private var symbol: String {
    if isOpen { return "lock.open.fill" }
    return lock.lock.isOn ? "lock.fill" : "lock"
  }

  private var said: String {
    if isOpen, let until = block.openUntil {
      let left = copy.wait(until.timeIntervalSince(store.serverTime()))
      return copy("lock.apps.open", ["time": left])
    }
    return lock.lock.isOn ? copy("lock.apps.locked") : copy("lock.apps.ready")
  }

  @ViewBuilder private var here: some View {
    if isHere {
      Label(copy("iphone.choose.here"), systemImage: "checkmark.circle.fill")
        .font(.caption.weight(.medium))
        .foregroundStyle(.green)
    } else {
      Label(copy("iphone.choose.button"), systemImage: "hand.tap.fill")
        .font(.caption.weight(.medium))
        .foregroundStyle(Color.own)
    }
  }
}
