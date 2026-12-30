# 의존성 추가하기

버전은 범위(`^`) 없이 고정해요.

## 앱이나 패키지에 추가

```bash
pnpm --filter @mamma-koja/mamma-koja add --save-exact zod
```

개발 의존성은 `-D`를 붙여요. 저장소 전체에서 쓰는 도구는 `pnpm add -D -w --save-exact <이름>`으로 루트에 추가해요.

## 내부 패키지 참조

버전 번호 대신 `workspace:*`를 써요.

```json
{
  "dependencies": {
    "@mamma-koja/ui": "workspace:*"
  }
}
```

## 설치 스크립트가 있는 패키지

pnpm은 허용한 패키지만 설치 스크립트를 실행해요. 네이티브 모듈을 추가하면 `pnpm-workspace.yaml`의 `onlyBuiltDependencies`에도 넣어요.

## 추가한 뒤 확인

`pnpm typecheck`와 `pnpm lint`를 실행해요.
