import type { ReactNode } from "react";

interface DetailSectionProps {
  title: string;
  children: ReactNode;
}

/** 상세 패널의 구역 하나: 작은 보조색 제목 + 내용 */
export function DetailSection({ title, children }: DetailSectionProps) {
  return (
    <section className="pt-5">
      <h3 className="mb-2 text-xs font-bold! text-text-muted">{title}</h3>
      {children}
    </section>
  );
}
