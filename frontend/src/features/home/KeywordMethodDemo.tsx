"use client";

import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { LandingMessages, TagTone } from "@/i18n/LandingMessages";
import { toTypingFrame } from "./toTypingFrame";
import { useTicker } from "./useTicker";

type Suggestion = LandingMessages["keywordMethod"]["suggestions"][number];

const backgroundClassNameByTone: Record<TagTone, string> = {
  teal: "bg-tag-teal",
  orange: "bg-tag-orange",
  purple: "bg-tag-purple",
  pink: "bg-tag-pink",
};

// 추천어를 나눠 담을 줄 수 (앞에서부터 줄마다 연속으로 담음: 시안 줄 구성)
const ROW_COUNT = 3;
// 한 글자 간격 (밀리초), 다 친 뒤 머무는 틱 수 (약 1.7초)
const TICK_MILLISECONDS = 110;
const HOLD_TICK_COUNT = 15;

interface KeywordMethodDemoProps {
  suggestions: Suggestion[];
  onSuggestionSelected: (query: string) => void;
}

/** 설명 방법 시연: 검색어가 타이핑되고 같은 알약이 커짐, 아래 색 알약 3줄은 번갈아 흐름 (누르면 검색창에 채움) */
export function KeywordMethodDemo({
  suggestions,
  onSuggestionSelected,
}: KeywordMethodDemoProps) {
  const { elementRef, tickIndex, isStill } = useTicker<HTMLDivElement>(TICK_MILLISECONDS);
  const frame = toTypingFrame(
    suggestions.map((suggestion) => suggestion.label),
    tickIndex,
    HOLD_TICK_COUNT,
  );
  const typedSuggestion = suggestions[frame.textIndex];
  const suggestionCountPerRow = Math.ceil(suggestions.length / ROW_COUNT);
  const rows = Array.from({ length: ROW_COUNT }, (_, rowIndex) =>
    suggestions.slice(
      rowIndex * suggestionCountPerRow,
      (rowIndex + 1) * suggestionCountPerRow,
    ),
  );

  return (
    <div ref={elementRef} className="flex flex-col gap-4 pb-6 2xl:gap-1.5 2xl:pb-0">
      <div
        aria-hidden
        className="mx-7 flex h-14 items-center gap-3 rounded-full bg-surface px-5 shadow-glow sm:mx-12 2xl:mx-15"
      >
        <Icon name="search" className="size-5 text-brand" />
        <span className="min-w-0 flex-1 truncate text-lg font-semibold">
          {isStill ? typedSuggestion.label : frame.visibleText}
          <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse-dot bg-brand align-middle" />
        </span>
        <span
          className={joinClassNames(
            "size-3 rounded-full transition-all duration-(--seoulit-duration-base) ease-spring",
            backgroundClassNameByTone[typedSuggestion.tone],
            frame.isComplete ? "scale-150" : "scale-75",
          )}
        />
      </div>

      <div className="relative flex flex-col gap-1 2xl:h-51 2xl:overflow-hidden">
        {rows.map((rowSuggestions, rowIndex) => (
          <div key={rowIndex} className="seoulit-drift-row shrink-0 overflow-hidden py-1.5">
            <div
              className="flex w-max animate-drift"
              // 가운데 줄은 반대 방향
              style={{ animationDirection: rowIndex % 2 === 1 ? "reverse" : "normal" }}
            >
              {/* 끊김 없이 흐르도록 같은 목록 2번 (둘째는 보조 기술에서 숨김) */}
              {[false, true].map((isDuplicate) => (
                <ul key={String(isDuplicate)} aria-hidden={isDuplicate} className="flex">
                  {[...rowSuggestions, ...rowSuggestions].map((suggestion, index) => {
                    const isTypedNow =
                      frame.isComplete && suggestion.label === typedSuggestion.label;
                    return (
                      <li key={`${suggestion.label}-${index}`} className="pr-4">
                        <button
                          type="button"
                          tabIndex={isDuplicate || index >= rowSuggestions.length ? -1 : 0}
                          onClick={() => onSuggestionSelected(suggestion.label)}
                          className={joinClassNames(
                            "h-14 cursor-pointer rounded-full px-6 text-lead font-semibold 2xl:h-15.5 2xl:px-5.75 2xl:text-pill whitespace-nowrap text-on-photo transition-all duration-(--seoulit-duration-slow) ease-spring hover:scale-110 hover:opacity-100 hover:shadow-float active:scale-95",
                            backgroundClassNameByTone[suggestion.tone],
                            isTypedNow ? "scale-110" : frame.isComplete && "opacity-55",
                          )}
                        >
                          {suggestion.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          </div>
        ))}
        {/* 위는 살짝, 아래는 카드 면으로 녹아듦 (Figma 231:443) */}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-surface-muted/65 from-0% via-transparent via-53% to-surface-muted to-100%" />
      </div>
    </div>
  );
}
