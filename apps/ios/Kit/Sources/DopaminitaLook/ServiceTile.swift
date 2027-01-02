#if os(iOS)
  import DopaminitaKit
  import SwiftUI

  /// What a service is told apart by, as an app icon.
  public struct ServiceTile: View {
    private let service: Service
    private let name: String
    private let size: CGFloat

    public init(_ service: Service, name: String, size: CGFloat = 44) {
      self.service = service
      self.name = name
      self.size = size
    }

    public var body: some View {
      Group {
        if service == .custom {
          Text(name.prefix(1).uppercased())
            .font(.system(size: size * 0.48, weight: .semibold, design: .rounded))
        } else {
          Image("glyph-\(service.rawValue)")
            .resizable()
            .scaledToFit()
            .padding(size * 0.24)
        }
      }
      .foregroundStyle(Color(hex: service.ink))
      .frame(width: size, height: size)
      .background(
        LinearGradient(
          colors: service.tile.map(Color.init(hex:)), startPoint: .bottomLeading,
          endPoint: .topTrailing)
      )
      .clipShape(.rect(cornerRadius: size * 0.24))
      .accessibilityHidden(true)
    }
  }

  /// The apps something is about, one over the other.
  public struct ServiceTiles: View {
    private let things: [Request.Thing]
    private let size: CGFloat

    public init(_ things: [Request.Thing], size: CGFloat = 36) {
      self.things = things
      self.size = size
    }

    public init(_ blocks: [Block], size: CGFloat = 36) {
      self.init(
        blocks.map { Request.Thing(id: $0.id, name: $0.name, service: $0.service) }, size: size)
    }

    public var body: some View {
      HStack(spacing: -size * 0.3) {
        ForEach(things.prefix(4)) { thing in
          ServiceTile(thing.service, name: thing.name, size: size)
        }
      }
    }
  }
#endif
