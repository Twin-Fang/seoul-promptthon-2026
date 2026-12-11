import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { formatCount, formatPercent } from "@/core/seoulitFormatters";
import { KeyNumberCard } from "@/design/components/KeyNumberCard";
import { formatViewCount, sumPlaceEngagement, sumTotalViewCount } from "./analysisData";

/** 주간 숫자 4개: 분석한 영상, 언급된 장소, 총 조회수, 여행자 제출 영상 (리포트에서 계산되는 값만) */
export function AnalysisKeyNumbers({ report }: { report: WeeklyReport }) {
  const { total, submitted } = report.videoCounts;
  const totalViewCount = sumTotalViewCount(report.topPlaces);
  // 근거 영상 조회수를 하나도 못 받았으면 0 이 아니라 -
  const hasNoViewCountData = report.topPlaces.every(
    (place) => sumPlaceEngagement(place, "viewCount") === null,
  );
  const evidenceVideoCount = report.topPlaces.reduce(
    (sum, place) => sum + place.evidenceVideos.length,
    0,
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumberCard label="분석한 영상" iconName="video" tone="teal" value={total} hint="이 주에 분석한 쇼츠" revealOrder={0} />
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
        label="여행자가 직접 제출한 영상"
        iconName="people"
        tone="purple"
        value={submitted}
        hint={total > 0 ? `전체의 ${formatPercent(submitted / total)}` : "전체 0건"}
        revealOrder={3}
      />
    </div>
  );
}
