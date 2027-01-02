#if os(iOS)
  import SwiftUI

  extension TimelineSchedule where Self == PeriodicTimelineSchedule {
    /// Every second, in step with the others: two clocks that count down to the
    /// same moment never say two things.
    public static var seconds: PeriodicTimelineSchedule {
      let now = Date.now.timeIntervalSinceReferenceDate
      return .periodic(from: Date(timeIntervalSinceReferenceDate: now.rounded(.down)), by: 1)
    }
  }
#endif
