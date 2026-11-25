import type { NextConfig } from "next";

// Spring 백엔드 주소 (기본 로컬 8080)
const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://localhost:8080";

// 수집 실행은 1분 이상 걸림 > 프록시 대기 한도 (5분)
const BACKEND_PROXY_TIMEOUT_MILLISECONDS = 300_000;

const nextConfig: NextConfig = {
  // 배포 이미지용: 실행에 필요한 파일만 .next/standalone 으로 모음 (frontend/Dockerfile 이 사용)
  output: "standalone",
  cacheComponents: true,
  // 응답 압축 끔: 켜 두면 프록시가 실시간 단계 스트림(SSE)을 모아서 한꺼번에 보냄 (#4)
  compress: false,
  // 개발 서버의 화면 구석 표시 끔 (시연 화면에 겹침)
  devIndicators: false,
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
      // 엔진 MCP 서버 (대시보드가 안내하는 주소가 이 출처에서도 동작하도록)
      {
        source: "/mcp",
        destination: `${backendOrigin}/mcp`,
      },
    ];
  },
};

export default nextConfig;
