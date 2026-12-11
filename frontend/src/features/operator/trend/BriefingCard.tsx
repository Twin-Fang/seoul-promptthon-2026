import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";

interface BriefingCardProps {
  briefing: OperatorBriefing;
  onViewSelected: (view: OperatorView) => void;
}

/** 요약, 관찰, 실행을 다른 위계로 표시해 읽은 뒤 바로 할 일로 이동할 수 있게 한다. */
export function BriefingCard({ briefing, onViewSelected }: BriefingCardProps) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") return null;
  const generatedAt = formatSeoulDateTime(briefing.generatedAt);

  return (
    <section aria-labelledby="briefing-title" className="overflow-hidden rounded-notice border border-border bg-surface">
      <header className="flex flex-col gap-3 border-b border-border bg-accent-soft/20 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="briefing-title" className="inline-flex items-center gap-2 text-sm font-extrabold text-text">
            <span className="grid size-8 place-items-center rounded-control bg-accent-soft text-accent-text">
              <Icon name="sparkles" className="size-4.5" />
            </span>
            AI 브리핑
          </h2>
          {generatedAt && <time dateTime={briefing.generatedAt} className="text-xs text-text-muted tabular-nums">{generatedAt} 기준</time>}
        </div>
        <p className="max-w-5xl text-lead font-extrabold break-words text-text">{briefing.summary}</p>
      </header>
      {(briefing.highlights.length > 0 || briefing.priorities.length > 0) && (
        <div className={briefing.highlights.length && briefing.priorities.length ? "grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0" : "grid"}>
          {briefing.highlights.length > 0 && (
            <section className="min-w-0 px-5 py-4 sm:px-6">
              <h3 className="inline-flex items-center gap-2 font-bold text-text">
                <Icon name="trendingUp" className="size-4 text-accent-text" />눈에 띄는 동향
              </h3>
              <ul className="mt-2 divide-y divide-border">
                {briefing.highlights.map((highlight, order) => (
                  <li key={`${order}:${highlight}`} className="flex items-start gap-2 py-2.5 text-sm break-words text-text">
                    <Icon name="activity" className="mt-0.5 size-4 shrink-0 text-text-muted" />
                    <span className="min-w-0">{highlight}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {briefing.priorities.length > 0 && (
            <section className="min-w-0 px-5 py-4 sm:px-6">
              <h3 className="inline-flex items-center gap-2 font-bold text-text">
                <Icon name="checkSquare" className="size-4 text-accent-text" />먼저 할 일
              </h3>
              <ol className="mt-2 divide-y divide-border">
                {briefing.priorities.map((priority, order) => (
                  <li key={`${order}:${priority}`}>
                    <button type="button" onClick={() => onViewSelected("todo")}
                      className="grid min-h-11 w-full grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-control px-1 py-2 text-left text-sm text-text hover:bg-surface-muted">
                      <span className="text-right text-xs font-bold text-accent-text tabular-nums">{order + 1}</span>
                      <span className="break-words">{priority}</span>
                      <Icon name="arrowRight" className="size-4 shrink-0 text-accent-text" />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
