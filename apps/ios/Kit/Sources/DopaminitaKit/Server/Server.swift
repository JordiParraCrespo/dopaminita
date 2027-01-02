import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

/// Where the phone keeps the proof of who is signed in: the Keychain.
public protocol TokenKeeping: Sendable {
  func token() -> String?
  func keep(_ token: String?)
}

/// The Dopaminita server, asked as the person who is signed in on this phone.
public struct Server: Sendable {
  public let address: URL
  private let transport: any Transport
  private let tokens: any TokenKeeping

  public init(address: URL, transport: any Transport, tokens: any TokenKeeping) {
    self.address = address
    self.transport = transport
    self.tokens = tokens
  }

  public var isSignedIn: Bool { tokens.token() != nil }

  enum Method: String {
    case get = "GET"
    case post = "POST"
    case patch = "PATCH"
    case delete = "DELETE"
  }

  /// A body for the calls that send none.
  struct Nothing: Encodable {}

  func ask<Answer: Decodable>(
    _ method: Method, _ path: String, query: [String: String] = [:],
    as answer: Answer.Type = Answer.self
  ) async throws -> Answer {
    try read(try await send(method, path, query: query, body: Nothing?.none).data)
  }

  func ask<Answer: Decodable>(
    _ method: Method, _ path: String, body: some Encodable, as answer: Answer.Type = Answer.self
  ) async throws -> Answer {
    try read(try await send(method, path, body: body).data)
  }

  func tell(_ method: Method, _ path: String) async throws {
    _ = try await send(method, path, body: Nothing?.none)
  }

  func tell(_ method: Method, _ path: String, body: some Encodable) async throws {
    _ = try await send(method, path, body: body)
  }

  func send(
    _ method: Method, _ path: String, query: [String: String] = [:],
    headers: [String: String] = [:],
    body: (some Encodable)?
  ) async throws -> (data: Data, response: HTTPURLResponse) {
    var url = address.appending(path: path)
    if !query.isEmpty {
      url.append(
        queryItems: query.sorted { $0.key < $1.key }.map { URLQueryItem(name: $0, value: $1) })
    }
    var request = URLRequest(url: url)
    request.httpMethod = method.rawValue
    request.httpShouldHandleCookies = false
    request.cachePolicy = .reloadIgnoringLocalCacheData
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    if let body {
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      request.httpBody = try Wire.encoder().encode(body)
    }
    // Better Auth turns away what does not say where it comes from: its own address is one it trusts.
    if path.hasPrefix("api/auth/") {
      request.setValue(Self.origin(of: address), forHTTPHeaderField: "Origin")
    }
    let token = tokens.token()
    if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
    for (name, value) in headers { request.setValue(value, forHTTPHeaderField: name) }

    let (data, response): (Data, HTTPURLResponse)
    do {
      (data, response) = try await transport.carry(request)
    } catch is CancellationError {
      throw CancellationError()
    } catch let error as URLError where error.code == .cancelled {
      throw CancellationError()
    } catch {
      throw Failure.unreachable
    }

    if (200..<300).contains(response.statusCode) { return (data, response) }
    throw failure(response.statusCode, data, askedAs: token)
  }

  private func failure(_ status: Int, _ data: Data, askedAs token: String?) -> Failure {
    let problem = try? Wire.decoder().decode(Problem.self, from: data)
    if status == 401, let token {
      // Somebody may have signed in again while this one was on its way.
      if tokens.token() == token { tokens.keep(nil) }
      return .signedOut
    }
    if let problem { return .refused(problem) }
    // Better Auth's own limit names no code.
    if status == 429 { return .refused(Problem(code: "RATE_001")) }
    // A proxy in front of a server that is starting answers with a page of its own.
    return status >= 500 ? .unreachable : .unreadable
  }

  private func read<Answer: Decodable>(_ data: Data) throws -> Answer {
    do {
      return try Wire.decoder().decode(Answer.self, from: data)
    } catch {
      throw Failure.unreadable
    }
  }

  func keep(_ token: String?) { tokens.keep(token) }

  private static func origin(of address: URL) -> String {
    let port = address.port.map { ":\($0)" } ?? ""
    return "\(address.scheme ?? "https")://\(address.host() ?? "")\(port)"
  }
}
