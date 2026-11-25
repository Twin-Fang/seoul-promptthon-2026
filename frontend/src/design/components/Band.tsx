import type { ReactNode } from "react";

interface BandProps {
  title: string;
  description?: string;
  // 오른쪽 어두운 알약 자리
  action?: ReactNode;
}

/** 라벤더 띠: 화면 폭 전체 구역 구분 (왼쪽 대문자 제목, 오른쪽 행동) */
export function Band({ title, description, action }: BandProps) {
  return (
    <section className="bg-accent text-on-accent">
      <div className="mx-auto flex w-full max-w-landing flex-wrap items-start justify-between gap-6 px-4 py-16 sm:px-6 sm:py-20">
        <div className="min-w-0 max-w-prose">
          <h2 className="text-title tracking-tight text-balance uppercase sm:text-display">
            {title}
          </h2>
          {description && <p className="mt-5 text-lead">{description}</p>}
        </div>
        {action}
      </div>
    </section>
  );
}
