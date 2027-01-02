import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

public struct Profile: Codable, Equatable, Sendable {
  public var id: String
  public var email: String
  public var firstName: String
  public var lastName: String
  /// False for an account that signs in with Google and never chose one.
  public var hasPassword: Bool

  public init(
    id: String, email: String, firstName: String, lastName: String, hasPassword: Bool = true
  ) {
    self.id = id
    self.email = email
    self.firstName = firstName
    self.lastName = lastName
    self.hasPassword = hasPassword
  }
}

public struct NewAccount: Equatable, Sendable {
  public var firstName: String
  public var lastName: String
  public var email: String
  public var password: String

  public init(firstName: String, lastName: String, email: String, password: String) {
    self.firstName = firstName
    self.lastName = lastName
    self.email = email
    self.password = password
  }
}

public enum SignIn: Equatable, Sendable {
  case done
  /// The password was right, and the account also wants a code.
  case needsCode(CodeChallenge)
}

/// What the server handed out to recognise whoever types the code.
public struct CodeChallenge: Hashable, Sendable {
  let cookie: String
}

extension Server {
  private struct Credentials: Encodable {
    var email: String
    var password: String
  }

  private struct SignInAnswer: Decodable {
    var twoFactorRedirect: Bool?
  }

  public func signIn(email: String, password: String) async throws -> SignIn {
    let (data, response) = try await send(
      .post, "api/auth/sign-in/email", body: Credentials(email: email, password: password))
    if (try? Wire.decoder().decode(SignInAnswer.self, from: data))?.twoFactorRedirect == true {
      guard let cookie = Self.cookie(from: response) else { throw Failure.unreadable }
      return .needsCode(CodeChallenge(cookie: cookie))
    }
    try keepToken(of: response)
    return .done
  }

  /// A code from the authenticator app, or one of the spare ones.
  public func signIn(code: String, isSpare: Bool, for challenge: CodeChallenge) async throws {
    struct Body: Encodable { var code: String }
    let (_, response) = try await send(
      .post, isSpare ? "api/auth/two-factor/verify-backup-code" : "api/auth/two-factor/verify-totp",
      headers: ["Cookie": challenge.cookie],
      body: Body(code: code))
    try keepToken(of: response)
  }

  public func signUp(_ account: NewAccount) async throws {
    struct Body: Encodable {
      var email: String
      var password: String
      var name: String
      var firstName: String
      var lastName: String
    }
    let (_, response) = try await send(
      .post, "api/auth/sign-up/email",
      body: Body(
        email: account.email, password: account.password,
        name: "\(account.firstName) \(account.lastName)", firstName: account.firstName,
        lastName: account.lastName))
    try keepToken(of: response)
  }

  /// Forgets who is signed in, whether or not the server hears of it.
  public func signOut() async {
    try? await tell(.post, "api/auth/sign-out", body: Nothing())
    keep(nil)
  }

  public func profile() async throws -> Profile { try await ask(.get, "api/v1/profile") }

  public func deleteAccount(password: String?) async throws {
    struct Body: Encodable { var password: String? }
    try await tell(.delete, "api/v1/profile", body: Body(password: password))
    keep(nil)
  }

  private func keepToken(of response: HTTPURLResponse) throws {
    guard let token = response.value(forHTTPHeaderField: "set-auth-token"), !token.isEmpty else {
      throw Failure.unreadable
    }
    keep(token)
  }

  /// The name and the value of each cookie in an answer, as they are sent back.
  static func cookie(from response: HTTPURLResponse) -> String? {
    guard let header = response.value(forHTTPHeaderField: "Set-Cookie") else { return nil }
    // Several come as one line, and a date inside one has a comma of its own.
    let cookies = header.split(separator: /,(?=\s*[^;,\s]+=)/)
      .compactMap { $0.split(separator: ";").first }
      .map { $0.trimmingCharacters(in: .whitespaces) }
      .filter { !$0.hasSuffix("=") }
    return cookies.isEmpty ? nil : cookies.joined(separator: "; ")
  }
}
