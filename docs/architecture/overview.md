# 모노레포 구조

pnpm workspace와 Turborepo로 앱과 공유 패키지를 나눠요.

## 워크스페이스

- **`apps/mamma-koja`** — 수유·수면·기저귀를 아기별로 기록하고 날짜별 합계와 아기 나이를 보는 앱이에요.
- **`apps/mamma-koja-watch`** — 애플워치 앱이에요. Swift 로 만들어서 pnpm 워크스페이스에 들어가지 않고, 서버의 `/api/watch` 만 불러요. 설치와 폴더 구조는 [apple-watch.md](../guides/apple-watch.md)에 있어요.
- **`packages/tsconfig`** — `base.json`(공통 컴파일러 옵션), `next.json`, `react.json`이 있어요. 각 워크스페이스의 `tsconfig.json`이 `extends`로 가져다 써요.
- **`packages/eslint-config`** — `base.js`(TypeScript 공통 규칙), `next.js`(Next 전용 규칙 추가)가 있어요. 각 워크스페이스의 `eslint.config.mjs`가 가져다 써요.
- **`packages/ui`** — 디자인 토큰(`src/styles/globals.css`), `cn()`(`src/lib/utils.ts`), 원시 컴포넌트(`src/components/`)가 있어요. 공유 범위는 [dependency-layers.md](./dependency-layers.md)에서 다뤄요.

## 앱 내부 폴더

| 위치                     | 역할                                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `src/app`                | 라우트. 주소 확인, 데이터 호출, 화면 조립만 해요                                                                            |
| `src/components/<기능>/` | 한 기능의 컴포넌트, 서버 액션(`*-actions.ts`), 훅(`use-*.ts`). 여러 기능이 함께 쓰는 것은 `src/components` 바로 아래에 둬요 |
| `src/lib/api`            | 데이터베이스와 사진 저장소 접근. 연결, 조회·저장 함수, 타입(`*-types.ts`), 페이지 데이터(`*-data.ts`)                       |
| `src/lib`                | 입력 검증, 표시 문구, 합계, 시간 계산 같은 순수 함수                                                                        |
| `migrations`             | 데이터베이스를 바꾸는 SQL 파일                                                                                              |
| `tests/e2e`              | 브라우저 테스트                                                                                                             |
| `scripts`                | 개발용 데이터베이스 켜기, 개발용 사진 저장소 켜기, 운영 데이터베이스 바꾸기, 첫 가족 링크 만들기, 기존 기록 옮기기          |

단위 테스트는 대상 파일 옆에 `*.test.ts`로 둬요.

## 데이터베이스

`POSTGRES_URL`이 있으면 그 주소에 저장하고, 없으면 `pnpm dev`가 함께 켜는 개발용 데이터베이스를 써요. 개발용 기록은 저장소 루트의 `data/development/`에 남아요. Vercel에서는 주소가 없으면 오류를 내요.

- **테이블**: 앱은 테이블을 만들지 않아요. `migrations/`의 SQL 파일을 번호 순서로 한 번씩 실행해 만들어요. 운영은 Vercel이 배포할 때, 개발용과 테스트용은 켤 때 실행해요. 실행한 파일은 `migrations.applied` 테이블에 남아요.
- **개발용과 테스트용**: 설치가 필요 없는 PGlite(Postgres)를 써요. 요청을 하나씩 처리하므로 동시에 저장할 때의 문제는 드러나지 않아요.
- **공개 API 차단**: Supabase는 테이블을 인터넷에서 부르는 API로도 열어요. 새 테이블을 추가하는 SQL 파일에서 Row Level Security도 켜요.

## 앨범 사진

사진 파일은 Supabase Storage 의 비공개 버킷 `album` 에, 아기와 촬영 시각은 `album_photos` 테이블에 둬요.

- **주소**: 파일 주소를 휴대폰에 주지 않아요. `/api/album-photos/[id]/[size]` 가 가족인지 확인하고 파일을 전달해요.
- **순서**: 올릴 때는 파일을 먼저, 지울 때도 파일을 먼저 처리해요. 올리다 실패하면 목록에 남지 않고, 지우다 실패하면 목록에 남아 다시 지울 수 있어요.
- **아기를 지울 때**: 테이블의 줄은 함께 지워지지만 파일은 앱이 따로 지워요.
- **개발용과 테스트용**: `tests/local-storage.ts` 가 Storage 를 흉내 내 폴더에 저장해요. 개발용 사진은 `data/development-photos/` 에 남아요. `SUPABASE_URL` 이 있으면 그 주소를 써요.

## 로그인과 권한

1. `/api/auth/kakao`가 카카오로 보내고, `/api/auth/kakao/callback`이 돌아온 사람을 확인해요. 처음 온 사람은 쓸 수 있는 초대가 있을 때만 저장해요.
2. 로그인 상태는 `sessions` 테이블과 쿠키로 확인해요. 페이지 데이터 파일과 서버 액션은 `requireViewer()`로 시작해요.
3. 저장소 함수는 로그인한 사람의 번호를 받아, 그 사람이 속한 가족의 아기와 기록만 다뤄요.
4. 워치는 쿠키 대신 `watches` 테이블에 있는 열쇠로 확인해요. 워치에 뜬 숫자를 로그인한 휴대폰에 넣으면 그 사람의 워치가 돼요. 이 열쇠로는 `/api/watch` 만 부를 수 있어요.
