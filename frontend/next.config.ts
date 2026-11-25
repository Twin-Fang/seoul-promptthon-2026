import type { NextConfig } from "next";

// Spring 백엔드 주소 (기본 로컬 8080)
const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://localhost:8080";

// 수집 실행은 1분 이상 걸림 > 프록시 대기 한도 (5분)
const BACKEND_PROXY_TIMEOUT_MILLISECONDS = 300_000;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    proxyTimeout: BACKEND_PROXY_TIMEOUT_MILLISECONDS,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 브라우저는 같은 출처 /api 만 호출, 실제 처리는 Spring
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
