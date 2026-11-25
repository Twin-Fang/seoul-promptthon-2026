import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// title 28 (카드 안), heading 40 (왼쪽 정렬 구역), display 46 (가운데)
type SectionHeadingSize = "title" | "heading" | "display";

interface SectionHeadingProps {
  // 제목 위 작은 대문자 줄 (주간·구역 분류 등)
  eyebrow?: string;
  // 주홍으로 강조할 이름 (장소·영상 등), 없으면 전체 잉크
  subject?: string;
  title: string;
  description?: ReactNode;
  size?: SectionHeadingSize;
  // 오른쪽 행동 자리
  action?: ReactNode;
}

const classNameBySize: Record<SectionHeadingSize, string> = {
  title: "text-title",
  heading: "text-title sm:text-heading tracking-tight",
  display: "text-title sm:text-display tracking-tight text-center text-balance",
};

/** 구역 제목(명조): 작은 대문자 줄, 이름만 주홍 + 나머지 잉크, 설명, 오른쪽 행동 */
export function SectionHeading({
  eyebrow,
  subject,
  title,
  description,
  size = "title",
  action,
}: SectionHeadingProps) {
  return (
    <div
      className={joinClassNames(
        "flex flex-wrap items-start justify-between gap-x-6 gap-y-3",
        size === "display" && "justify-center",
      )}
    >
      <div className="min-w-0">
        {eyebrow && <p className="label-caps mb-1.5 font-mono">{eyebrow}</p>}
        <h2
          className={joinClassNames(
            "font-display break-words text-text",
            classNameBySize[size],
          )}
        >
          {subject && <span className="text-accent-text">{subject} </span>}
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-prose text-base text-text-muted">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
