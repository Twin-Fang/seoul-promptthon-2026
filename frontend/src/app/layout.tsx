import type { Metadata, Viewport } from "next";
// 글꼴: npm 자체 호스팅 (빌드 시 외부 내려받기 없음), 본문·제목 Pretendard, 숫자 JetBrains Mono
import "@fontsource-variable/inter/index.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import { prepaintScript } from "@/core/prepaintScript";
import { readTokenColor } from "@/design/readTokenColor";
import { RewrittenHistoryReloader } from "@/features/shared/RewrittenHistoryReloader";
import "./globals.css";

const SHARE_DESCRIPTION = "쇼츠에서 본 서울, 어디인지 찾아드려요";

export const metadata: Metadata = {
  // 공유 미리보기 이미지(opengraph-image.png)의 절대 주소 기준
  metadataBase: new URL("https://seoulit.suhsaechan.kr"),
  title: "SEOULIT 서울릿",
  description: SHARE_DESCRIPTION,
  applicationName: "SEOULIT",
  openGraph: {
    title: "SEOULIT 서울릿",
    description: SHARE_DESCRIPTION,
    siteName: "SEOULIT",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

const canvasColor = readTokenColor("canvas");

// 브라우저 테마색: 바탕 토큰 (라이트·다크)
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: canvasColor.light },
    { media: "(prefers-color-scheme: dark)", color: canvasColor.dark },
  ],
};

/** 공통 틀: 글꼴·바탕 토큰 적용 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme·data-prepaint 은 head 의 스크립트가 브라우저에서 붙임 > 속성 불일치 경고 끔
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* 첫 그리기 전: 저장된 화면 모드 적용, 여행자 화면 보류 표시 (고정 원문, 외부 값 없음) */}
        <script>{prepaintScript}</script>
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <RewrittenHistoryReloader />
      </body>
    </html>
  );
}
