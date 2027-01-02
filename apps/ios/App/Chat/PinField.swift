import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// Where a guardian's PIN goes: it is tried as soon as it is whole.
struct PinField: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var pad: PinPad?
  @FocusState private var isFocused: Bool

  var body: some View {
    let digits = Array(pad?.digits ?? "")
    VStack(alignment: .leading, spacing: 10) {
      HStack(spacing: 10) {
        ForEach(0..<Limits.pinLength, id: \.self) { place in
          Text(place < digits.count ? String(digits[place]) : " ")
            .font(.system(size: 34, weight: .semibold, design: .rounded))
            .contentTransition(.numericText())
            .frame(maxWidth: .infinity)
            .frame(height: 66)
            .glassEffect(
              .regular.tint(isNext(place, digits.count) ? .own.opacity(0.35) : nil).interactive(),
              in: .rect(cornerRadius: 20))
        }
      }
      .opacity(pad?.isTrying == true ? 0.5 : 1)
      .animation(.snappy(duration: 0.2), value: digits)
      .keyframeAnimator(initialValue: 0.0, trigger: pad?.misses ?? 0) { view, shift in
        view.offset(x: shift)
      } keyframes: { _ in
        for shift in [-12.0, 10, -8, 5, 0] { CubicKeyframe(shift, duration: 0.07) }
      }
      .overlay { field }
      ProblemNote(pad?.problem)
    }
    .sensoryFeedback(.error, trigger: pad?.misses ?? 0) { $1 > $0 }
    .onAppear {
      pad = pad ?? PinPad(copy: copy)
      isFocused = true
    }
  }

  private func isNext(_ place: Int, _ count: Int) -> Bool { isFocused && place == count }

  /// The real field lies over the boxes, unseen: it takes the keyboard, a
  /// paste and what VoiceOver says.
  private var field: some View {
    TextField("", text: typed)
      .keyboardType(.numberPad)
      .textContentType(.oneTimeCode)
      .focused($isFocused)
      .foregroundStyle(.clear)
      .tint(.clear)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .contentShape(.rect)
      .accessibilityLabel(copy("lock.request.pinLabel"))
      .accessibilityIdentifier("pin")
  }

  private var typed: Binding<String> {
    Binding {
      pad?.digits ?? ""
    } set: { text in
      Task { await pad?.type(text) { try await store.open(pin: $0) } }
    }
  }
}
