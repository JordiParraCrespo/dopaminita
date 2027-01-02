import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// The PIN was right: what opened, until when, and the way there.
struct OpenedSheet: View {
  let spell: OpenSpell
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Environment(\.dismiss) private var dismiss
  @Environment(\.openURL) private var openURL
  @ScaledMetric private var height = 490.0

  var body: some View {
    PlushPage(210) { size in
      VStack(spacing: 10) {
        PlushClip(.open, size: size)
        Text(
          copy(
            "iphone.opened.title", ["things": copy.all(spell.blocks.map(\.name))],
            count: spell.blocks.count)
        )
        .font(.system(.title, design: .rounded, weight: .bold))
        Text(copy("iphone.opened.body", ["time": copy.clock(store.phoneTime(spell.until))]))
          .foregroundStyle(.secondary)
        GlassEffectContainer(spacing: 10) {
          VStack(spacing: 10) {
            if spell.blocks.count == 1, let block = spell.blocks.first,
              let site = block.domains.first
            {
              Button {
                dismiss()
                // A link to its site opens the app itself, when it is installed.
                if let url = URL(string: "https://\(site)") { openURL(url) }
              } label: {
                Text(copy("extension.asleep.goIn", ["site": block.name])).frame(maxWidth: .infinity)
              }
              .prominent()
            }
            Button {
              dismiss()
            } label: {
              Text(copy("iphone.opened.done")).frame(maxWidth: .infinity)
            }
            .buttonStyle(.glass)
            .accessibilityIdentifier("opened-done")
          }
          .font(.headline)
          .controlSize(.extraLarge)
        }
        .padding(.top, 14)
      }
      .multilineTextAlignment(.center)
      .padding(24)
    }
    .presentationDetents([.height(height), .large])
  }
}
