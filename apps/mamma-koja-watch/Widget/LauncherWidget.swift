import MammaKojaCore
import SwiftUI
import WidgetKit

/// 시계 화면에 두고 누르면 앱이 열린다. 글자가 나오는 자리에는 마지막 수유 후 지난 시간을 보여준다.
@main
struct LauncherWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "launcher", provider: LauncherProvider()) { entry in
      LauncherView(fedAt: entry.fedAt)
        .containerBackground(.clear, for: .widget)
    }
    .configurationDisplayName("맘마코자")
    .description("마지막 수유 후 지난 시간을 보고, 눌러서 맘마코자를 열어요.")
    .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryInline])
  }
}

private struct LauncherEntry: TimelineEntry {
  let date: Date
  /// 마지막으로 먹기 시작한 때. 연결하지 않았거나 기록이 없으면 없다.
  let fedAt: Date?
}

private struct LauncherProvider: TimelineProvider {
  /// 휴대폰에서 남긴 수유를 가져오는 간격. 이보다 자주 요청하면 watchOS 가 미룬다.
  private static let refreshInterval: TimeInterval = 15 * 60

  func placeholder(in context: Context) -> LauncherEntry {
    Self.sample
  }

  func getSnapshot(in context: Context, completion: @escaping @Sendable (LauncherEntry) -> Void) {
    if context.isPreview { return completion(Self.sample) }
    Task { completion(await Self.current()) }
  }

  func getTimeline(
    in context: Context, completion: @escaping @Sendable (Timeline<LauncherEntry>) -> Void
  ) {
    Task {
      let entry = await Self.current()
      completion(
        Timeline(entries: [entry], policy: .after(entry.date + Self.refreshInterval)))
    }
  }

  private static var sample: LauncherEntry {
    LauncherEntry(date: .now, fedAt: .now - 80 * 60)
  }

  @MainActor
  private static func current() async -> LauncherEntry {
    let environment = SharedEnvironment()
    let feeding = LatestFeeding(
      server: environment.server, store: environment.store, preferences: environment.preferences)
    let fedAt = await feeding.startedAt()
    return LauncherEntry(date: .now, fedAt: fedAt)
  }
}

private struct LauncherView: View {
  /// 앱 아이콘의 달과 같은 색이다.
  private static let moonColor = Color(red: 1, green: 233 / 255, blue: 168 / 255)

  let fedAt: Date?

  @Environment(\.widgetFamily) private var family

  var body: some View {
    switch family {
    case .accessoryInline:
      // 좁은 자리에서는 달과 "전"을 차례로 빼서 시간이 잘리지 않게 한다.
      ViewThatFits {
        Label { text } icon: { Image("moon") }
        text
        if let fedAt { elapsed(since: fedAt) }
      }
    case .accessoryCorner:
      moon
        .padding(4)
        .widgetLabel { text }
    default:
      ZStack {
        AccessoryWidgetBackground()
        moon
          .padding(8)
      }
      // 시계 테두리에 글자를 두는 자리에서만 보인다.
      .widgetLabel { text }
    }
  }

  private var text: Text {
    guard let fedAt else { return Text("맘마코자") }
    return Text("\(elapsed(since: fedAt)) 전")
  }

  /// 새로 가져오지 못해도 시간은 계속 흐르도록 watchOS 가 세게 한다.
  private func elapsed(since date: Date) -> Text {
    Text(date, style: .relative)
  }

  private var moon: some View {
    Image("moon")
      .resizable()
      .scaledToFit()
      .foregroundStyle(Self.moonColor)
      .widgetAccentable()
      .accessibilityLabel("맘마코자 열기")
  }
}
