import type { ReactNode } from "react";
import { isMockApiEnabled } from "@/api/seoulitApiClient";
import { Badge } from "@/design/components/Badge";
import { toButtonClassName } from "@/design/components/Button";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { joinClassNames } from "@/design/joinClassNames";
import { TravelerHomeLink } from "./TravelerHomeLink";

type ScreenName = "traveler" | "admin";

interface AppTopBarProps {
  currentScreen: ScreenName;
  themeToggleLabel: string;
  // 여행자 화면 링크 이름 (현재 화면 언어로)
  travelerScreenLinkLabel: string;
  // 화면별 추가 조작 (언어 전환 등)
  trailingContent?: ReactNode;
  // 여행자 화면에서 로고·"장소 찾기"를 눌렀을 때 (첫 화면으로 되돌리기)
  onTravelerHomeRequested?: () => void;
}

/** 상단 바: 72 높이 면 + 아래 가는 선, SEOULIT 로고, 여행자 화면 이동(넓은 화면: 글자 링크, 좁은 관리자 화면: 버튼 1개) */
export function AppTopBar({
  currentScreen,
  themeToggleLabel,
  travelerScreenLinkLabel,
  trailingContent,
  onTravelerHomeRequested,
}: AppTopBarProps) {
  const isTravelerScreen = currentScreen === "traveler";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas">
      <div className="mx-auto flex h-18 w-full max-w-dashboard items-center justify-between gap-3 px-4 sm:px-6">
        <TravelerHomeLink
          className="flex items-center gap-2.5"
          onTravelerHomeRequested={onTravelerHomeRequested}
        >
          <SeoulitLogo className="h-5 text-text" />
        </TravelerHomeLink>
        <nav className="hidden items-center gap-8 md:flex">
          <TravelerHomeLink
            className={joinClassNames(
              "text-sm font-semibold whitespace-nowrap underline-offset-8 transition-colors duration-(--seoulit-duration-fast) hover:underline",
              isTravelerScreen
                ? "text-text underline decoration-accent decoration-2"
                : "text-text-muted hover:text-text",
            )}
            isCurrentPage={isTravelerScreen}
            onTravelerHomeRequested={onTravelerHomeRequested}
          >
            {travelerScreenLinkLabel}
          </TravelerHomeLink>
        </nav>
        <div className="flex items-center gap-2">
          {isMockApiEnabled && (
            <span className="hidden sm:inline-flex">
              <Badge tone="outline">MOCK DATA</Badge>
            </span>
          )}
          <ThemeToggle label={themeToggleLabel} />
          {trailingContent}
          {/* 글자 링크가 숨는 좁은 관리자 화면에서만: 여행자 화면으로 가는 버튼 */}
          {!isTravelerScreen && (
            <span className="md:hidden">
              <TravelerHomeLink
                className={toButtonClassName("dark", "small", "sm:h-10 sm:px-5")}
                onTravelerHomeRequested={onTravelerHomeRequested}
              >
                {travelerScreenLinkLabel}
              </TravelerHomeLink>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
