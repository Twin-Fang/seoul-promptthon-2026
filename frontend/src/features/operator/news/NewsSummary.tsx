import type { OperatorUpdates } from "@/api/seoulitOperatorApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { ExternalLink } from "@/design/components/ExternalLink";
import { toUpdateTitle, toUpdateTypeLabel } from "./newsLabels";

// 첫 화면에 보여 줄 새 소식 줄 수
const SUMMARY_UPDATE_COUNT = 4;

interface NewsSummaryProps {
  updates: OperatorUpdates;
  onOpenNewsRequested: () => void;
}

/** 첫 화면의 "비짓서울 새 소식": 최신 4줄 + 전체 소식 보기 */
export function NewsSummary({ updates, onOpenNewsRequested }: NewsSummaryProps) {
  return (
    <section aria-labelledby="news-summary-title" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="news-summary-title" className="text-lg font-extrabold text-text">비짓서울 새 소식</h2>
        <button type="button" onClick={onOpenNewsRequested} className="text-sm font-bold text-accent-text hover:underline">
          전체 소식 보기
        </button>
      </div>
      {updates.updates.length === 0 ? (
        <p className="text-sm text-text-muted">아직 새 소식이 없습니다.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {updates.updates.slice(0, SUMMARY_UPDATE_COUNT).map((update, rowIndex) => (
            <li key={`${update.cid}-${update.occurredAt}-${rowIndex}`} className="flex items-center gap-3 py-2.5">
              <Badge tone="neutral">{toUpdateTypeLabel(update.type)}</Badge>
              <span className="min-w-0 flex-1 truncate text-base font-bold text-text">
                <ExternalLink externalUrl={update.url}>{toUpdateTitle(update)}</ExternalLink>
              </span>
              <span className="shrink-0 text-xs text-text-muted tabular-nums">{formatSeoulDateTime(update.occurredAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
