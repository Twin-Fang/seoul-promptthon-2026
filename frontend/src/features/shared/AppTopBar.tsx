import Link from "next/link";
import type { ReactNode } from "react";
import { isMockApiEnabled } from "@/api/seoulitApiClient";
import { Badge } from "@/design/components/Badge";
import { BrandMark } from "@/design/components/BrandMark";
import { LinkButton } from "@/design/components/LinkButton";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { joinClassNames } from "@/design/joinClassNames";

type ScreenName = "traveler" | "dashboard";

interface AppTopBarProps {
  currentScreen: ScreenName;
  themeToggleLabel: string;
  // 두 화면 링크 이름 (현재 화면 언어로)
  travelerScreenLinkLabel: string;
  dashboardScreenLinkLabel: string;
  // 좁은 화면용 짧은 이름
  dashboardScreenShortLabel: string;
  // 화면별 추가 조작 (언어 전환 등)
  trailingContent?: ReactNode;
}

/** 상단 바: 72 높이 종이 면 + 아래 가는 선, 도장 표식과 서비스 이름, 두 화면 이동, 버튼 */
export function AppTopBar({
  currentScreen,
  themeToggleLabel,
  travelerScreenLinkLabel,
  dashboardScreenLinkLabel,
  dashboardScreenShortLabel,
  trailingContent,
}: AppTopBarProps) {
  const screenLinks: Array<{
    screen: ScreenName;
    href: string;
    label: string;
    // 좁은 화면용 짧은 이름
    shortLabel: string;
  }> = [
    {
      screen: "traveler",
      href: "/",
      label: travelerScreenLinkLabel,
      shortLabel: travelerScreenLinkLabel,
    },
    {
      screen: "dashboard",
      href: "/dashboard",
      label: dashboardScreenLinkLabel,
      shortLabel: dashboardScreenShortLabel,
    },
  ];
  // 오른쪽 잉크 버튼: 지금 화면이 아닌 쪽으로 이동
  const otherScreenLink =
    screenLinks.find((screenLink) => screenLink.screen !== currentScreen) ??
    screenLinks[0];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas">
      <div className="mx-auto flex h-18 w-full max-w-dashboard items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark />
          <span className="font-display text-lead font-bold tracking-tight text-text">
            SEOULIT
          </span>
          <span className="hidden font-display text-sm text-text-muted sm:inline">
            서울릿
          </span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {screenLinks.map((screenLink) => (
            <Link
              key={screenLink.screen}
              href={screenLink.href}
              aria-current={
                screenLink.screen === currentScreen ? "page" : undefined
              }
              className={joinClassNames(
                "text-sm font-semibold whitespace-nowrap underline-offset-8 transition-colors duration-(--seoulit-duration-fast) hover:underline",
                screenLink.screen === currentScreen
                  ? "text-text underline decoration-accent decoration-2"
                  : "text-text-muted hover:text-text",
              )}
            >
              {screenLink.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {isMockApiEnabled && (
            <span className="hidden sm:inline-flex">
              <Badge tone="outline">MOCK DATA</Badge>
            </span>
          )}
          <ThemeToggle label={themeToggleLabel} />
          {trailingContent}
          {/* 좁은 화면: 작은 버튼 + 짧은 이름 */}
          <LinkButton
            href={otherScreenLink.href}
            variant="dark"
            size="small"
            className="sm:h-10 sm:px-5"
          >
            <span className="sm:hidden">{otherScreenLink.shortLabel}</span>
            <span className="hidden sm:inline">{otherScreenLink.label}</span>
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
