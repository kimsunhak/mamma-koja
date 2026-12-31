# 개발하기

구조와 컨벤션은 `CLAUDE.md` 와 `docs/` 를 보세요. pnpm 10.33.0 이 필요해요. 없으면 `npm install -g pnpm@10.33.0` 으로 설치해요.

| 명령                                | 하는 일                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                      | 의존성 설치                                                                                                                  |
| `pnpm dev`                          | 개발 서버를 `http://127.0.0.1:3210` 에서, 개발용 데이터베이스를 3220 포트에서 실행                                           |
| `pnpm build` / `pnpm start`         | 운영용으로 빌드 / 빌드한 앱을 `http://127.0.0.1:3210` 에서 실행                                                              |
| `pnpm lint`                         | 코드 규칙 검사                                                                                                               |
| `pnpm format` / `pnpm format:check` | 포맷 자동 수정 / 검사                                                                                                        |
| `pnpm typecheck`                    | 타입 검사                                                                                                                    |
| `pnpm test`                         | 단위 테스트                                                                                                                  |
| `pnpm test:e2e`                     | 브라우저 테스트. 처음에는 `pnpm --filter @mamma-koja/mamma-koja exec playwright install chromium-headless-shell` 이 필요해요 |

날짜와 시각은 기기 설정과 상관없이 한국 시간으로 계산해요.
