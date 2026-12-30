# 자주 겪는 에러

## `Cannot find module 'next/dist/compiled/babel/eslint-parser'`

`eslint-config-next`가 `next`를 의존성으로 선언하지 않고 참조해서 나는 에러예요. 루트 `.npmrc`에 아래 줄이 있어야 해요.

```
public-hoist-pattern[]=next
```

## `Could not locate the bindings file` (better-sqlite3)

데이터베이스 모듈의 설치 스크립트가 실행되지 않았거나, 설치한 뒤 Node 버전을 바꿨을 때 나요. `pnpm-workspace.yaml`의 `onlyBuiltDependencies`에 `better-sqlite3`가 있는지 확인하고 `pnpm rebuild better-sqlite3`를 실행해요.

## Tailwind 클래스가 화면에 적용되지 않을 때

`packages/ui/src/styles/globals.css`의 `@source` 두 줄이 `packages/ui`와 `apps/*`를 가리키는지 확인해요. 이 경로 밖의 파일에서 쓴 클래스는 빌드 결과에 들어가지 않아요.

## `AGENTS.md`가 저절로 바뀔 때

루트 파일은 Turborepo가, `apps/mamma-koja/AGENTS.md`는 Next.js가 안내 블록을 써요. 바뀐 내용을 그대로 커밋해요. 블록 밖에 쓴 내용은 유지돼요.
