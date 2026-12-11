"use client";

import { useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import { RESULT_SECTION_IDS, toResultAnchorId, type ResultSectionId } from "./resultSectionIds";

// 구역 머리가 화면 위에서 이 비율 안에 들어오면 현재 구역
const ACTIVE_SECTION_LINE_RATIO = 0.4;

interface ResultMenuProps {
  // 데이터가 있어 이동할 수 있는 구역
  availableIds: ReadonlySet<ResultSectionId>;
  uiLanguage: UiLanguage;
}

/** 현재 구역: 기준선을 지난 구역 중 가장 아래 것 (아직 없으면 첫 구역) */
function findActiveSectionId(availableIds: ReadonlySet<ResultSectionId>) {
  const activeLine = window.innerHeight * ACTIVE_SECTION_LINE_RATIO;
  const positions = RESULT_SECTION_IDS.filter((sectionId) => availableIds.has(sectionId))
    .map((sectionId) => ({
      sectionId,
      top: document.getElementById(toResultAnchorId(sectionId))?.getBoundingClientRect().top,
    }))
    .filter((position): position is { sectionId: ResultSectionId; top: number } => position.top !== undefined)
    .sort((first, second) => first.top - second.top);
  const passed = positions.filter((position) => position.top <= activeLine);
  return (passed.at(-1) ?? positions[0])?.sectionId ?? null;
}

/** 머리줄 가운데 메뉴: 구역 앵커, 보고 있는 구역은 채운 알약 (데이터 없는 구역은 흐리게, 이동 불가) */
export function ResultMenu({ availableIds, uiLanguage }: ResultMenuProps) {
  const { sectionNames, menuLabel } = getResultMessages(uiLanguage);
  const [activeId, setActiveId] = useState<ResultSectionId | null>(null);

  useEffect(() => {
    const updateActiveSection = () => setActiveId(findActiveSectionId(availableIds));
    const frameId = window.requestAnimationFrame(updateActiveSection);
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", updateActiveSection);
    };
  }, [availableIds]);

  return (
    <nav aria-label={menuLabel} className="flex gap-1 overflow-x-auto py-1">
      {RESULT_SECTION_IDS.map((sectionId) => {
        const isAvailable = availableIds.has(sectionId);
        const isActive = sectionId === activeId;
        return (
          <a
            key={sectionId}
            href={isAvailable ? `#${toResultAnchorId(sectionId)}` : undefined}
            aria-disabled={!isAvailable}
            aria-current={isActive ? "location" : undefined}
            className={joinClassNames(
              "rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
              isActive
                ? "bg-brand text-on-photo"
                : isAvailable
                  ? "text-text hover:bg-surface-muted"
                  : "text-text-muted opacity-50",
            )}
          >
            {sectionNames[sectionId]}
          </a>
        );
      })}
    </nav>
  );
}
