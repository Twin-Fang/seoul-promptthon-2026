import type { ReactNode } from "react";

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

/** 보조 내비 줄: 상단 바 아래에 붙는 구역 이동 링크 (연회색 면) */
export function SubNavigation({
  links,
  navigationLabel,
  trailingContent,
}: SubNavigationProps) {
  return (
    <div className="sticky top-21 z-30 border-b border-border bg-canvas-muted">
      <div className="mx-auto flex h-14 w-full max-w-dashboard items-center justify-between gap-4 px-4 sm:px-6">
        <nav
          aria-label={navigationLabel}
          className="flex min-w-0 items-center gap-5 overflow-x-auto"
        >
          {links.map((link) => (
            <a
              key={link.sectionId}
              href={`#${link.sectionId}`}
              className="text-base font-semibold whitespace-nowrap text-text underline-offset-8 transition-colors duration-(--seoulit-duration-fast) hover:underline"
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
