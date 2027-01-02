import DopaminitaKit
import DopaminitaLook
import SwiftUI

struct SignUpForm: View {
  private enum Field { case firstName, lastName, email, password }

  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var firstName = ""
  @State private var lastName = ""
  @State private var email = ""
  @State private var password = ""
  @State private var attempt = Attempt()
  @FocusState private var field: Field?

  private var isWhole: Bool {
    ![firstName, lastName, email].contains { $0.trimmingCharacters(in: .whitespaces).isEmpty }
      && password.count >= 8
  }

  var body: some View {
    FormSheet(title: copy("auth.register.title")) {
      Section {
        TextField(copy("auth.firstName"), text: $firstName)
          .textContentType(.givenName)
          .focused($field, equals: .firstName)
        TextField(copy("auth.lastName"), text: $lastName)
          .textContentType(.familyName)
          .focused($field, equals: .lastName)
      } header: {
        Text(copy("auth.register.description")).textCase(nil)
      }
      Section {
        EmailField(email: $email)
          .focused($field, equals: .email)
        SecureField(copy("auth.register.passwordPlaceholder"), text: $password)
          .textContentType(.newPassword)
          .focused($field, equals: .password)
          .submitLabel(.go)
      }
      ProblemRow(attempt.problem)
    } submit: {
      // Over the button and not under the field, where the keyboard would hide it.
      VStack(spacing: 0) {
        Text(copy("auth.passwordRules.needs"))
          .font(.footnote)
          .foregroundStyle(.secondary)
          .multilineTextAlignment(.center)
          .padding([.horizontal, .top], 20)
          // On a small iPhone the password is right behind it while one types
          // what comes before. It keeps its room, so that nothing moves.
          .opacity(field == nil || field == .password ? 1 : 0)
        SubmitButton(
          copy("auth.register.submit"), isRunning: attempt.isRunning, action: createAccount
        )
        .disabled(!isWhole)
      }
    }
    .submitLabel(.next)
    .onSubmit(goOn)
  }

  /// What the return key does: the next field, and from the last one, the account.
  private func goOn() {
    switch field {
    case .firstName: field = .lastName
    case .lastName: field = .email
    case .email: field = .password
    default: if isWhole { createAccount() }
    }
  }

  private func createAccount() {
    Task {
      await attempt.run(copy) {
        try await store.server.signUp(
          NewAccount(
            firstName: firstName.trimmingCharacters(in: .whitespaces),
            lastName: lastName.trimmingCharacters(in: .whitespaces),
            email: email.trimmingCharacters(in: .whitespaces), password: password))
        await store.signedIn()
      }
    }
  }
}
