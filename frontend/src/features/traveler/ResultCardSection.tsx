import type { ReactNode } from "react";
import { toResultAnchorId, type ResultSectionId } from "./resultSectionIds";

interface ResultCardSectionProps {
  sectionId: ResultSectionId;
  title: string;
  // 제목 옆 분홍 개수 (없으면 생략)
  count?: number;
  // 제목 줄 오른쪽 기준 시각
  asideText?: string;
  children: ReactNode;
}

/** 결과 구역 틀: 큰 제목(개수) > 내용 */
export function ResultCardSection({ sectionId, title, count, asideText, children }: ResultCardSectionProps) {
  return (
    <section id={toResultAnchorId(sectionId)} className="flex scroll-mt-32 animate-rise flex-col gap-12">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-feature font-bold! tracking-heading break-keep text-text lg:text-section">{title}</h2>
        {count !== undefined && <span className="font-display text-feature font-bold! tracking-heading text-brand lg:text-section">{count}</span>}
        {/* 기준 시각은 시안대로 제목 아랫선보다 2.25단위 아래 */}
        {asideText && <p className="-mb-2.25 ml-auto self-end text-lg leading-none font-medium tracking-heading text-text-subtitle">{asideText}</p>}
      </div>
      {children}
    </section>
  );
}
