import DopaminitaKit
import DopaminitaLook
import SwiftUI

struct WelcomeScreen: View {
  private enum Way: String, Identifiable {
    case signUp, signIn
    var id: String { rawValue }
  }

  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Namespace private var space
  @State private var way: Way?

  var body: some View {
    VStack(spacing: 0) {
      PlushPage(300) { size in
        VStack(spacing: 0) {
          Spacer(minLength: 20)
          PlushClip(.guarding, size: size)
          VStack(spacing: 12) {
            Text(copy("iphone.welcome.title"))
              .font(.system(.largeTitle, design: .rounded, weight: .bold))
            Text(isKeeping ? copy("iphone.welcome.stillLocked") : copy("iphone.welcome.body"))
              .font(.body)
              .foregroundStyle(.white.opacity(0.78))
          }
          .multilineTextAlignment(.center)
          .padding(.horizontal, 12)
          Spacer(minLength: 28)
        }
      }
      buttons
    }
    .padding(.horizontal, 24)
    .padding(.bottom, 12)
    .frame(maxWidth: .infinity)
    .background { Aurora() }
    .environment(\.colorScheme, .dark)
    .sheet(item: $way) { way in
      Group {
        switch way {
        case .signUp: SignUpForm()
        case .signIn: SignInForm()
        }
      }
      .navigationTransition(.zoom(sourceID: way, in: space))
    }
  }

  /// Signing out opens nothing, and who does it should not think it did.
  private var isKeeping: Bool { store.lock?.lock.isOn == true }

  private var buttons: some View {
    GlassEffectContainer(spacing: 12) {
      VStack(spacing: 12) {
        Button {
          way = isKeeping ? .signIn : .signUp
        } label: {
          Text(isKeeping ? copy("auth.login.submit") : copy("iphone.welcome.start"))
            .frame(maxWidth: .infinity)
        }
        .prominent()
        .matchedTransitionSource(id: isKeeping ? Way.signIn : .signUp, in: space)
        .accessibilityIdentifier("welcome-start")

        if !isKeeping {
          Button {
            way = .signIn
          } label: {
            Text(copy("iphone.welcome.signIn")).frame(maxWidth: .infinity)
          }
          .buttonStyle(.glass)
          .tint(.white)
          .matchedTransitionSource(id: Way.signIn, in: space)
          .accessibilityIdentifier("welcome-sign-in")
        }
      }
      .font(.headline)
      .controlSize(.extraLarge)
    }
  }
}
