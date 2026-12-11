import { CountUpNumber } from "@/design/components/CountUpNumber";
import { Reveal } from "@/design/components/Reveal";
import { formatCount } from "@/core/seoulitFormatters";
import type { TodoSummaryCard } from "./todoMetrics";

interface TodoSummaryProps {
  cards: readonly TodoSummaryCard[];
}

// 카운트업 중간값은 소수라 반올림해서 표시
const formatWholeCount = (count: number) => formatCount(Math.round(count));

/** 요약 숫자 카드 (카운트업, 차례로 떠오름) */
export function TodoSummary({ cards }: TodoSummaryProps) {
  return (
    <ul
      aria-label="할 일 요약"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {cards.map((card, cardIndex) => (
        <li key={card.summaryKey} className="flex">
          <Reveal order={cardIndex} className="flex-1">
            <div className="flex h-full flex-col gap-1.5 rounded-input border border-border bg-surface px-5 py-4">
              <p className="text-[0.8125rem] font-semibold text-text-muted">
                {card.label}
              </p>
              <p className="text-[2.25rem] leading-tight font-black tracking-tight text-text">
                <CountUpNumber value={card.count} formatValue={formatWholeCount} />
              </p>
              <p className="text-xs text-text-muted">{card.description}</p>
            </div>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
