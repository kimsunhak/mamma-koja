import Foundation

public enum RecordKind: String, Codable, Sendable, CaseIterable {
  case breast, expressed, formula, pumping, sleep, diaper

  public var label: String {
    switch self {
    case .breast: "모유수유"
    case .expressed: "유축수유"
    case .formula: "분유수유"
    case .pumping: "유축"
    case .sleep: "수면"
    case .diaper: "기저귀"
    }
  }
}

public enum DiaperContents: String, Codable, Sendable, CaseIterable {
  case pee, poop, both

  public var label: String {
    switch self {
    case .pee: "소변"
    case .poop: "대변"
    case .both: "소변·대변"
    }
  }
}

/// 서버와 주고받는 시각은 모두 1970년부터 센 밀리초다.
public typealias EpochMs = Int64

extension Date {
  public init(epochMs: EpochMs) {
    self.init(timeIntervalSince1970: Double(epochMs) / 1000)
  }

  public var epochMs: EpochMs {
    EpochMs((timeIntervalSince1970 * 1000).rounded(.down))
  }
}

public struct BabyRecord: Decodable, Identifiable, Equatable, Sendable {
  public let id: Int
  public let kind: RecordKind
  public let startedAt: EpochMs
  public let endedAt: EpochMs?
  public let amountMl: Int?
  public let contents: DiaperContents?

  public init(
    id: Int, kind: RecordKind, startedAt: EpochMs, endedAt: EpochMs? = nil,
    amountMl: Int? = nil, contents: DiaperContents? = nil
  ) {
    self.id = id
    self.kind = kind
    self.startedAt = startedAt
    self.endedAt = endedAt
    self.amountMl = amountMl
    self.contents = contents
  }

  public var title: String {
    if let amountMl { return "\(kind.label) \(amountMl)ml" }
    if let contents { return "\(kind.label) \(contents.label)" }
    return kind.label
  }

  /// 보고 있는 날과 다른 날의 시각에는 날짜를 붙인다.
  public func time(viewedOn day: Date) -> String {
    let start = Date(epochMs: startedAt)
    let startClock = KoreanTime.clock(start, now: day)
    guard let endedAt else {
      let isOngoing = kind != .diaper && kind != .pumping
      return isOngoing ? "\(startClock)부터" : startClock
    }
    let end = Date(epochMs: endedAt)
    return
      "\(startClock) ~ \(KoreanTime.clock(end, now: day)) (\(KoreanTime.elapsed(since: start, now: end)))"
  }
}

/// 워치에서 새로 남기는 기록. 수유와 수면은 진행 중으로 시작하고, 유축과 기저귀는 바로 끝난다.
public enum NewRecord: Equatable, Sendable {
  case breast
  case expressed(amountMl: Int)
  case formula(amountMl: Int)
  case pumping(amountMl: Int)
  case sleep
  case diaper(DiaperContents)

  var kind: RecordKind {
    switch self {
    case .breast: .breast
    case .expressed: .expressed
    case .formula: .formula
    case .pumping: .pumping
    case .sleep: .sleep
    case .diaper: .diaper
    }
  }
}

struct CreateRecordBody: Encodable {
  let babyId: Int
  let record: Record

  struct Record: Encodable {
    let new: NewRecord
    let startedAt: EpochMs

    enum CodingKeys: String, CodingKey {
      case kind, startedAt, endedAt, amountMl, contents
    }

    func encode(to encoder: Encoder) throws {
      var container = encoder.container(keyedBy: CodingKeys.self)
      try container.encode(new.kind, forKey: .kind)
      try container.encode(startedAt, forKey: .startedAt)
      switch new {
      case .breast, .sleep:
        try container.encodeNil(forKey: .endedAt)
      case .expressed(let amountMl), .formula(let amountMl):
        try container.encodeNil(forKey: .endedAt)
        try container.encode(amountMl, forKey: .amountMl)
      case .pumping(let amountMl):
        try container.encode(amountMl, forKey: .amountMl)
      case .diaper(let contents):
        try container.encode(contents, forKey: .contents)
      }
    }
  }
}
