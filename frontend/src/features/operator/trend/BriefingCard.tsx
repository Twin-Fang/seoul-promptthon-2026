import type { CSSProperties } from "react";
import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";

interface BriefingCardProps {
  briefing: OperatorBriefing;
  onViewSelected: (view: OperatorView) => void;
}

// 항목이 차례로 떠오르는 순서 계산용: 동향 3개 뒤에 먼저 할 일이 이어짐
function toStaggerStyle(order: number): CSSProperties {
  return { "--seoulit-stagger-order": order } as CSSProperties;
}

/** AI 브리핑: 요약 한 줄 + 눈에 띄는 동향 + 먼저 하면 좋은 일 (서버가 보관한 글, 만들지 못했으면 그리지 않음) */
export function BriefingCard({ briefing, onViewSelected }: BriefingCardProps) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") {
    return null;
  }
  return (
    <section
      aria-labelledby="briefing-title"
      className="flex flex-col gap-5 rounded-notice border border-border bg-surface-muted px-6 py-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="briefing-title"
          className="inline-flex items-center gap-1.5 rounded-full bg-inverse px-3 py-1 text-xs font-extrabold text-on-inverse"
        >
          <Icon name="sparkles" className="size-3.5" />
          AI 브리핑
        </h2>
        <span className="text-xs text-text-muted">
          {formatSeoulDateTime(briefing.generatedAt)} 기준
        </span>
      </div>
      <p className="seoulit-stagger animate-rise text-lead font-extrabold text-text">
        {briefing.summary}
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          <h3 className="text-xs font-bold text-text-muted">눈에 띄는 동향</h3>
          <ul className="flex flex-col gap-2.5">
            {briefing.highlights.slice(0, 3).map((text, index) => (
              <li
                key={text}
                style={toStaggerStyle(index + 1)}
                className="seoulit-stagger animate-rise rounded-notice border border-border bg-surface px-4 py-3 text-sm font-semibold text-text"
              >
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2.5">
          <h3 className="text-xs font-bold text-text-muted">먼저 하면 좋은 일</h3>
          <ul className="flex flex-col gap-2.5">
            {briefing.priorities.slice(0, 3).map((text, index) => (
              <li
                key={text}
                style={toStaggerStyle(index + 2)}
                className="seoulit-stagger animate-rise"
              >
                <button
                  type="button"
                  onClick={() => onViewSelected("todo")}
                  className="flex w-full items-center justify-between gap-3 rounded-notice border border-border bg-surface px-4 py-3 text-left text-sm font-semibold text-text transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px"
                >
                  {text}
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-accent-text">
                    할 일
                    <Icon name="chevronRight" className="size-3.5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
