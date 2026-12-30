import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import baseConfig from "./base.js";

export default [
  ...baseConfig,
  ...nextCoreWebVitals,
  {
    ignores: ["dist/", "node_modules/", ".turbo/", ".next/"]
  }
];
