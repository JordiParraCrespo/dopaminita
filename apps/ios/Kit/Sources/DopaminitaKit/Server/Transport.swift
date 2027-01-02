import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

/// What carries a request to the server and its answer back.
public protocol Transport: Sendable {
  func carry(_ request: URLRequest) async throws -> (Data, HTTPURLResponse)
}

/// The network.
///
/// It keeps no cookies. The phone signs in with a token, and a cookie next to
/// it would have the server ask which site the request came from.
public struct NetworkTransport: Transport {
  private let session: URLSession

  public init() {
    let configuration = URLSessionConfiguration.ephemeral
    configuration.httpCookieAcceptPolicy = .never
    configuration.httpShouldSetCookies = false
    configuration.timeoutIntervalForRequest = 15
    session = URLSession(configuration: configuration)
  }

  public func carry(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
    let (data, response) = try await session.data(for: request)
    guard let response = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
    return (data, response)
  }
}
