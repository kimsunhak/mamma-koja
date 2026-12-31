# 애플워치 앱

마지막 수유·수면·기저귀가 얼마나 지났는지 보고, 지금 일을 기록하고, 날짜별 기록을 보는 워치 앱이에요. App Store 에 없어서 Mac 에서 직접 설치해요. 지난 기록을 고치거나 지우는 일과 앨범은 휴대폰에서 해요.

## 내 워치에 설치하기

Mac 의 Xcode, [XcodeGen](https://github.com/yonaskolb/XcodeGen), 워치와 연결된 아이폰이 필요해요. watchOS 10 이상에서 동작해요. Apple 계정은 무료여도 돼요.

1. Xcode 의 Settings → Accounts 에서 Apple 계정으로 로그인해요.
2. 설정 파일을 만들고 서버 주소, 앱 식별자, 팀 번호를 고쳐요. 이 파일은 git 에 올라가지 않아요.

   ```sh
   cp apps/mamma-koja-watch/Config/Local.example.xcconfig apps/mamma-koja-watch/Config/Local.xcconfig
   ```

3. Xcode 프로젝트를 만들어 열어요.

   ```sh
   cd apps/mamma-koja-watch && xcodegen && open MammaKojaWatch.xcodeproj
   ```

4. 아이폰을 Mac 에 케이블로 연결하고, 아이폰과 워치에서 이 컴퓨터를 신뢰해요. Xcode 가 안내하면 두 기기의 설정에서 개발자 모드를 켜요.
5. Xcode 위쪽에서 내 워치를 고르고 실행(⌘R)해요.
6. 워치에 뜬 숫자 6자리를 휴대폰 맘마코자의 "설정" → "애플워치 연결"에 넣어요. 숫자는 10분 동안 쓸 수 있어요.

## 7일마다 다시 설치하기

무료 계정으로 설치한 앱은 [7일 뒤에 열리지 않아요](https://developer.apple.com/support/compare-memberships/). 위의 5번만 다시 하면 돼요. 기록은 서버에 있어서 사라지지 않아요. 앱을 지우지 않고 덮어 설치하면 보통 다시 연결하지 않아도 돼요.

## 워치를 잃어버렸을 때

휴대폰의 "설정" → "애플워치 연결"에서 "연결 끊기"를 눌러요. 그 워치는 바로 기록을 보거나 남길 수 없어요. 휴대폰에서 로그아웃하는 것만으로는 끊기지 않아요.

## 개발하기

| 위치          | 역할                                                     |
| ------------- | -------------------------------------------------------- |
| `Core`        | 서버와의 통신, 연결 상태, 표시 문구. Mac 에서 테스트해요 |
| `App`         | 워치 화면                                                |
| `Config`      | 서버 주소와 서명 설정                                    |
| `project.yml` | Xcode 프로젝트 설정. 고치면 `xcodegen` 을 다시 실행해요  |

`Local.xcconfig` 가 없으면 `pnpm dev` 로 켠 서버(`http://127.0.0.1:3210`)를 써요. 시뮬레이터에서 개발할 때 편해요.

```sh
cd apps/mamma-koja-watch/Core && swift test
```

`pnpm` 명령은 워치 앱을 검사하지 않아요. 서버의 `src/app/api/watch` 를 바꾸면 이미 설치한 워치 앱도 그대로 동작해야 해요.
