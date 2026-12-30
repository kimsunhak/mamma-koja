# 맘마코자

가족이 함께 쓰는 아기 기록 앱이에요. 모유수유, 분유·유축, 수면, 기저귀를 기록하고 날짜별 합계를 봐요. 아기를 여러 명 추가하면 홈과 "날짜별"에서 아기를 골라 따로 기록해요.

카카오로 로그인하고, 초대받은 가족만 기록을 봐요. 앱은 Vercel 에서 실행하고 기록은 Turso(인터넷에서 쓰는 SQLite 데이터베이스)에 저장해요.

## 인터넷에 올리기

카카오, Turso, Vercel 계정이 필요해요. 아래의 `<주소>` 는 Vercel 이 정해 주는 `https://<프로젝트 이름>.vercel.app` 이에요.

1. **Turso**: 데이터베이스를 도쿄(`aws-ap-northeast-1`)에 만들고, 데이터베이스 주소(`libsql://` 로 시작)와 토큰을 복사해요.
2. **카카오 디벨로퍼스**: 앱을 만들고 아래처럼 설정해요. 메뉴 위치는 [카카오 로그인 설정 문서](https://developers.kakao.com/docs/latest/ko/kakaologin/prerequisite)에서 확인해요.
   - 카카오 로그인과 OpenID Connect 를 켜요.
   - 동의항목에서 닉네임을 받도록 설정해요.
   - REST API 키의 리다이렉트 URI 에 `<주소>/api/auth/kakao/callback` 을 넣어요.
   - REST API 키와 클라이언트 시크릿을 복사해요.
3. **Vercel**: 이 GitHub 저장소를 가져오고 Root Directory 를 `apps/mamma-koja` 로 정해요. 아래 환경 변수를 Production 에만 넣고 배포해요.

   | 이름                  | 값                               |
   | --------------------- | -------------------------------- |
   | `TURSO_DATABASE_URL`  | 1번에서 복사한 주소              |
   | `TURSO_AUTH_TOKEN`    | 1번에서 복사한 토큰              |
   | `KAKAO_REST_API_KEY`  | 2번에서 복사한 REST API 키       |
   | `KAKAO_CLIENT_SECRET` | 2번에서 복사한 클라이언트 시크릿 |

4. **첫 가족 만들기**: 이 저장소에서 `apps/mamma-koja/.env.production.local` 파일을 만들고 `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `APP_ORIGIN=<주소>` 를 적어요. 이 파일은 git 에 올라가지 않아요. 아래 명령이 보여주는 링크를 열고 로그인하면 첫 가족을 만들고 앱 관리자가 돼요.

   ```sh
   pnpm --filter @mamma-koja/mamma-koja invite:first-family
   ```

5. **기존 기록 옮기기**: 집 Mac 에서 쓰던 `data/mamma-koja.db` 가 있으면 가족을 만든 뒤, 아기를 추가하기 전에 실행해요. 원본은 바뀌지 않아요.

   ```sh
   pnpm --filter @mamma-koja/mamma-koja import:local-records
   ```

## 가족 초대하기

- **우리 가족**: 가족 관리자가 "설정"에서 "가족 초대 링크 만들기"를 눌러 보내요. 7일 동안 여러 명이 쓸 수 있어요.
- **다른 가족**: 앱 관리자가 "설정"에서 "새 가족 링크 만들기"를 눌러 보내요. 받은 사람은 자기 가족을 따로 만들고, 서로의 기록은 볼 수 없어요.
- 가족 관리자는 구성원을 관리자로 바꾸거나 내보내고, 아기를 지울 수 있어요. 기록은 모두 남기고 고칠 수 있어요.

휴대폰에서 "홈 화면에 추가"를 누르면 앱처럼 쓸 수 있어요.

## 기록 보관

기록은 Turso 에만 있어요. 무료 요금제로 되돌릴 수 있는 기간은 짧으니, 실수로 지웠으면 바로 Turso 에서 되돌리세요.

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
