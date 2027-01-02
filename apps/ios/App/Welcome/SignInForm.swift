import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import SwiftUI

struct SignInForm: View {
  @State private var challenge: CodeChallenge?

  var body: some View {
    if let challenge {
      CodeForm(challenge: challenge)
    } else {
      PasswordForm(challenge: $challenge)
    }
  }
}

private struct PasswordForm: View {
  @Binding var challenge: CodeChallenge?
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var email = ""
  @State private var password = ""
  @State private var attempt = Attempt()
  @FocusState private var isAtPassword: Bool

  private var isWhole: Bool { !email.isEmpty && !password.isEmpty }

  var body: some View {
    FormSheet(title: copy("auth.login.title")) {
      Section {
        EmailField(email: $email)
          .submitLabel(.next)
          .onSubmit { isAtPassword = true }
          .accessibilityIdentifier("email")
        SecureField(copy("auth.password"), text: $password)
          .textContentType(.password)
          .focused($isAtPassword)
          .submitLabel(.go)
          .onSubmit(signIn)
          .accessibilityIdentifier("password")
      } footer: {
        Link(
          copy("auth.login.forgotPassword"),
          destination: Build.web.appending(path: "forgot-password")
        )
        .font(.footnote)
      }
      ProblemRow(attempt.problem)
    } submit: {
      SubmitButton(copy("auth.login.submit"), isRunning: attempt.isRunning, action: signIn)
        .disabled(!isWhole)
        .accessibilityIdentifier("sign-in")
    }
  }

  private func signIn() {
    guard isWhole else { return }
    Task {
      await attempt.run(copy) {
        switch try await store.server.signIn(email: email, password: password) {
        case .done: await store.signedIn()
        case .needsCode(let asked): challenge = asked
        }
      }
    }
  }
}

/// The second step, for the accounts that have one.
private struct CodeForm: View {
  let challenge: CodeChallenge
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var code = ""
  @State private var isSpare = false
  @State private var attempt = Attempt()

  var body: some View {
    FormSheet(title: copy("auth.twoFactor.title")) {
      Section {
        TextField(
          isSpare ? copy("auth.twoFactor.backupCode") : copy("auth.twoFactor.code"), text: $code
        )
        .keyboardType(isSpare ? .asciiCapable : .numberPad)
        .textContentType(.oneTimeCode)
        .textInputAutocapitalization(.never)
        .autocorrectionDisabled()
      } header: {
        Text(copy("auth.twoFactor.description")).textCase(nil)
      } footer: {
        Button(isSpare ? copy("auth.twoFactor.useApp") : copy("auth.twoFactor.useBackupCode")) {
          isSpare.toggle()
          code = ""
        }
        .font(.footnote)
      }
      ProblemRow(attempt.problem)
    } submit: {
      SubmitButton(copy("auth.twoFactor.verify"), isRunning: attempt.isRunning) {
        Task {
          await attempt.run(copy) {
            try await store.server.signIn(
              code: code.trimmingCharacters(in: .whitespaces), isSpare: isSpare, for: challenge)
            await store.signedIn()
          }
        }
      }
      .disabled(code.isEmpty)
    }
  }
}
