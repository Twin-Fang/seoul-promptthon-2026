import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SEOULIT 서울릿",
  description:
    "Find the Seoul places in a short video and connect them to the Seoul Tourism Organization's official data.",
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
