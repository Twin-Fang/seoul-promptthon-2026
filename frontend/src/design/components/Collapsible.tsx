"use client";

import { useId, useState, type ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";
import { Icon } from "./Icon";

interface CollapsibleProps {
  // 접힌 상태에서도 보이는 한 줄
  summary: ReactNode;
  // 펼쳤을 때 머리 줄 (없으면 summary 유지)
  openSummary?: ReactNode;
  isInitiallyOpen?: boolean;
  // 머리 줄 글자 크기·굵기 클래스
  summaryClassName?: string;
  children: ReactNode;
}

/** 접이식 패널: 머리 줄을 누르면 높이가 부드럽게 열림 (grid 0fr > 1fr) */
export function Collapsible({
  summary,
  openSummary,
  isInitiallyOpen = false,
  summaryClassName = "text-sm font-semibold",
  children,
}: CollapsibleProps) {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);
  const contentId = useId();

  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setIsOpen(!isOpen)}
        className={joinClassNames(
          "flex w-full items-center justify-between gap-4 text-left text-text",
          summaryClassName,
        )}
      >
        <span className="min-w-0 flex-1">{isOpen && openSummary !== undefined ? openSummary : summary}</span>
        <Icon
          name="chevronRight"
          className={joinClassNames(
            "size-5 transition-transform duration-(--seoulit-duration-base) ease-spring",
            isOpen && "rotate-90",
          )}
        />
      </button>
      <div
        id={contentId}
        // 접힌 내용은 초점·읽기 대상에서 제외
        inert={!isOpen}
        className={joinClassNames(
          "grid transition-[grid-template-rows,opacity] duration-(--seoulit-duration-slow) ease-spring",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        {/* relative: 접힌 내용 안의 absolute 요소(sr-only 등)도 여기서 잘려 문서 아래 빈 공간이 생기지 않음 */}
        <div className="relative min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
