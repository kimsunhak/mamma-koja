# 코드 스타일

## Prettier

루트 `.prettierrc`에 정의돼 있어요. 더블쿼트, 들여쓰기 2칸, 세미콜론을 쓰고 마지막 항목 뒤에 쉼표를 붙이지 않아요. 확인은 `pnpm format:check`, 수정은 `pnpm format`이에요. 마크다운도 대상이에요.

## ESLint

`packages/eslint-config`가 공유 설정을 제공해요.

- `base.js` — `typescript-eslint` 추천 규칙을 `.ts`/`.tsx`에 적용해요. 타입만 쓰는 import는 `import type`이어야 해요. `_`로 시작하는 이름은 쓰지 않아도 허용해요.
- `next.js` — `base.js`에 `eslint-config-next`의 `core-web-vitals` 규칙을 더해요.

규칙을 끌 때는 바로 위에 이유를 적어요.

## 네이밍

- 워크스페이스 패키지 이름은 `@mamma-koja/<이름>`이에요.
- 파일과 폴더 이름은 kebab-case예요.

## 글자와 간격

글꼴은 나눔스퀘어라운드 하나만 써요. 화면마다 따로 정하면 나란히 놓인 글자의 모양과 시작하는 선이 어긋나요.

| 역할                 | 클래스                                      |
| -------------------- | ------------------------------------------- |
| 화면 제목            | `text-2xl font-extrabold`                   |
| 구역 제목            | `Section` 컴포넌트                          |
| 큰 숫자, 강조하는 값 | `font-extrabold`, 크기는 자리에 맞게 골라요 |
| 버튼                 | `font-bold`, 나란히 놓인 버튼은 크기도 같게 |
| 입력칸 라벨          | `text-sm font-bold text-muted`              |
| 설명                 | `text-sm text-muted`                        |

| 간격                 | 크기               |
| -------------------- | ------------------ |
| 화면 양옆            | 20px (`px-5`)      |
| 한 항목의 두 줄 사이 | 4px (`mt-1`)       |
| 라벨과 입력칸 사이   | 8px (`mb-2`)       |
| 제목과 내용 사이     | 12px (`mb-3`)      |
| 구역 사이            | 32px (`space-y-8`) |
