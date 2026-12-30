import baseConfig from "@mamma-koja/eslint-config/base";

export default [
  ...baseConfig,
  {
    ignores: [
      "node_modules/",
      "apps/**/node_modules/",
      "packages/**/node_modules/",
      "apps/**/.next/",
      "apps/**/.turbo/",
      "packages/**/.turbo/",
      "packages/**/dist/",
      ".turbo/"
    ]
  }
];
