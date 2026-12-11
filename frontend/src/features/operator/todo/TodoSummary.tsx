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
  japaneseEditionMissing: { iconName: "globe", tone: "purple" },
  outdatedOverYear: { iconName: "calendar", tone: "neutral" },
};
const FALLBACK_APPEARANCE = { iconName: "checkSquare", tone: "accent" } as const;

/** 요약 숫자 카드 (카운트업, 차례로 떠오름) */
export function TodoSummary({ cards }: TodoSummaryProps) {
  return (
    <ul aria-label="할 일 요약" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card, cardIndex) => {
        const { iconName, tone } = appearanceBySummaryKey[card.summaryKey] ?? FALLBACK_APPEARANCE;
        return (
          <li key={card.summaryKey}>
            <KeyNumberCard
              label={card.label}
              iconName={iconName}
              tone={tone}
              value={card.count}
              hint={card.description}
              revealOrder={cardIndex}
            />
          </li>
        );
      })}
    </ul>
  );
}
