"use client";

import { useState } from "react";
import type { OperatorAreas } from "@/api/seoulitOperatorApiTypes";
import { AreaBubbleMap } from "./AreaBubbleMap";
import { toMapAreas, toMultipleText, toPercentText, toSummaryAreas } from "./areaDisplay";

interface AreasSummaryProps {
  areas: OperatorAreas;
  onOpenAreasRequested: () => void;
}

/** 첫 화면의 "떠오르는 지역": 작은 지도 + 지역 4곳 + 지도 크게 보기 */
export function AreasSummary({ areas, onOpenAreasRequested }: AreasSummaryProps) {
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const mapAreas = toMapAreas(areas.areas);
  const summaryAreas = toSummaryAreas(mapAreas);

  return (
    <section aria-labelledby="areas-summary-title" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="areas-summary-title" className="text-lg font-extrabold text-text">떠오르는 지역</h2>
        <button type="button" onClick={onOpenAreasRequested} className="text-sm font-bold text-accent-text hover:underline">
          지도 크게 보기
        </button>
      </div>
      {mapAreas.length === 0 ? (
        <p className="text-sm text-text-muted">지도에 그릴 지역이 아직 없습니다.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <AreaBubbleMap areas={mapAreas} selectedName={selectedName} onAreaSelected={setSelectedName} size="compact" />
          <ul className="flex flex-col divide-y divide-border">
            {summaryAreas.map((area) => (
              <li key={area.name}>
                <button
                  type="button"
                  onClick={() => setSelectedName(area.name)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-base font-bold text-text">{area.name}</span>
                    <span className="text-xs text-text-muted tabular-nums">
                      쇼츠 {toPercentText(area.shortsRate)} · 방문 {toPercentText(area.visitRate)}
                    </span>
                  </span>
                  <span className={area.isRising ? "text-sm font-extrabold text-accent-text tabular-nums" : "text-sm font-bold text-text-muted tabular-nums"}>
                    {toMultipleText(area.multiple)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
