import SwiftUI

struct PairingView: View {
  let code: String?
  let problem: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 8) {
        Text("휴대폰과 연결하기")
          .font(.headline)
        if let code {
          Text(spaced(code))
            .font(.system(.largeTitle, design: .rounded, weight: .heavy))
            .monospacedDigit()
            .minimumScaleFactor(0.6)
            .lineLimit(1)
            .foregroundStyle(Palette.accent)
            .accessibilityLabel(code.map(String.init).joined(separator: " "))
          Text("휴대폰에서 맘마코자의 “설정”을 열고, “애플워치 연결”에 이 숫자를 넣어 주세요.")
            .font(.footnote)
            .foregroundStyle(.secondary)
            .multilineTextAlignment(.center)
        } else if problem == nil {
          ProgressView()
        }
        if let problem {
          ProblemText(problem)
        }
      }
      .frame(maxWidth: .infinity)
      .scenePadding(.horizontal)
    }
  }

  /// 옮겨 적기 쉽게 세 자리씩 띄운다.
  private func spaced(_ code: String) -> String {
    "\(code.prefix(3)) \(code.dropFirst(3))"
  }
}
