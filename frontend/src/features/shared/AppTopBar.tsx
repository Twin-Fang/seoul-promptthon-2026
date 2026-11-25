import Link from "next/link";
import type { ReactNode } from "react";
import { isMockApiEnabled } from "@/api/seoulitApiClient";
import { Badge } from "@/design/components/Badge";
import { BrandMark } from "@/design/components/BrandMark";
import { toButtonClassName } from "@/design/components/Button";
import { LinkButton } from "@/design/components/LinkButton";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { joinClassNames } from "@/design/joinClassNames";
import { TravelerHomeLink } from "./TravelerHomeLink";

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
  // 여행자 화면에서 로고·"장소 찾기"를 눌렀을 때 (첫 화면으로 되돌리기)
  onTravelerHomeRequested?: () => void;
}

/** 상단 바: 72 높이 종이 면 + 아래 가는 선, 도장 표식과 서비스 이름, 두 화면 이동(넓은 화면: 글자 링크, 좁은 화면: 버튼 1개) */
export function AppTopBar({
  currentScreen,
  themeToggleLabel,
  travelerScreenLinkLabel,
  dashboardScreenLinkLabel,
  dashboardScreenShortLabel,
  trailingContent,
  onTravelerHomeRequested,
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
  // 좁은 화면의 잉크 버튼: 지금 화면이 아닌 쪽으로 이동
  const otherScreenLink =
    screenLinks.find((screenLink) => screenLink.screen !== currentScreen) ??
    screenLinks[0];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas">
      <div className="mx-auto flex h-18 w-full max-w-dashboard items-center justify-between gap-3 px-4 sm:px-6">
        <TravelerHomeLink
          className="flex items-center gap-2.5"
          onTravelerHomeRequested={onTravelerHomeRequested}
        >
          <BrandMark />
          <span className="font-display text-lead font-bold tracking-tight text-text">
            SEOULIT
          </span>
          <span className="hidden font-display text-sm text-text-muted sm:inline">
            서울릿
          </span>
        </TravelerHomeLink>
        <nav className="hidden items-center gap-8 md:flex">
          {screenLinks.map((screenLink) => {
            const isCurrentScreen = screenLink.screen === currentScreen;
            const linkClassName = joinClassNames(
              "text-sm font-semibold whitespace-nowrap underline-offset-8 transition-colors duration-(--seoulit-duration-fast) hover:underline",
              isCurrentScreen
                ? "text-text underline decoration-accent decoration-2"
                : "text-text-muted hover:text-text",
            );
            return screenLink.screen === "traveler" ? (
              <TravelerHomeLink
                key={screenLink.screen}
                className={linkClassName}
                isCurrentPage={isCurrentScreen}
                onTravelerHomeRequested={onTravelerHomeRequested}
              >
                {screenLink.label}
              </TravelerHomeLink>
            ) : (
              <Link
                key={screenLink.screen}
                href={screenLink.href}
                aria-current={isCurrentScreen ? "page" : undefined}
                className={linkClassName}
              >
                {screenLink.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          {isMockApiEnabled && (
            <span className="hidden sm:inline-flex">
              <Badge tone="outline">MOCK DATA</Badge>
            </span>
          )}
          <ThemeToggle label={themeToggleLabel} />
          {trailingContent}
          {/* 글자 링크가 숨는 좁은 화면에서만: 다른 화면으로 가는 버튼 1개 (넓은 화면에서는 글자 링크와 겹침) */}
          <span className="md:hidden">
            {otherScreenLink.screen === "traveler" ? (
              <TravelerHomeLink
                className={toButtonClassName("dark", "small", "sm:h-10 sm:px-5")}
                onTravelerHomeRequested={onTravelerHomeRequested}
              >
                {otherScreenLink.label}
              </TravelerHomeLink>
            ) : (
              <LinkButton
                href={otherScreenLink.href}
                variant="dark"
                size="small"
                className="sm:h-10 sm:px-5"
              >
                <span className="sm:hidden">{otherScreenLink.shortLabel}</span>
                <span className="hidden sm:inline">{otherScreenLink.label}</span>
              </LinkButton>
            )}
          </span>
        </div>
      </div>
    </header>
  );
}
