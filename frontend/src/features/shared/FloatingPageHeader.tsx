import type { Ref } from "react";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { floatingPillSurfaceClassName } from "@/design/floatingBarSurface";
import { joinClassNames } from "@/design/joinClassNames";
import { HeaderActions } from "./HeaderActions";
import { TravelerHomeLink } from "./TravelerHomeLink";

interface FloatingPageHeaderProps {
  // 결과 구역 탭이 그려질 자리 (공유 결과 화면만)
  menuSlotRef?: Ref<HTMLDivElement>;
}

/** 여행자 하위 페이지 머리줄(좋아요, 장소, 공유 결과): 알약 한 줄, 왼쪽 로고, 가운데 구역 탭(있을 때), 오른쪽 언어·좋아요 */
export function FloatingPageHeader({ menuSlotRef }: FloatingPageHeaderProps) {
  const hasMenuSlot = menuSlotRef !== undefined;
  return (
    <div
      className={joinClassNames(
        "top-3 z-40 mx-auto mt-3 w-full max-w-result px-2 lg:sticky lg:top-8 lg:mt-8 lg:px-10",
        // 탭이 있으면 좁은 화면에서 두 줄이라 본문을 가리지 않게 고정하지 않음
        !hasMenuSlot && "sticky",
      )}
    >
      <header
        className={joinClassNames(
          "flex min-h-18 items-center justify-between gap-x-4 px-4 sm:px-8",
          hasMenuSlot && "flex-wrap py-3 lg:flex-nowrap lg:py-0",
          floatingPillSurfaceClassName,
        )}
      >
        <TravelerHomeLink>
          <SeoulitLogo className="h-5 text-text lg:h-6" />
        </TravelerHomeLink>
        {/* 좁은 화면: 로고 아래 줄, 넓은 화면: 가운데 */}
        {hasMenuSlot && (
          <div ref={menuSlotRef} className="order-last w-full min-w-0 lg:order-none lg:flex lg:w-auto lg:flex-1 lg:justify-center" />
        )}
        <HeaderActions />
      </header>
    </div>
  );
}
