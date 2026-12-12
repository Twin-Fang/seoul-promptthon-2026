import type { WeeklyReport } from "@/api/seoulitApiTypes";
import type { ContentInsights } from "@/api/seoulitOperatorApiTypes";
import { formatCount, formatPercent } from "@/core/seoulitFormatters";
import { KeyNumberCard } from "@/design/components/KeyNumberCard";
import {
  countForeignLanguageVideos,
  formatViewCount,
  listDistinctEvidenceVideos,
  sumPlaceEngagement,
  sumTotalViewCount,
} from "./analysisData";

/** 주간 숫자 4개: 분석한 영상, 비짓서울 미등록 장소, 쇼츠 누적 조회수, 외국어 영상 (미등록 장소는 최근 3개월 장소 상태에서, 아직 못 받았으면 -) */
export function AnalysisKeyNumbers({ report, contentInsights }: { report: WeeklyReport; contentInsights: ContentInsights | null }) {
  const notRegisteredPlaceCount = contentInsights?.placeStatusRatios.find((slice) => slice.code === "NOT_REGISTERED")?.count ?? null;
  const checkedPlaceCount = contentInsights?.placeStatusRatios.reduce((sum, slice) => sum + slice.count, 0) ?? 0;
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
        label="비짓서울 미등록 장소"
        iconName="mapPin"
        tone="accent"
        value={notRegisteredPlaceCount}
        hint={checkedPlaceCount > 0 ? `확인한 장소 ${formatCount(checkedPlaceCount)}곳 중 · 최근 3개월` : "최근 3개월"}
        revealOrder={1}
      />
      <KeyNumberCard
        label="쇼츠 누적 조회수"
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
