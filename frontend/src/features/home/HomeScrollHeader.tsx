"use client";

import { useEffect, useState } from "react";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { joinClassNames } from "@/design/joinClassNames";

// 히어로를 이만큼 지나면 머리줄 표시 (화면 높이 비율)
const SHOW_AFTER_SCREEN_RATIO = 0.7;

interface HomeScrollHeaderProps {
  languageButtonLabel: string;
  onLanguageToggleRequested: () => void;
}

/** 홈을 내리면 나타나는 떠 있는 머리줄: 로고(맨 위로) + 언어 전환 (시안 60:16) */
export function HomeScrollHeader({ languageButtonLabel, onLanguageToggleRequested }: HomeScrollHeaderProps) {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setIsShown(window.scrollY > window.innerHeight * SHOW_AFTER_SCREEN_RATIO);
    const frameId = window.requestAnimationFrame(updateVisibility);
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", updateVisibility);
    };
  }, []);

  return (
    <header
      inert={!isShown}
      className={joinClassNames(
        "fixed inset-x-2 top-0 z-40 flex items-center justify-between gap-4 rounded-b-card bg-canvas px-4 py-3 shadow-float transition-transform duration-(--seoulit-duration-base) sm:px-10",
        isShown ? "translate-y-0" : "-translate-y-[calc(100%+1rem)]",
      )}
    >
      <button type="button" aria-label="SEOULIT" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="cursor-pointer">
        <SeoulitLogo className="h-5 text-text sm:h-6" />
      </button>
      <button
        type="button"
        onClick={onLanguageToggleRequested}
        className="h-11 cursor-pointer rounded-field border border-text px-5 text-sm font-semibold text-text uppercase transition-colors hover:bg-surface-muted"
      >
        {languageButtonLabel}
      </button>
    </header>
  );
}
