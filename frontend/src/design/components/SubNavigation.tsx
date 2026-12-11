import type { ReactNode } from "react";
import { scrollToSectionWithoutHash } from "@/core/resultAddress";

export interface SubNavigationLink {
  // 이동할 구역 id
  sectionId: string;
  label: string;
}

interface SubNavigationProps {
  links: SubNavigationLink[];
  navigationLabel: string;
  // 오른쪽 행동 자리
  trailingContent?: ReactNode;
}

/** 보조 내비 줄(괘선 탭): 상단 바 아래에 붙는 구역 이동 링크, 위아래 잉크 선 + 탭 사이 절취선 */
export function SubNavigation({
  links,
  navigationLabel,
  trailingContent,
}: SubNavigationProps) {
  return (
    <div className="sticky top-18 z-30 border-y border-text bg-canvas">
      <div className="mx-auto flex h-12 w-full max-w-dashboard items-center justify-between gap-4 px-4 sm:px-6">
        <nav
          aria-label={navigationLabel}
          className="flex h-full min-w-0 items-stretch overflow-x-auto"
        >
          {links.map((link) => (
            <a
              key={link.sectionId}
              href={`#${link.sectionId}`}
              onClick={(event) => scrollToSectionWithoutHash(event, link.sectionId)}
              className="flex items-center border-dashed border-border-strong px-4 text-sm font-semibold whitespace-nowrap text-text transition-colors duration-(--seoulit-duration-fast) not-first:border-l first:pl-0 hover:text-accent-text"
            >
              {link.label}
            </a>
          ))}
        </nav>
        {trailingContent}
      </div>
    </div>
  );
}
