import Link from "next/link";
import type { ReactNode } from "react";
import { isMockApiEnabled } from "@/api/seoulitApiClient";
import { Badge } from "@/design/components/Badge";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { joinClassNames } from "@/design/joinClassNames";

type ScreenName = "traveler" | "dashboard";

interface AppTopBarProps {
  currentScreen: ScreenName;
  themeToggleLabel: string;
  // 여행자 화면 링크 이름 (현재 화면 언어로)
  travelerScreenLinkLabel: string;
  // 화면별 추가 조작 (언어 전환 등)
  trailingContent?: ReactNode;
}

const DASHBOARD_SCREEN_LINK_LABEL = "재단 대시보드";

/** 상단 바: 서비스 이름, 두 화면 이동, 화면 모드 전환 */
export function AppTopBar({
  currentScreen,
  themeToggleLabel,
  travelerScreenLinkLabel,
  trailingContent,
}: AppTopBarProps) {
  // 두 화면 이동 링크 (대시보드는 재단 실무자용이라 한국어 고정)
  const screenLinks: Array<{ screen: ScreenName; href: string; label: string }> =
    [
      { screen: "traveler", href: "/", label: travelerScreenLinkLabel },
      {
        screen: "dashboard",
        href: "/dashboard",
        label: DASHBOARD_SCREEN_LINK_LABEL,
      },
    ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-base font-bold tracking-widest text-text">
            SEOULIT
          </span>
          <span className="hidden text-sm text-text-muted sm:inline">
            서울릿
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {isMockApiEnabled && (
            <span className="hidden sm:inline-flex">
              <Badge tone="warning">MOCK DATA</Badge>
            </span>
          )}
          {screenLinks.map((screenLink) => (
            <Link
              key={screenLink.screen}
              href={screenLink.href}
              aria-current={
                screenLink.screen === currentScreen ? "page" : undefined
              }
              className={joinClassNames(
                "rounded-md px-2 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors sm:px-3",
                screenLink.screen === currentScreen
                  ? "bg-accent-soft text-accent"
                  : "text-text-muted hover:bg-surface-muted hover:text-text",
              )}
            >
              {screenLink.label}
            </Link>
          ))}
          {trailingContent}
          <ThemeToggle label={themeToggleLabel} />
        </nav>
      </div>
    </header>
  );
}
