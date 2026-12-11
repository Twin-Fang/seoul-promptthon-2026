import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { formatCount, formatPercent } from "@/core/seoulitFormatters";
import { CountUpNumber } from "@/design/components/CountUpNumber";
import { Reveal } from "@/design/components/Reveal";
import { formatViewCount, sumTotalViewCount } from "./analysisData";

interface KeyNumberProps {
  label: string;
  value: number;
  formatValue: (value: number) => string;
  hint: string;
  order: number;
}

function KeyNumber({ label, value, formatValue, hint, order }: KeyNumberProps) {
  return (
    <Reveal order={order}>
      <div className="flex h-full flex-col gap-1 rounded-notice border border-border bg-surface px-5 py-4">
        <span className="text-xs font-semibold text-text-muted">{label}</span>
        <span className="text-title font-extrabold text-text">
          <CountUpNumber value={value} formatValue={formatValue} />
        </span>
        <span className="text-xs text-text-muted">{hint}</span>
      </div>
    </Reveal>
  );
}

/** 주간 숫자 4개: 분석한 영상, 언급된 장소, 총 조회수, 여행자 제출 영상 (리포트에서 계산되는 값만) */
export function AnalysisKeyNumbers({ report }: { report: WeeklyReport }) {
  const { total, submitted } = report.videoCounts;
  const totalViewCount = sumTotalViewCount(report.topPlaces);
  const evidenceVideoCount = report.topPlaces.reduce(
    (sum, place) => sum + place.evidenceVideos.length,
    0,
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumber label="분석한 영상" value={total} formatValue={formatCount} hint="이 주에 분석한 쇼츠" order={0} />
      <KeyNumber
        label="언급된 장소"
        value={report.topPlaces.length}
        formatValue={formatCount}
        hint="영상에서 찾은 서로 다른 장소"
        order={1}
      />
      <KeyNumber
        label="총 조회수"
        value={totalViewCount}
        formatValue={(value) => formatViewCount(Math.round(value))}
        hint={evidenceVideoCount > 0 ? `근거 영상 ${formatCount(evidenceVideoCount)}건 합계` : "근거 영상 기준"}
        order={2}
      />
      <KeyNumber
        label="여행자가 직접 제출한 영상"
        value={submitted}
        formatValue={(value) => formatCount(Math.round(value))}
        hint={total > 0 ? `전체의 ${formatPercent(submitted / total)}` : "전체 0건"}
        order={3}
      />
    </div>
  );
}
