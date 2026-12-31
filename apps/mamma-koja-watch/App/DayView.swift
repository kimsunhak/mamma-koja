import MammaKojaCore
import SwiftUI

/// 하루 기록을 본다. 고치거나 지우는 일은 휴대폰에서 한다.
struct DayView: View {
  let model: WatchModel
  let babyId: Int

  /// 없으면 오늘이다.
  @State private var date: String?
  @State private var result: WatchModel.DayResult?

  var body: some View {
    ScrollView {
      VStack(spacing: 8) {
        switch result {
        case nil:
          ProgressView()
        case .failed(let message):
          ProblemText(message)
          Button("다시 시도") { Task { await load() } }
        case .loaded(let day):
          navigator(day)
          records(day)
        }
      }
      .scenePadding(.horizontal)
    }
    .task(id: date) { await load() }
  }

  private func load() async {
    result = nil
    let loaded = await model.day(babyId: babyId, date: date)
    // 기다리는 사이에 다른 날로 넘겼으면 그날의 답이 따로 온다.
    if !Task.isCancelled { result = loaded }
  }

  private func navigator(_ day: WatchDay) -> some View {
    HStack {
      moveButton("chevron.left", label: "전날", to: day.previousDate)
      Text(title(of: day))
        .font(.headline)
        .frame(maxWidth: .infinity)
      moveButton("chevron.right", label: "다음 날", to: day.nextDate)
    }
  }

  private func title(of day: WatchDay) -> String {
    guard day.nextDate != nil, let start = KoreanTime.startOfDay(day.date) else { return "오늘" }
    return KoreanTime.monthAndDay(start)
  }

  private func moveButton(_ symbol: String, label: String, to target: String?) -> some View {
    Button {
      date = target
    } label: {
      Image(systemName: symbol)
        .font(.body.bold())
        .frame(width: 40, height: 40)
        .background(Palette.surface, in: .circle)
    }
    .buttonStyle(.plain)
    .opacity(target == nil ? 0.3 : 1)
    .disabled(target == nil)
    .accessibilityLabel(label)
  }

  @ViewBuilder
  private func records(_ day: WatchDay) -> some View {
    if day.records.isEmpty {
      Text("이날은 기록이 없어요.")
        .font(.footnote)
        .foregroundStyle(.secondary)
        .padding(.top, 8)
    }
    let viewedDay = KoreanTime.startOfDay(day.date) ?? .now
    ForEach(day.records) { record in
      HStack(spacing: 8) {
        Image(record.kind.rawValue)
          .foregroundStyle(record.kind.color)
        VStack(alignment: .leading, spacing: 2) {
          Text(record.title)
            .font(.footnote.bold())
          Text(record.time(viewedOn: viewedDay))
            .font(.caption2)
            .foregroundStyle(.secondary)
        }
        Spacer(minLength: 0)
      }
      .padding(8)
      .background(record.kind.tint, in: .rect(cornerRadius: 12))
      .accessibilityElement(children: .combine)
    }
  }
}
