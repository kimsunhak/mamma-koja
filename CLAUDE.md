# CLAUDE.md

가족이 함께 쓰는 아기 기록 앱의 모노레포예요. 상세 문서는 `docs/`에 있고, 여기에는 포인터와 요약만 둬요.

## Quick Reference

| 하려는 일                                                  | 문서                                                                               |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 앱이 무엇인지 소개하는 글을 보고 싶어요                    | [README.md](./README.md)                                                           |
| 인터넷에 올리거나 가족을 초대하고 싶어요                   | [docs/guides/deployment.md](./docs/guides/deployment.md)                           |
| 개발 명령이 하는 일을 알고 싶어요                          | [docs/guides/development.md](./docs/guides/development.md)                         |
| 애플워치 앱을 설치하거나 고치고 싶어요                     | [docs/guides/apple-watch.md](./docs/guides/apple-watch.md)                         |
| 모노레포 구조, 앱 내부 폴더의 역할을 알고 싶어요           | [docs/architecture/overview.md](./docs/architecture/overview.md)                   |
| 의존 방향 규칙, `packages/ui` 공유 범위 경계를 알고 싶어요 | [docs/architecture/dependency-layers.md](./docs/architecture/dependency-layers.md) |
| 코드 스타일, Prettier/ESLint 규칙을 확인하고 싶어요        | [docs/conventions/code-style.md](./docs/conventions/code-style.md)                 |
| 커밋 메시지 형식을 확인하고 싶어요                         | [docs/conventions/commits.md](./docs/conventions/commits.md)                       |
| 워크스페이스에 의존성을 추가하고 싶어요                    | [docs/guides/dependencies.md](./docs/guides/dependencies.md)                       |
| 에러가 났어요                                              | [docs/troubleshooting/common-errors.md](./docs/troubleshooting/common-errors.md)   |

## 저장소 구조

```
baby-house/
├── apps/
│   ├── mamma-koja/            # @mamma-koja/mamma-koja — 아기 기록 앱, 포트 3210
│   └── mamma-koja-watch/      # 애플워치 앱 (SwiftUI). pnpm 워크스페이스가 아니에요
├── packages/
│   ├── tsconfig/              # @mamma-koja/tsconfig — 공유 tsconfig
│   ├── eslint-config/         # @mamma-koja/eslint-config — 공유 ESLint flat config
│   └── ui/                    # @mamma-koja/ui — 디자인 토큰 + cn() + 원시 컴포넌트
├── data/                      # 개발용 데이터베이스와 사진, 예전 기록 (git 제외)
├── docs/                      # 상세 문서
└── plans/                     # 설계 결정 기록 (작성 시점 기록, 현재 정책 아님)
```

## 의존 방향

```
packages/tsconfig → packages/eslint-config → packages/ui → apps/*
```

상세 규칙과 `packages/ui` 공유 범위 경계는 [docs/architecture/dependency-layers.md](./docs/architecture/dependency-layers.md)를 보세요.

## 자주 쓰는 명령

`pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm format:check`를 루트에서 실행해요. 각 명령이 하는 일은 [docs/guides/development.md](./docs/guides/development.md)에 있어요.

## 기술 스택

Node 22.13 이상, pnpm 10.33.0, Turborepo, Next 16.5.3 App Router, React 19.3.1, TypeScript 5.9.3(strict), ESLint 9.39.5(flat config), Tailwind v4(CSS-first `@theme`), Supabase Postgres(`pg`, node-pg-migrate), Supabase Storage(`@supabase/storage-js`), 카카오 로그인(OpenID Connect), Vitest, Playwright. 애플워치 앱은 Swift 6, SwiftUI, XcodeGen이에요.

## 제약

- **`data/mamma-koja.db`는 실제 기록이에요**: 지우거나 옮기지 않아요. 개발할 때는 `data/development/`를 써요.
- **다른 가족의 기록을 볼 수 없어야 해요**: 아기·기록·가족을 읽거나 바꾸는 저장소 함수는 로그인한 사람의 번호를 받아 SQL에서 가족을 확인해요. 화면이 보낸 번호만 믿으면 다른 가족의 기록이 새어 나가요.
- **저장소가 공개되어 있어요**: 키와 토큰, 기록 파일을 커밋하지 않아요. 값은 Vercel 환경 변수와 `.env*.local`에만 둬요.
- **시간은 한국 시간이에요**: 날짜와 시각 계산은 `apps/mamma-koja/src/lib/time.ts`를 써요.
- **`packages/ui` 공유 범위**: 디자인 토큰 + `cn()` + props만으로 동작하는 원시 컴포넌트까지만 올려요. 기록 폼·달력 같은 도메인 컴포넌트는 앱에 남겨요.
- **로컬 품질 게이트 없음**: git hook이 없어요. 커밋 전에 `pnpm format:check`·`pnpm lint`·`pnpm typecheck`·`pnpm test`를 손으로 돌려요.

## 문서화

- **톤**: 친근한 해요체예요. `plans/`는 작성 시점 기록이라 고치지 않아요.
- **언어**: 본문은 한국어로 써요. 식별자·경로·명령은 백틱으로 감싸고 영어 원문을 유지해요.
