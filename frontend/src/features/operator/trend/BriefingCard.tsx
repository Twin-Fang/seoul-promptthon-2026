import type { OperatorBriefing } from "@/api/seoulitOperatorApiTypes";
import { addThousandsSeparatorsToText, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { AiBadge } from "@/design/components/AiBadge";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";
import { toDottedDate } from "../todo/todoFormatters";

interface BriefingCardProps {
  briefing: OperatorBriefing;
  onViewSelected: (view: OperatorView) => void;
}

/** AI 브리핑: 한 줄 결론 + 먼저 하면 좋은 일 (누르면 할 일 화면, 글 속 큰 숫자는 쉼표를 넣어 보임) */
export function BriefingCard({ briefing, onViewSelected }: BriefingCardProps) {
  if (!briefing.isAvailable || briefing.summary.trim() === "") return null;
  const generatedAt = formatSeoulDateTime(briefing.generatedAt);

  return (
    <section aria-labelledby="briefing-title" className="overflow-hidden rounded-notice border border-border bg-surface">
      <header className="flex flex-col gap-3 bg-accent-soft/20 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="briefing-title"><AiBadge label="AI 브리핑" /></h2>
          {generatedAt && <time dateTime={briefing.generatedAt} className="text-xs text-text-muted tabular-nums">{toDottedDate(generatedAt)} 기준</time>}
        </div>
        <p className="max-w-5xl text-lead font-extrabold break-words text-text">{addThousandsSeparatorsToText(briefing.summary)}</p>
      </header>
      {briefing.priorities.length > 0 && (
        <section className="min-w-0 border-t border-border px-5 py-4 sm:px-6">
          <h3 className="inline-flex items-center gap-2 font-bold text-text">
            <Icon name="checkSquare" className="size-4 text-accent-text" />먼저 하면 좋은 일
          </h3>
          <ol className="mt-2 divide-y divide-border">
            {briefing.priorities.map((priority, order) => (
              <li key={`${order}:${priority}`}>
                <button type="button" onClick={() => onViewSelected("todo")}
                  className="grid min-h-11 w-full grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-control px-1 py-2 text-left text-sm text-text hover:bg-surface-muted">
                  <span className="text-right text-xs font-bold text-accent-text tabular-nums">{order + 1}</span>
                  <span className="break-words">{addThousandsSeparatorsToText(priority)}</span>
                  <Icon name="arrowRight" className="size-4 shrink-0 text-accent-text" />
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
