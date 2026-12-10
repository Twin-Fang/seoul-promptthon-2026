import { joinClassNames } from "@/design/joinClassNames";
import type { LandingMessages, TagTone } from "@/i18n/LandingMessages";

type Suggestion = LandingMessages["keywordMethod"]["suggestions"][number];

const backgroundClassNameByTone: Record<TagTone, string> = {
  teal: "bg-tag-teal",
  orange: "bg-tag-orange",
  purple: "bg-tag-purple",
  pink: "bg-tag-pink",
};

// 추천어를 나눠 담을 줄 수
const ROW_COUNT = 3;

interface KeywordMethodDemoProps {
  suggestions: Suggestion[];
  onSuggestionSelected: (query: string) => void;
}

/** 설명 방법 시연: 색 알약 3줄이 번갈아 흐름, 누르면 검색창에 채움 */
export function KeywordMethodDemo({
  suggestions,
  onSuggestionSelected,
}: KeywordMethodDemoProps) {
  const rows = Array.from({ length: ROW_COUNT }, (_, rowIndex) =>
    suggestions.filter((_, index) => index % ROW_COUNT === rowIndex),
  );

  return (
    <div className="seoulit-fade-bottom flex flex-col gap-4 pb-6">
      {rows.map((rowSuggestions, rowIndex) => (
        <div key={rowIndex} className="seoulit-drift-row overflow-hidden">
          <div
            className="flex w-max animate-drift"
            // 가운데 줄은 반대 방향
            style={{ animationDirection: rowIndex % 2 === 1 ? "reverse" : "normal" }}
          >
            {/* 끊김 없이 흐르도록 같은 목록 2번 (둘째는 보조 기술에서 숨김) */}
            {[false, true].map((isDuplicate) => (
              <ul key={String(isDuplicate)} aria-hidden={isDuplicate} className="flex">
                {[...rowSuggestions, ...rowSuggestions].map((suggestion, index) => (
                  <li key={`${suggestion.label}-${index}`} className="pr-4">
                    <button
                      type="button"
                      tabIndex={isDuplicate || index >= rowSuggestions.length ? -1 : 0}
                      onClick={() => onSuggestionSelected(suggestion.label)}
                      className={joinClassNames(
                        "h-15 cursor-pointer rounded-full px-6 text-lead font-semibold whitespace-nowrap text-on-photo transition-transform duration-(--seoulit-duration-fast) ease-spring hover:scale-105 active:scale-95",
                        backgroundClassNameByTone[suggestion.tone],
                      )}
                    >
                      {suggestion.label}
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
