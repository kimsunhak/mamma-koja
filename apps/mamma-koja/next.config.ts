import type { NextConfig } from "next";

/** 앱 폴더 밖에 있는 `@mamma-koja/ui` 까지 찾으려면 저장소 루트를 기준으로 삼아야 한다. */
const REPOSITORY_ROOT = new URL("../../", import.meta.url).pathname;

const nextConfig: NextConfig = {
  outputFileTracingRoot: REPOSITORY_ROOT,
  turbopack: { root: REPOSITORY_ROOT }
};

export default nextConfig;
