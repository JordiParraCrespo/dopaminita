import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// The people who hold the keys.
struct GuardiansScreen: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 18) {
          Text(copy("lock.guardians.description"))
            .font(.subheadline)
            .foregroundStyle(.secondary)
          if let lock = store.lock {
            if lock.guardians.isEmpty {
              empty
            } else {
              GlassEffectContainer(spacing: 12) {
                VStack(spacing: 12) {
                  ForEach(lock.guardians) { GuardianCard(lock: lock, guardian: $0) }
                }
              }
            }
            RulesNote(text: copy("lock.guardians.lockedNote"))
          }
        }
        .padding(.horizontal, 16)
        .padding(.bottom, 24)
      }
      .background { Room(store.state.mood) }
      .navigationTitle(copy("lock.guardians.title"))
      .toolbar {
        ToolbarItem(placement: .primaryAction) {
          Button {
            app.sheet = .invite
          } label: {
            Label(copy("lock.guardians.invite"), systemImage: "person.badge.plus")
          }
          .disabled(!canInvite)
          .accessibilityIdentifier("invite")
        }
      }
    }
  }

  private var canInvite: Bool {
    guard let lock = store.lock else { return false }
    return lock.isLoose(at: store.serverTime()) && lock.guardians.count < Limits.guardians
  }

  private var empty: some View {
    ContentUnavailableView {
      Label {
        Text(copy("lock.guardians.empty"))
      } icon: {
        PlushClip(Plush.all[0], gives: true, size: 150)
      }
    } description: {
      Text(copy("lock.guardians.emptyBody"))
    } actions: {
      Button(copy("lock.guardians.invite")) { app.sheet = .invite }
        .buttonStyle(.glassProminent)
        .disabled(!canInvite)
    }
  }
}

private struct GuardianCard: View {
  let lock: Lock
  let guardian: Guardian
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isRemoving = false
  @State private var attempt = Attempt()

  var body: some View {
    let isLoose = lock.isLoose(at: store.serverTime())
    VStack(alignment: .leading, spacing: 10) {
      HStack(spacing: 14) {
        PlushFace(guardian.character, size: 58)
        VStack(alignment: .leading, spacing: 3) {
          Text(guardian.name).font(.headline)
          Text(since).font(.footnote).foregroundStyle(.secondary)
          if guardian.hasJoined { reach }
        }
        Spacer(minLength: 0)
        Menu {
          Button {
            app.sheet = .editGuardian(guardian)
          } label: {
            Label(copy("lock.guardians.edit"), systemImage: "pencil")
          }
          Button(action: renew) {
            Label(
              guardian.hasJoined
                ? copy("lock.guardians.newLink") : copy("lock.guardians.sendAgain"),
              systemImage: "link")
          }
          .disabled(!isLoose)
          Button(role: .destructive) {
            isRemoving = true
          } label: {
            Label(copy("lock.guardians.remove"), systemImage: "key.slash")
          }
          .disabled(!isLoose)
        } label: {
          Image(systemName: "ellipsis").frame(width: 22, height: 22)
        }
        .buttonStyle(.glass)
        .buttonBorderShape(.circle)
        .accessibilityLabel(copy("lock.options", ["name": guardian.name]))
        .accessibilityIdentifier("guardian-\(guardian.id)")
      }
      ProblemNote(attempt.problem)
    }
    .padding(16)
    .glassEffect(.regular, in: .rect(cornerRadius: 28))
    .alert(copy("lock.guardians.removeTitle", ["name": guardian.name]), isPresented: $isRemoving) {
      Button(copy("common.cancel"), role: .cancel) {}
      Button(copy("lock.guardians.remove"), role: .destructive) {
        Task { await attempt.run(copy) { try await store.remove(guardian) } }
      }
    } message: {
      Text(
        guardian.hasJoined
          ? copy("lock.guardians.removeBody", ["name": guardian.name])
          : copy("lock.guardians.removeInvited"))
    }
  }

  private var since: String {
    if let joinedAt = guardian.joinedAt {
      return copy("lock.guardians.holds", ["date": copy.day(joinedAt)])
    }
    return guardian.hasOpenInvite(at: store.serverTime())
      ? copy("lock.guardians.invited") : copy("lock.guardians.inviteExpired")
  }

  @ViewBuilder private var reach: some View {
    switch guardian.reach {
    case .push: note(copy("lock.guardians.reachPush"), "bell.fill", .green)
    case .email: note(copy("lock.guardians.reachEmail"), "envelope.fill", .own)
    case nil: note(copy("lock.guardians.reachNone"), "bell.slash.fill", .key)
    }
  }

  private func note(_ text: String, _ symbol: String, _ color: Color) -> some View {
    Label {
      Text(text).foregroundStyle(.secondary)
    } icon: {
      Image(systemName: symbol).foregroundStyle(color)
    }
    .font(.caption)
    .labelIconToTitleSpacing(5)
  }

  private func renew() {
    Task {
      await attempt.run(copy) {
        app.sheet = .link(guardian, try await store.renewInvite(guardian))
      }
    }
  }
}
