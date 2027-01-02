import Foundation

/// The site in what someone typed or pasted: `https://www.Example.com/a?b` is
/// `example.com`. Nil for anything that is not a public site's name.
///
/// The server says so too, in the same way: this one only saves a round trip.
public func domainName(_ input: String) -> String? {
  let text = input.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
  guard !text.isEmpty, text.count <= 2048, !text.contains(where: \.isWhitespace) else { return nil }
  let address = text.contains(/^[a-z][a-z0-9+.\-]*:\/\//) ? text : "https://\(text)"
  guard var host = URL(string: address)?.host(percentEncoded: false)?.lowercased() else {
    return nil
  }
  if host.hasSuffix(".") { host.removeLast() }
  if host.hasPrefix("www.") { host.removeFirst(4) }
  let labels = host.split(separator: ".", omittingEmptySubsequences: false)
  guard host.count <= 253, labels.count >= 2,
    labels.allSatisfy({ $0.wholeMatch(of: /(?!-)[a-z0-9-]{1,63}/) != nil && !$0.hasSuffix("-") }),
    labels.last?.first?.isLetter == true
  else { return nil }
  return host
}

/// The sites in a text with one on each line, and the lines that are none.
public func domainNames(_ text: String) -> (domains: [String], wrong: [String]) {
  var domains: [String] = []
  var wrong: [String] = []
  for line in text.split(whereSeparator: { $0.isWhitespace || $0 == "," }).map(String.init) {
    if let domain = domainName(line) {
      if !domains.contains(domain) { domains.append(domain) }
    } else {
      wrong.append(line)
    }
  }
  return (domains, wrong)
}
