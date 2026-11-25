import Link from "next/link";
import type { ReactNode } from "react";
import { isMockApiEnabled } from "@/api/seoulitApiClient";
import { Badge } from "@/design/components/Badge";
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

/** 상단 바: 84 높이 흰 면(테두리·그림자 없음), 서비스 이름, 두 화면 이동, 알약 버튼 */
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
  // 오른쪽 어두운 알약: 지금 화면이 아닌 쪽으로 이동
  const otherScreenLink =
    screenLinks.find((screenLink) => screenLink.screen !== currentScreen) ??
    screenLinks[0];

  return (
    <header className="sticky top-0 z-40 bg-canvas">
      <div className="mx-auto flex h-21 w-full max-w-dashboard items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-lead font-semibold tracking-tight text-text">
            SEOULIT
          </span>
          <span className="hidden text-sm text-text-muted sm:inline">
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
                "text-base font-semibold whitespace-nowrap underline-offset-8 transition-colors duration-(--seoulit-duration-fast) hover:underline",
                screenLink.screen === currentScreen
                  ? "text-text"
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
              <Badge tone="orange">MOCK DATA</Badge>
            </span>
          )}
          <ThemeToggle label={themeToggleLabel} />
          {trailingContent}
          {/* 좁은 화면: 작은 알약 + 짧은 이름 */}
          <LinkButton
            href={otherScreenLink.href}
            variant="dark"
            size="small"
            className="sm:h-11 sm:px-6 sm:text-base"
          >
            <span className="sm:hidden">{otherScreenLink.shortLabel}</span>
            <span className="hidden sm:inline">{otherScreenLink.label}</span>
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
