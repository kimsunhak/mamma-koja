import MammaKojaCore
import SwiftUI

struct HomeView: View {
  private static let recordableKinds: [RecordKind] = [
    .breast, .formula, .expressed, .pumping, .sleep, .diaper,
  ]
  private static let elapsedTickSeconds: TimeInterval = 10

  let model: WatchModel
  let status: WatchStatus?

  @State private var draft: RecordDraft?
  @State private var isChoosingBaby = false

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 8) {
          if let problem = model.problem {
            ProblemText(problem)
          }
          if let status {
            if let selected = status.selected {
              content(selected)
            } else {
              Text("휴대폰의 “설정”에서 아기 정보를 먼저 넣어 주세요.")
                .multilineTextAlignment(.center)
            }
          } else if model.problem == nil {
            ProgressView()
          }
        }
        .scenePadding(.horizontal)
      }
      .toolbar {
        ToolbarItem(placement: .topBarLeading) { babyName }
      }
      .sheet(item: $draft) { RecordSheet(draft: $0, model: model) }
    }
  }

  /// 아기가 여러 명이면 눌러서 바꾼다.
  @ViewBuilder
  private var babyName: some View {
    let babies = status?.babies ?? []
    if let selected = babies.first(where: { $0.id == status?.selected?.babyId }) {
      if babies.count > 1 {
        Button(selected.name) { isChoosingBaby = true }
          .confirmationDialog("누구를 볼까요?", isPresented: $isChoosingBaby) {
            ForEach(babies) { baby in
              Button(baby.name) { Task { await model.select(babyId: baby.id) } }
            }
          }
      } else {
        Text(selected.name)
          .font(.headline)
      }
    }
  }

  @ViewBuilder
  private func content(_ selected: WatchStatus.Selected) -> some View {
    TimelineView(.periodic(from: .now, by: Self.elapsedTickSeconds)) { timeline in
      VStack(spacing: 8) {
        StatusSummary(latest: selected.latest, now: timeline.date)
        ForEach(selected.ongoing) { record in
          OngoingButton(record: record, now: timeline.date) { draft = .finish(record) }
        }
      }
    }
    LazyVGrid(columns: [GridItem(), GridItem()], spacing: 8) {
      ForEach(Self.recordableKinds, id: \.self) { kind in
        KindButton(kind: kind) {
          draft = .start(
            kind, babyId: selected.babyId, lastAmountMl: selected.latest.feeding?.amountMl)
        }
      }
    }
    .padding(.top, 4)
    NavigationLink {
      DayView(model: model, babyId: selected.babyId)
    } label: {
      Label("기록 보기", systemImage: "list.bullet")
    }
    .padding(.top, 4)
  }
}

private struct StatusSummary: View {
  let latest: LatestRecords
  let now: Date

  var body: some View {
    VStack(spacing: 8) {
      VStack(alignment: .leading, spacing: 0) {
        Text("마지막 수유 시작 후")
          .font(.footnote)
          .foregroundStyle(.secondary)
        Text(elapsed(since: latest.feeding?.startedAt))
          .font(.system(.title, design: .rounded, weight: .heavy))
          .minimumScaleFactor(0.6)
          .lineLimit(1)
        if let feeding = latest.feeding {
          Text("\(feeding.title), \(KoreanTime.clock(Date(epochMs: feeding.startedAt), now: now))")
            .font(.footnote)
            .foregroundStyle(.secondary)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .accessibilityElement(children: .combine)

      HStack(spacing: 8) {
        tile(sleep.label, since: sleep.since)
        tile("기저귀 간 지", since: latest.diaper?.startedAt)
      }
    }
  }

  private var sleep: (label: String, since: EpochMs?) {
    guard let sleep = latest.sleep else { return ("수면", nil) }
    guard let endedAt = sleep.endedAt else { return ("잠든 지", sleep.startedAt) }
    return ("깬 지", endedAt)
  }

  private func tile(_ label: String, since: EpochMs?) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(label)
        .font(.caption2)
        .foregroundStyle(.secondary)
        .minimumScaleFactor(0.7)
        .lineLimit(1)
      Text(elapsed(since: since))
        .font(.system(.footnote, design: .rounded, weight: .bold))
        .minimumScaleFactor(0.7)
        .lineLimit(1)
    }
    .padding(8)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(Palette.surface, in: .rect(cornerRadius: 12))
    .accessibilityElement(children: .combine)
  }

  private func elapsed(since epochMs: EpochMs?) -> String {
    guard let epochMs else { return "기록 전" }
    return KoreanTime.elapsed(since: Date(epochMs: epochMs), now: now)
  }
}

private struct OngoingButton: View {
  let record: BabyRecord
  let now: Date
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack {
        Image(record.kind.rawValue)
        VStack(alignment: .leading) {
          Text(record.kind == .sleep ? "자는 중" : "먹는 중")
            .font(.footnote)
          Text(KoreanTime.elapsed(since: Date(epochMs: record.startedAt), now: now))
            .font(.system(.body, design: .rounded, weight: .bold))
        }
        Spacer(minLength: 0)
        Text("끝내기")
          .font(.footnote.bold())
      }
      .foregroundStyle(record.kind.color)
      .padding(10)
      .background(record.kind.tint, in: .rect(cornerRadius: 14))
    }
    .buttonStyle(.plain)
  }
}

private struct KindButton: View {
  let kind: RecordKind
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      VStack(spacing: 2) {
        Image(kind.rawValue)
        Text(kind.label)
          .font(.footnote.bold())
      }
      .foregroundStyle(kind.color)
      .frame(maxWidth: .infinity, minHeight: 56)
      .background(kind.tint, in: .rect(cornerRadius: 14))
    }
    .buttonStyle(.plain)
  }
}
