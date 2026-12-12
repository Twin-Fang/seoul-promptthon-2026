import { toKoreanLanguageName } from "@/core/languageLabels";
import type { IconName } from "@/design/components/Icon";
import { KeyNumberCard, type KeyNumberTone } from "@/design/components/KeyNumberCard";
import type { TodoSummaryCard } from "./todoMetrics";

interface TodoSummaryProps {
  cards: readonly TodoSummaryCard[];
}

// 요약 카드 종류(summaryKey) > 아이콘·색
const appearanceBySummaryKey: Record<string, { iconName: IconName; tone: KeyNumberTone }> = {
  newThisWeek: { iconName: "play", tone: "teal" },
  manyVideosNotRegistered: { iconName: "landmark", tone: "orange" },
  translationMissing: { iconName: "globe", tone: "purple" },
  outdatedOverYear: { iconName: "calendar", tone: "neutral" },
};
const FALLBACK_APPEARANCE = { iconName: "checkSquare", tone: "accent" } as const;

/** 요약 숫자 카드 (카운트업, 차례로 떠오름) */
export function TodoSummary({ cards }: TodoSummaryProps) {
  return (
    <ul aria-label="할 일 요약" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card, cardIndex) => {
        const { iconName, tone } = appearanceBySummaryKey[card.summaryKey] ?? FALLBACK_APPEARANCE;
        // 번역 빠진 장소: 설명 줄에 빠진 언어 상위 (예: 일본어 3 · 중국어(간체) 2)
        const languageBreakdownText = card.missingLanguageCounts
          ?.map(({ languageCode, placeCount }) => `${toKoreanLanguageName(languageCode)} ${placeCount}`)
          .join(" · ");
        const hint = card.count > 0 && languageBreakdownText ? languageBreakdownText : card.description;
        return (
          <li key={card.summaryKey}>
            <KeyNumberCard
              label={card.label}
              iconName={iconName}
              tone={tone}
              value={card.count}
              hint={hint}
              isMuted={card.count === 0}
              revealOrder={cardIndex}
            />
          </li>
        );
      })}
    </ul>
  );
}
