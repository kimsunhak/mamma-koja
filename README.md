# 맘마코자

가족이 함께 쓰는 아기 기록 앱이에요. 모유수유, 분유·유축, 수면, 기저귀를 기록하고 날짜별 합계를 봐요. "설정"에 아기 이름과 생년월일을 넣으면 홈에 태어난 지 며칠째, 몇 개월인지 보여줘요. 아기를 여러 명 추가하면 홈과 "날짜별"에서 아기를 골라 따로 기록해요.

집에 있는 Mac 에서 실행하고, Tailscale(등록한 기기끼리만 연결하는 사설망)로 가족 휴대폰에서 접속해요. 로그인 화면이 없으니 **인터넷에 직접 공개하지 마세요.** 주소를 아는 누구나 기록을 보고 지울 수 있게 돼요.

## 집 Mac 에 설치하기

Node.js 22 이상과 Tailscale 이 필요해요.

1. 이 폴더를 집 Mac 으로 옮겨요. `node_modules` 와 `.next` 폴더는 빼도 돼요. 문서·데스크탑·다운로드 폴더는 macOS 가 접근을 막을 수 있으니 홈 폴더 바로 아래에 두세요.
2. 옮긴 폴더에서 설치해요. Mac 에 로그인하면 앱이 저절로 켜져요.

   ```sh
   sh scripts/install-mac.sh
   ```

3. 가족 기기에서 접속할 주소를 만들어요. `https://` 로 시작하는 주소가 나와요.

   ```sh
   tailscale serve --bg 3210
   ```

4. 시스템 설정에서 Mac 의 자동 잠자기를 꺼요. 잠자는 동안에는 접속할 수 없어요.
5. 가족 휴대폰에 Tailscale 을 설치하고 같은 사설망에 연결해요. 3번 주소를 열고 "홈 화면에 추가"를 누르면 앱처럼 쓸 수 있어요.

Mac 을 다시 켠 뒤에는 한 번 로그인해야 앱이 켜져요.

새 버전을 받으면 2번 명령을 다시 실행해요. 기록은 그대로 남아요.

## 기록 보관

- 기록은 `data/mamma-koja.db` 파일 하나에 있어요. 다른 서버로 옮길 때 앱을 끄고 이 파일을 복사해요.
- 매일 새벽 4시에 `data/backups` 로 복사하고 최근 30개를 남겨요. 바로 백업하려면 `npx pnpm@10.33.0 backup` 을 실행해요.
- 백업도 같은 Mac 에 있어요. Mac 이 고장 나면 함께 사라지니 가끔 다른 곳에 복사해 두세요.

자동 실행을 끄려면 아래 명령을 실행해요. 기록은 지워지지 않아요.

```sh
for name in server backup; do launchctl bootout "gui/$(id -u)/com.mamma-koja.$name"; rm "$HOME/Library/LaunchAgents/com.mamma-koja.$name.plist"; done
```

## 개발

구조와 컨벤션은 `CLAUDE.md` 와 `docs/` 를 보세요. pnpm 10.33.0 이 필요해요. 없으면 `npm install -g pnpm@10.33.0` 으로 설치해요.

| 명령                                | 하는 일                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                      | 의존성 설치                                                                                                                  |
| `pnpm dev`                          | 개발 서버를 `http://127.0.0.1:3210` 에서 실행                                                                                |
| `pnpm build` / `pnpm start`         | 운영용으로 빌드 / 빌드한 앱을 `http://127.0.0.1:3210` 에서 실행                                                              |
| `pnpm lint`                         | 코드 규칙 검사                                                                                                               |
| `pnpm format` / `pnpm format:check` | 포맷 자동 수정 / 검사                                                                                                        |
| `pnpm typecheck`                    | 타입 검사                                                                                                                    |
| `pnpm test`                         | 단위 테스트                                                                                                                  |
| `pnpm test:e2e`                     | 브라우저 테스트. 처음에는 `pnpm --filter @mamma-koja/mamma-koja exec playwright install chromium-headless-shell` 이 필요해요 |

날짜와 시각은 기기 설정과 상관없이 한국 시간으로 계산해요.
