# 자주 겪는 에러

## `Cannot find module 'next/dist/compiled/babel/eslint-parser'`

`eslint-config-next`가 `next`를 의존성으로 선언하지 않고 참조해서 나는 에러예요. 루트 `.npmrc`에 아래 줄이 있어야 해요.

```
public-hoist-pattern[]=next
```

## `환경 변수 ... 이 없어요.`

Vercel 프로젝트의 환경 변수가 비어 있거나, 값을 넣은 뒤 다시 배포하지 않았을 때 나요. 내 컴퓨터에서는 `apps/mamma-koja/.env.example`을 `.env.local`로 복사해 채워요.

## `relation "..." does not exist`

데이터베이스에 테이블이 없어요. [배포와 운영](../guides/deployment.md)의 "첫 가족 만들기" 명령을 실행했는지, 그때 쓴 `POSTGRES_URL`이 Vercel의 값과 같은지 확인해요. 새 버전을 배포한 뒤에 나면 같은 문서의 "새 버전 배포하기" 명령을 실행해요.

## 카카오 로그인 화면에서 `KOE006`이 나올 때

카카오에 등록한 리다이렉트 URI가 앱이 보내는 주소와 달라요. `https://<앱 주소>/api/auth/kakao/callback`과 글자 하나까지 같은지 확인해요.

## Tailwind 클래스가 화면에 적용되지 않을 때

`packages/ui/src/styles/globals.css`의 `@source` 두 줄이 `packages/ui`와 `apps/*`를 가리키는지 확인해요. 이 경로 밖의 파일에서 쓴 클래스는 빌드 결과에 들어가지 않아요.

## `AGENTS.md`가 저절로 바뀔 때

루트 파일은 Turborepo가, `apps/mamma-koja/AGENTS.md`는 Next.js가 안내 블록을 써요. 바뀐 내용을 그대로 커밋해요. 블록 밖에 쓴 내용은 유지돼요.
