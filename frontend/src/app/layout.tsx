import type { Metadata, Viewport } from "next";
// 글꼴 2개: npm 자체 호스팅 (빌드 시 외부 내려받기 없음)
import "@fontsource-variable/inter/index.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { readTokenColor } from "@/design/readTokenColor";
import "./globals.css";

export const metadata: Metadata = {
  title: "SEOULIT 서울릿",
  description:
    "Find the Seoul places in a short video and connect them to the Seoul Tourism Organization's official data.",
  applicationName: "SEOULIT",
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
    // data-theme 은 ThemeToggle 이 브라우저에서 붙임 > 속성 불일치 경고 끔
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
