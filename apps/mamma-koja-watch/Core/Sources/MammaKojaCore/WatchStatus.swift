public struct Baby: Decodable, Identifiable, Equatable, Sendable {
  public let id: Int
  public let name: String

  public init(id: Int, name: String) {
    self.id = id
    self.name = name
  }
}

public struct LatestRecords: Decodable, Equatable, Sendable {
  public let feeding: BabyRecord?
  public let sleep: BabyRecord?
  public let diaper: BabyRecord?

  public init(feeding: BabyRecord?, sleep: BabyRecord?, diaper: BabyRecord?) {
    self.feeding = feeding
    self.sleep = sleep
    self.diaper = diaper
  }
}

public struct WatchStatus: Decodable, Equatable, Sendable {
  public struct Selected: Decodable, Equatable, Sendable {
    public let babyId: Int
    public let latest: LatestRecords
    public let ongoing: [BabyRecord]

    public init(babyId: Int, latest: LatestRecords, ongoing: [BabyRecord]) {
      self.babyId = babyId
      self.latest = latest
      self.ongoing = ongoing
    }
  }

  public let babies: [Baby]
  /// 휴대폰에서 아기 정보를 넣기 전이면 없다.
  public let selected: Selected?

  public init(babies: [Baby], selected: Selected?) {
    self.babies = babies
    self.selected = selected
  }
}

/// 날짜는 `YYYY-MM-DD` 다.
public struct WatchDay: Decodable, Equatable, Sendable {
  public let date: String
  public let previousDate: String
  /// 오늘이면 없다.
  public let nextDate: String?
  /// 최근 기록이 앞에 온다.
  public let records: [BabyRecord]

  public init(date: String, previousDate: String, nextDate: String?, records: [BabyRecord]) {
    self.date = date
    self.previousDate = previousDate
    self.nextDate = nextDate
    self.records = records
  }
}
