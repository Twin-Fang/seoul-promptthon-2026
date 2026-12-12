import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { formatCount, formatPercent } from "@/core/seoulitFormatters";
import { KeyNumberCard } from "@/design/components/KeyNumberCard";
import {
  countForeignLanguageVideos,
  formatViewCount,
  listDistinctEvidenceVideos,
  sumPlaceEngagement,
  sumTotalViewCount,
} from "./analysisData";

/** 주간 숫자 4개: 분석한 영상, 언급된 장소, 총 조회수, 외국어 영상 (리포트에서 계산되는 값만) */
export function AnalysisKeyNumbers({ report }: { report: WeeklyReport }) {
  const { total, byLanguage } = report.videoCounts;
  const foreignVideoCount = countForeignLanguageVideos(byLanguage);
  const totalViewCount = sumTotalViewCount(report.topPlaces);
  // 근거 영상 조회수를 하나도 못 받았으면 0 이 아니라 -
  const hasNoViewCountData = report.topPlaces.every(
    (place) => sumPlaceEngagement(place, "viewCount") === null,
  );
  // 같은 영상은 한 번만 센 근거 영상 수
  const evidenceVideoCount = listDistinctEvidenceVideos(report.topPlaces).length;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumberCard label="분석한 영상" iconName="video" tone="teal" value={total} hint="분석일 기준 · 이 주" revealOrder={0} />
      <KeyNumberCard
        label="언급된 장소"
        iconName="mapPin"
        tone="accent"
        value={report.topPlaces.length}
        hint="영상에서 찾은 서로 다른 장소"
        revealOrder={1}
      />
      <KeyNumberCard
        label="총 조회수"
        iconName="play"
        tone="orange"
        value={hasNoViewCountData ? null : totalViewCount}
        formatValue={(value) => formatViewCount(Math.round(value))}
        hint={evidenceVideoCount > 0 ? `근거 영상 ${formatCount(evidenceVideoCount)}건 합계` : "근거 영상 기준"}
        revealOrder={2}
      />
      <KeyNumberCard
        label="외국어 영상"
        iconName="globe"
        tone="purple"
        value={foreignVideoCount}
        hint={total > 0 ? `전체의 ${formatPercent(foreignVideoCount / total)}` : "전체 0건"}
        revealOrder={3}
      />
    </div>
  );
}
