import type { ReactNode } from "react";
import { ExampleTag } from "@/design/components/ExampleTag";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { ExampleCard } from "./resultExamples";
import { toResultAnchorId, type ResultSectionId } from "./resultSectionIds";
import { toPlaceDotClassName } from "./toPlaceSource";

interface ResultCardSectionProps {
  sectionId: ResultSectionId;
  title: string;
  // 제목 옆 분홍 개수 (없으면 생략)
  count?: number;
  // 예시 값 구역이면 표시 문구, 실제 값이면 null
  exampleLabel: string | null;
  children: ReactNode;
}

/** 결과 구역 틀: 큰 제목(개수, 예시 표시) > 내용 */
export function ResultCardSection({ sectionId, title, count, exampleLabel, children }: ResultCardSectionProps) {
  return (
    <section id={toResultAnchorId(sectionId)} className="flex scroll-mt-32 animate-rise flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-feature font-bold tracking-tight break-keep text-text">{title}</h2>
        {count !== undefined && <span className="font-display text-feature font-bold text-brand">{count}</span>}
        {exampleLabel !== null && <ExampleTag label={exampleLabel} />}
      </div>
      {children}
    </section>
  );
}

/** 카드 격자: 아이콘 알약 > 이름 > 한 줄 설명. visual 은 위쪽 색 판 (가볼 만한 곳, 쇼츠) */
export function InfoCardGrid({ cards, visual }: { cards: ExampleCard[]; visual?: "wide" | "tall" }) {
  return (
    <ul className={joinClassNames("grid gap-3 lg:grid-cols-4", visual ? "grid-cols-2" : "sm:grid-cols-2")}>
      {cards.map((card, cardIndex) => (
        <li key={`${card.title}-${cardIndex}`} className="flex flex-col overflow-hidden rounded-field bg-surface-muted">
          {visual && (
            <div
              aria-hidden
              className={joinClassNames(
                "flex items-center justify-center text-on-photo",
                visual === "tall" ? "aspect-[3/4]" : "aspect-video",
                toPlaceDotClassName(cardIndex),
              )}
            >
              <Icon name={card.iconName} className="size-10" />
            </div>
          )}
          <div className="flex flex-1 flex-col items-start gap-2 p-4 sm:p-5">
            <p className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-text">
              <Icon name={card.iconName} className="size-4 text-tag-teal" />
              {card.label}
            </p>
            <p className="mt-1 font-display text-lead font-semibold break-words text-text">{card.title}</p>
            <p className="text-sm break-words text-text-muted">{card.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
