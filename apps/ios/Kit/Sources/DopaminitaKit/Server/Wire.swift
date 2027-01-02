import Foundation

/// How the server writes things down.
package enum Wire {
  package static func decoder() -> JSONDecoder {
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { decoder in
      let container = try decoder.singleValueContainer()
      let text = try container.decode(String.self)
      guard let date = date(text) else {
        throw DecodingError.dataCorruptedError(
          in: container, debugDescription: "Not a date: \(text)")
      }
      return date
    }
    return decoder
  }

  package static func encoder() -> JSONEncoder {
    let encoder = JSONEncoder()
    encoder.dateEncodingStrategy = .custom { date, encoder in
      var container = encoder.singleValueContainer()
      try container.encode(
        date.formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true)))
    }
    return encoder
  }

  package static func date(_ text: String) -> Date? {
    let precise = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
    return (try? precise.parse(text)) ?? (try? Date.ISO8601FormatStyle().parse(text))
  }
}
