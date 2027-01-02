import SwiftUI
import WidgetKit

/// 시계 화면에 두고 누르면 앱이 열린다.
@main
struct LauncherWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "launcher", provider: LauncherProvider()) { _ in
      LauncherView()
        .containerBackground(.clear, for: .widget)
    }
    .configurationDisplayName("맘마코자")
    .description("눌러서 맘마코자를 열어요.")
    .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryInline])
  }
}

private struct LauncherEntry: TimelineEntry {
  let date: Date
}

/// 그림이 바뀌지 않아서 한 번만 그린다.
private struct LauncherProvider: TimelineProvider {
  func placeholder(in context: Context) -> LauncherEntry {
    LauncherEntry(date: .now)
  }

  func getSnapshot(in context: Context, completion: @escaping (LauncherEntry) -> Void) {
    completion(LauncherEntry(date: .now))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<LauncherEntry>) -> Void) {
    completion(Timeline(entries: [LauncherEntry(date: .now)], policy: .never))
  }
}

private struct LauncherView: View {
  @Environment(\.widgetFamily) private var family

  var body: some View {
    switch family {
    case .accessoryInline:
      Label("맘마코자", image: "moon")
    case .accessoryCorner:
      moon
        .padding(4)
        .widgetLabel("맘마코자")
    default:
      ZStack {
        AccessoryWidgetBackground()
        moon
          .padding(8)
      }
    }
  }

  private var moon: some View {
    Image("moon")
      .resizable()
      .scaledToFit()
      .widgetAccentable()
      .accessibilityLabel("맘마코자 열기")
  }
}
