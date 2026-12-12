import type { ReactNode } from "react";
import { isMockApiEnabled } from "@/api/seoulitApiClient";
import { Badge } from "@/design/components/Badge";
import { toButtonClassName } from "@/design/components/Button";
import { SeoulitFlowerMark } from "@/design/components/SeoulitFlowerMark";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { toFloatingBarSurfaceClassName } from "@/design/floatingBarSurface";
import { joinClassNames } from "@/design/joinClassNames";
import { useHasScrolledPastTop } from "@/core/useHasScrolledPastTop";
import { HeaderActions } from "./HeaderActions";
import { TravelerHomeLink } from "./TravelerHomeLink";

type ScreenName = "traveler" | "admin";

interface AppTopBarProps {
  currentScreen: ScreenName;
  themeToggleLabel: string;
  // 여행자 화면 링크 이름 (현재 화면 언어로)
  travelerScreenLinkLabel: string;
  // 화면별 추가 조작 (관리자 로그아웃 등)
  trailingContent?: ReactNode;
  // 여행자 화면 링크 숨김 (관리자 로그인 화면)
  isTravelerLinkHidden?: boolean;
  // 여행자 화면에서 로고·"장소 찾기"를 눌렀을 때 (첫 화면으로 되돌리기)
  onTravelerHomeRequested?: () => void;
}

/** 상단 바: 맨 위는 투명, 스크롤하면 반투명 블러 알약(32 아래, 72 높이)으로 전환, SEOULIT 로고, 여행자 화면 이동(넓은 화면: 글자 링크, 좁은 관리자 화면: 버튼 1개) */
export function AppTopBar({
  currentScreen,
  themeToggleLabel,
  travelerScreenLinkLabel,
  trailingContent,
  isTravelerLinkHidden = false,
  onTravelerHomeRequested,
}: AppTopBarProps) {
  const isTravelerScreen = currentScreen === "traveler";
  const isScrolled = useHasScrolledPastTop();

  return (
    // 바깥은 72 고정 높이: 알약이 줄어도 아래 본문이 밀리지 않게
    <header className="sticky top-0 z-40 h-18 px-2 sm:px-4">
      <div
        className={joinClassNames(
          "mx-auto flex w-full max-w-dashboard items-center justify-between gap-3 px-4 sm:px-6",
          toFloatingBarSurfaceClassName(isScrolled),
          isScrolled ? "mt-8 h-18" : "mt-0 h-18",
        )}
      >
        <TravelerHomeLink
          className="flex items-center gap-2.5"
          onTravelerHomeRequested={onTravelerHomeRequested}
        >
          <SeoulitFlowerMark className="size-7" />
          <SeoulitLogo className="h-5 text-text" />
        </TravelerHomeLink>
        {/* 링크 숨김 시에도 로고가 가운데로 쏠리지 않게 빈 칸 유지 */}
        <nav className="hidden items-center gap-8 md:flex">
          {!isTravelerLinkHidden && (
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
          )}
        </nav>
        <div className="flex items-center gap-2">
          {isMockApiEnabled && (
            <span className="hidden sm:inline-flex">
              <Badge tone="outline">MOCK DATA</Badge>
            </span>
          )}
          <ThemeToggle label={themeToggleLabel} />
          {trailingContent}
          {isTravelerScreen && <HeaderActions />}
          {/* 글자 링크가 숨는 좁은 관리자 화면에서만: 여행자 화면으로 가는 버튼 */}
          {!isTravelerScreen && !isTravelerLinkHidden && (
            <span className="md:hidden">
              <TravelerHomeLink
                className={toButtonClassName(
                  "dark",
                  "small",
                  "sm:h-10 sm:px-5",
                )}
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
