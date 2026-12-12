import type { NextConfig } from "next";
import packageManifest from "./package.json";

// Spring 백엔드 주소 (기본 로컬 8080)
const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://localhost:8080";

// 데이터 서버 주소: 있을 때만 비짓서울 웹훅을 그쪽으로 전달 (기본값 없음, 받는 쪽이 없으면 공개 POST 가 밖으로 나가지 않게)
const dataServerOrigin = process.env.DATA_SERVER_ORIGIN;

// 수집 실행은 1분 이상 걸림 > 프록시 대기 한도 (5분)
const BACKEND_PROXY_TIMEOUT_MILLISECONDS = 300_000;

const isDevelopment = process.env.NODE_ENV !== "production";

// Google 지도 키가 있을 때만 Google 출처 허용 (Maps JavaScript API 안내의 허용 목록)
const hasGoogleMapsKey = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim());
const googleMapsSources = hasGoogleMapsKey
  ? " https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com"
  : "";

// img-src 허용 출처 (한 목록): 지도 타일, 유튜브 썸네일, 서울관광재단·관광공사·서울 문화행사·공공서비스예약·서울 주차 사진
const imageSources = [
  "'self'",
  "data:",
  "blob:",
  "https://i.ytimg.com",
  "https://tile.openstreetmap.org",
  "https://*.tile.openstreetmap.org",
  "https://api.visitseoul.net",
  "https://tong.visitkorea.or.kr",
  "https://culture.seoul.go.kr",
  "https://yeyak.seoul.go.kr",
  "https://umppa.seoul.go.kr",
];

// 콘텐츠 보안 정책: 같은 출처만 기본 허용, 바깥은 쓰는 것만 (YouTube 썸네일, 지도, 서울관광재단 사진, 주변 장소 사진: 관광공사·서울 문화행사·공공서비스예약)
// 'unsafe-inline': Next 가 넣는 인라인 스크립트·스타일과 첫 그리기 전 화면 모드 스크립트 (정적 생성이라 nonce 를 못 씀)
// 개발 서버만: 'unsafe-eval'(React 개발 도구), ws:(화면 자동 갱신)
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}${googleMapsSources}`,
  `style-src 'self' 'unsafe-inline'${hasGoogleMapsKey ? " https://fonts.googleapis.com" : ""}`,
  `img-src ${imageSources.join(" ")}${googleMapsSources}`,
  `font-src 'self' data:${hasGoogleMapsKey ? " https://fonts.gstatic.com" : ""}`,
  `connect-src 'self'${isDevelopment ? " ws: wss:" : ""}${hasGoogleMapsKey ? `${googleMapsSources} data: blob:` : ""}`,
  ...(hasGoogleMapsKey ? ["worker-src 'self' blob:"] : []),
  // 타임라인 화면의 YouTube 플레이어 (iframe 만 허용, 스크립트는 불러오지 않음)
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

// 모든 응답에 붙이는 보안 헤더
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  // 서버 종류를 알리는 x-powered-by 헤더 끔
  poweredByHeader: false,
  // 화면에 보이는 앱 버전: package.json 이 원본 (배포 때 자동 갱신)
  env: { NEXT_PUBLIC_APP_VERSION: packageManifest.version },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
      // 비짓서울 새 소식 웹훅: 본문과 헤더를 그대로 데이터 서버에 전달 (일반 API 규칙보다 먼저 와야 함)
      ...(dataServerOrigin
        ? [
            {
              source: "/api/webhooks/visitseoul",
              destination: `${dataServerOrigin}/webhooks/visitseoul`,
            },
          ]
        : []),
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
