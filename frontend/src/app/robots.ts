import type { MetadataRoute } from "next";

/** 검색 로봇 규칙: 대시보드, API, 개인 공유 결과는 수집 제외 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/api", "/r/", "/shared-result-missing"],
    },
  };
}
