import MammaKojaCore
import SwiftUI
import WatchKit

enum RecordDraft: Identifiable {
  case start(RecordKind, babyId: Int, lastAmountMl: Int?)
  case finish(BabyRecord)

  var id: String {
    switch self {
    case .start(let kind, _, _): "start-\(kind.rawValue)"
    case .finish(let record): "finish-\(record.id)"
    }
  }

  var kind: RecordKind {
    switch self {
    case .start(let kind, _, _): kind
    case .finish(let record): record.kind
    }
  }
}

/// 스친 것만으로 저장되지 않게 한 번 더 누르게 한다. 워치에서는 기록을 지울 수 없다.
struct RecordSheet: View {
  private enum Step {
    case editing
    case saving
    case failed(message: String, retry: WatchAction?)
  }

  /// 서버가 받는 한도
  private static let maxEatenMl = 500
  private static let maxPumpedMl = 1000

  let draft: RecordDraft
  let model: WatchModel

  @Environment(\.dismiss) private var dismiss
  @State private var step = Step.editing

  var body: some View {
    ScrollView {
      VStack(spacing: 8) {
        Label(draft.kind.label, image: draft.kind.rawValue)
          .font(.headline)
          .foregroundStyle(draft.kind.color)
        switch step {
        case .editing:
          form
        case .saving:
          ProgressView("저장하는 중")
        case .failed(let message, let retry):
          ProblemText(message)
          if let retry {
            SaveButton("다시 시도", kind: draft.kind) { save(retry, isRetry: true) }
          }
          Button("닫기") { dismiss() }
        }
      }
      .scenePadding(.horizontal)
    }
  }

  @ViewBuilder
  private var form: some View {
    switch draft {
    case .start(.diaper, let babyId, _):
      ForEach(DiaperContents.allCases, id: \.self) { contents in
        SaveButton(contents.label, kind: .diaper) { create(.diaper(contents), babyId: babyId) }
      }
    case .start(.sleep, let babyId, _):
      SaveButton("지금 잠들었어요", kind: .sleep) { create(.sleep, babyId: babyId) }
    case .start(let kind, let babyId, let lastAmountMl):
      if kind == .breast {
        SaveButton("먹기 시작", kind: kind) { create(.breast, babyId: babyId) }
      } else if kind == .pumping {
        AmountForm(kind: kind, initialMl: nil, maxMl: Self.maxPumpedMl, saveLabel: "저장") {
          create(.pumping(amountMl: $0), babyId: babyId)
        }
      } else {
        AmountForm(
          kind: kind, initialMl: lastAmountMl, maxMl: Self.maxEatenMl, saveLabel: "먹기 시작"
        ) { amountMl in
          create(
            kind == .formula ? .formula(amountMl: amountMl) : .expressed(amountMl: amountMl),
            babyId: babyId)
        }
      }
    case .finish(let record):
      if let amountMl = record.amountMl {
        AmountForm(
          kind: record.kind, initialMl: amountMl, maxMl: Self.maxEatenMl, saveLabel: "다 먹었어요"
        ) {
          save(.finish(recordId: record.id, amountMl: $0))
        }
      } else {
        SaveButton(record.kind == .sleep ? "깼어요" : "다 먹었어요", kind: record.kind) {
          save(.finish(recordId: record.id, amountMl: nil))
        }
      }
    }
  }

  private func create(_ new: NewRecord, babyId: Int) {
    save(.create(babyId: babyId, new, startedAt: Date().epochMs))
  }

  private func save(_ action: WatchAction, isRetry: Bool = false) {
    step = .saving
    Task {
      switch await model.save(action, isRetry: isRetry) {
      case .saved:
        WKInterfaceDevice.current().play(.success)
        dismiss()
      case .failed(let message, let canRetry):
        WKInterfaceDevice.current().play(.failure)
        step = .failed(message: message, retry: canRetry ? action : nil)
      }
    }
  }
}

/// 디지털 크라운이나 버튼으로 양을 고른다.
private struct AmountForm: View {
  private static let defaultMl = 120
  private static let stepMl = 5
  /// 크라운의 감도는 세 단계뿐이라 1ml 를 여러 눈금으로 나눠 속도를 맞춘다. 한 바퀴에 60ml 쯤 바뀐다.
  private static let ticksPerMl = 4.0

  let kind: RecordKind
  let maxMl: Int
  let saveLabel: String
  let onSave: (Int) -> Void

  private let initialMl: Int
  @State private var ticks: Double
  @FocusState private var isCrownFocused: Bool

  init(
    kind: RecordKind, initialMl: Int?, maxMl: Int, saveLabel: String,
    onSave: @escaping (Int) -> Void
  ) {
    self.kind = kind
    self.maxMl = maxMl
    self.saveLabel = saveLabel
    self.onSave = onSave
    self.initialMl = initialMl ?? Self.defaultMl
    _ticks = State(initialValue: Self.ticks(self.initialMl))
  }

  private static func ticks(_ ml: Int) -> Double { Double(ml) * ticksPerMl }

  /// 휴대폰에서 적은 93ml 같은 양은 크라운을 돌리기 전까지 그대로 둔다.
  private var amountMl: Int {
    if ticks == Self.ticks(initialMl) { return initialMl }
    return Int((ticks / Self.ticks(Self.stepMl)).rounded()) * Self.stepMl
  }

  var body: some View {
    HStack {
      stepButton("minus", label: "\(Self.stepMl)ml 줄이기", change: -Self.stepMl)
      Text("\(amountMl)ml")
        .font(.system(.title2, design: .rounded, weight: .heavy))
        .monospacedDigit()
        .minimumScaleFactor(0.6)
        .lineLimit(1)
        .frame(maxWidth: .infinity, minHeight: 40)
        .focusable()
        .focused($isCrownFocused)
        .digitalCrownRotation(
          $ticks, from: Self.ticks(Self.stepMl), through: Self.ticks(maxMl),
          sensitivity: .high, isHapticFeedbackEnabled: false
        )
        .sensoryFeedback(.selection, trigger: amountMl)
        .accessibilityIdentifier("amount")
      stepButton("plus", label: "\(Self.stepMl)ml 늘리기", change: Self.stepMl)
    }
    // 초점이 없으면 크라운이 양을 바꾸지 않고 화면을 넘긴다.
    .defaultFocus($isCrownFocused, true)
    .task { isCrownFocused = true }
    SaveButton(saveLabel, kind: kind) { onSave(amountMl) }
  }

  private func stepButton(_ symbol: String, label: String, change: Int) -> some View {
    Button {
      ticks = Self.ticks(min(max(amountMl + change, Self.stepMl), maxMl))
    } label: {
      Image(systemName: symbol)
        .font(.body.bold())
        .frame(width: 40, height: 40)
        .background(Palette.surface, in: .circle)
    }
    .buttonStyle(.plain)
    .accessibilityLabel(label)
  }
}

private struct SaveButton: View {
  let label: String
  let kind: RecordKind
  let action: () -> Void

  init(_ label: String, kind: RecordKind, action: @escaping () -> Void) {
    self.label = label
    self.kind = kind
    self.action = action
  }

  var body: some View {
    Button(action: action) {
      Text(label)
        .font(.body.bold())
        .foregroundStyle(Palette.onAccent)
        .frame(maxWidth: .infinity, minHeight: 44)
        .background(kind.color, in: .rect(cornerRadius: 14))
    }
    .buttonStyle(.plain)
  }
}
