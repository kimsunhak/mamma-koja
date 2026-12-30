import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

// eslint-config-next 의 typescript 블록이 .ts/.tsx 에만 파서를 붙인다.
// .mts/.cts 를 넣으면 Babel 파서로 파싱되면서 타입 요구 규칙이 터진다.
const TS_FILES = ["**/*.ts", "**/*.tsx"];

export default tseslint.config(
  eslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node
      }
    }
  },
  {
    files: TS_FILES,
    extends: [...tseslint.configs.recommended],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }
      ],
      "@typescript-eslint/consistent-type-imports": "error"
    }
  },
  {
    ignores: ["dist/", "node_modules/", ".turbo/", ".next/"]
  }
);
