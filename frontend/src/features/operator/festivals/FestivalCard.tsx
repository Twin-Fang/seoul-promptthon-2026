import type { Festival } from "@/api/seoulitOperatorApiTypes";
import { Badge } from "@/design/components/Badge";
import { ExternalLink } from "@/design/components/ExternalLink";
import {
  toFestivalDistanceText,
  toFestivalPeriodText,
  toFestivalSourceLabel,
} from "./festivalLabels";

/** 축제·행사 1건: 제목(링크가 있으면 링크), 기간 · 거리, 출처 배지 */
export function FestivalCard({ festival }: { festival: Festival }) {
  const distanceText = toFestivalDistanceText(festival.distanceMeters);
  return (
    <li className="flex flex-col gap-1.5 rounded-notice border border-border bg-surface px-4 py-3">
      <span className="text-base font-bold break-words text-text">
        <ExternalLink externalUrl={festival.url}>{festival.title}</ExternalLink>
      </span>
      <span className="text-sm text-text-muted tabular-nums">
        {toFestivalPeriodText(festival)}
        {distanceText !== "" && ` · ${distanceText}`}
      </span>
      <span>
        <Badge tone="outline">{toFestivalSourceLabel(festival.source)}</Badge>
      </span>
    </li>
  );
}
