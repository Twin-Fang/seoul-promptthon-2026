"use client";

import { useHasScrolledPastTop } from "@/core/useHasScrolledPastTop";
import { floatingPillSurfaceClassName } from "@/design/floatingBarSurface";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { joinClassNames } from "@/design/joinClassNames";
import { HeaderActions } from "@/features/shared/HeaderActions";

// 히어로를 이만큼 지나면 머리줄 표시 (화면 높이 비율)
const SHOW_AFTER_SCREEN_RATIO = 0.7;

// 호출 시점의 화면 높이로 계산 (모듈 상수라 구독이 다시 걸리지 않음)
const readShowAfterScrollPixels = () => window.innerHeight * SHOW_AFTER_SCREEN_RATIO;

/** 홈을 내리면 나타나는 떠 있는 반투명 블러 알약 머리줄: 로고(맨 위로) + 언어·좋아요 (시안 Group 17, 위 32·높이 72) */
export function HomeScrollHeader() {
  const isShown = useHasScrolledPastTop(readShowAfterScrollPixels);

  return (
    <header
      inert={!isShown}
      className={joinClassNames(
        "fixed inset-x-2 top-8 z-40 flex h-18 items-center justify-between gap-4 px-4 transition-transform duration-(--seoulit-duration-base) ease-spring sm:px-8",
        floatingPillSurfaceClassName,
        isShown ? "translate-y-0" : "-translate-y-[calc(100%+3.75rem)]",
      )}
    >
      <button type="button" aria-label="SEOULIT" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="cursor-pointer">
        <SeoulitLogo className="h-5 text-text sm:h-6" />
      </button>
      <HeaderActions />
    </header>
  );
}
