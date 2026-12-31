import MammaKojaCore
import SwiftUI

/// 휴대폰 앱의 어두운 화면과 같은 색이다.
enum Palette {
  static let accent = Color(hex: 0xb3b8ff)
  static let onAccent = Color(hex: 0x171a3a)
  static let surface = Color(hex: 0x1c2040)
  static let danger = Color(hex: 0xff9dad)
}

extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double(hex >> 16 & 0xff) / 255, green: Double(hex >> 8 & 0xff) / 255,
      blue: Double(hex & 0xff) / 255)
  }
}

extension RecordKind {
  var color: Color {
    switch self {
    case .breast: Color(hex: 0xffa3c0)
    case .expressed: Color(hex: 0xeaacf6)
    case .formula: Color(hex: 0xffce7a)
    case .pumping: Color(hex: 0x93d1ff)
    case .sleep: Color(hex: 0xb9bbff)
    case .diaper: Color(hex: 0x7fe0cd)
    }
  }

  var tint: Color {
    switch self {
    case .breast: Color(hex: 0x46233f)
    case .expressed: Color(hex: 0x40264c)
    case .formula: Color(hex: 0x43341f)
    case .pumping: Color(hex: 0x183955)
    case .sleep: Color(hex: 0x2c2f66)
    case .diaper: Color(hex: 0x17403f)
    }
  }
}

struct ProblemText: View {
  let text: String

  init(_ text: String) {
    self.text = text
  }

  var body: some View {
    Text(text)
      .font(.footnote)
      .foregroundStyle(Palette.danger)
      .multilineTextAlignment(.center)
  }
}
