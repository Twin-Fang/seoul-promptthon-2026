"use client";

import { useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { scrollToSectionWithoutHash } from "@/core/resultAddress";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import { RESULT_SECTION_IDS, toResultAnchorId, type ResultSectionId } from "./resultSectionIds";

// 구역 머리가 화면 위에서 이 비율 안에 들어오면 현재 구역
const ACTIVE_SECTION_LINE_RATIO = 0.4;

interface ResultMenuProps {
  // 화면에 그려진 구역 (그 순서대로 메뉴에 표시)
  availableIds: readonly ResultSectionId[];
  uiLanguage: UiLanguage;
}

/** 현재 구역: 기준선을 지난 구역 중 가장 아래 것 (아직 없으면 첫 구역) */
function findActiveSectionId(availableIds: readonly string[]) {
  const activeLine = window.innerHeight * ACTIVE_SECTION_LINE_RATIO;
  const positions = RESULT_SECTION_IDS.filter((sectionId) => availableIds.includes(sectionId))
    .map((sectionId) => ({
      sectionId,
      top: document.getElementById(toResultAnchorId(sectionId))?.getBoundingClientRect().top,
    }))
    .filter((position): position is { sectionId: ResultSectionId; top: number } => position.top !== undefined)
    .sort((first, second) => first.top - second.top);
  const passed = positions.filter((position) => position.top <= activeLine);
  return (passed.at(-1) ?? positions[0])?.sectionId ?? null;
}

/** 머리줄 가운데 메뉴: 구역 이동(주소에 해시 안 남김), 보고 있는 구역은 채운 알약 (숨은 구역은 항목도 숨김) */
export function ResultMenu({ availableIds, uiLanguage }: ResultMenuProps) {
  const { sectionNames, menuLabel } = getResultMessages(uiLanguage);
  const [activeId, setActiveId] = useState<ResultSectionId | null>(null);

  // 목록 내용이 바뀔 때만 스크롤 감시를 다시 걸기 위한 키
  const availableKey = availableIds.join(",");

  useEffect(() => {
    const updateActiveSection = () => setActiveId(findActiveSectionId(availableKey.split(",")));
    const frameId = window.requestAnimationFrame(updateActiveSection);
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", updateActiveSection);
    };
  }, [availableKey]);

  return (
    <nav aria-label={menuLabel} className="scrollbar-hidden flex overflow-x-auto py-1">
      {availableIds.map((sectionId) => {
        const isActive = sectionId === activeId;
        return (
          <a
            key={sectionId}
            href={`#${toResultAnchorId(sectionId)}`}
            onClick={(event) => scrollToSectionWithoutHash(event, toResultAnchorId(sectionId))}
            aria-current={isActive ? "location" : undefined}
            className={joinClassNames(
              // 선택은 분홍 알약(굵게), 나머지는 회색 중간 굵기
              "rounded-full px-4 py-3.5 text-base leading-none whitespace-nowrap transition-colors",
              isActive ? "bg-brand font-semibold text-on-photo" : "font-medium text-text-muted hover:bg-surface-muted",
            )}
          >
            {sectionNames[sectionId]}
          </a>
        );
      })}
    </nav>
  );
}
