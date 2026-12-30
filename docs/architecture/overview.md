# 모노레포 구조

pnpm workspace와 Turborepo로 앱과 공유 패키지를 나눠요.

## 워크스페이스

- **`apps/mamma-koja`** — 수유·수면·기저귀를 아기별로 기록하고 날짜별 합계와 아기 나이를 보는 앱이에요.
- **`packages/tsconfig`** — `base.json`(공통 컴파일러 옵션), `next.json`, `react.json`이 있어요. 각 워크스페이스의 `tsconfig.json`이 `extends`로 가져다 써요.
- **`packages/eslint-config`** — `base.js`(TypeScript 공통 규칙), `next.js`(Next 전용 규칙 추가)가 있어요. 각 워크스페이스의 `eslint.config.mjs`가 가져다 써요.
- **`packages/ui`** — 디자인 토큰(`src/styles/globals.css`), `cn()`(`src/lib/utils.ts`), 원시 컴포넌트(`src/components/`)가 있어요. 공유 범위는 [dependency-layers.md](./dependency-layers.md)에서 다뤄요.

## 앱 내부 폴더

| 위치                     | 역할                                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `src/app`                | 라우트. 주소 확인, 데이터 호출, 화면 조립만 해요                                                                            |
| `src/components/<기능>/` | 한 기능의 컴포넌트, 서버 액션(`*-actions.ts`), 훅(`use-*.ts`). 여러 기능이 함께 쓰는 것은 `src/components` 바로 아래에 둬요 |
| `src/lib/api`            | 데이터베이스 접근. 연결, 조회·저장 함수, 타입(`*-types.ts`), 페이지 데이터(`*-data.ts`)                                     |
| `src/lib`                | 입력 검증, 표시 문구, 합계, 시간 계산 같은 순수 함수                                                                        |
| `tests/e2e`              | 브라우저 테스트                                                                                                             |
| `scripts`                | 백업 스크립트                                                                                                               |

단위 테스트는 대상 파일 옆에 `*.test.ts`로 둬요.

## 기록 파일의 위치

기록은 앱 폴더가 아니라 저장소 루트의 `data/`에 있어요. 앱과 백업 스크립트는 `MAMMA_KOJA_DATA_DIR`이 있으면 그 폴더를 쓰고, 없으면 앱 폴더 기준 `../../data`를 써요. 그래서 두 가지 모두 앱 폴더에서 실행해야 해요. 루트의 `pnpm` 명령은 앱 폴더로 옮겨 실행해 줘요.
