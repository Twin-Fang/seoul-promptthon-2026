import type { ProcessingSummary } from "@/api/seoulitApiTypes";
import {
  formatCount,
  formatKoreanMinutes,
  formatUsd,
} from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { MetricCard } from "@/design/components/MetricCard";

interface ProcessingCostBodyProps {
  // 서버가 아직 안 주면 undefined·null
  processingSummary: ProcessingSummary | null | undefined;
}

/** 처리 비용과 절감: 분석 실행 수, 영상당 시간, 토큰, 추정 비용, 수작업 절감(가정값임을 표시) */
export function ProcessingCostBody({
  processingSummary,
}: ProcessingCostBodyProps) {
  if (!processingSummary) {
    return <p className="text-sm text-text-muted">준비 중</p>;
  }
  const assumptionMinutes = processingSummary.manualMinutesPerVideoAssumption;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
        <MetricCard
          label="분석 실행 수"
          value={processingSummary.analyzedVideoCount}
          formatValue={(value) => `${formatCount(Math.round(value))}건`}
          hint="이 주에 엔진을 돌린 횟수 (같은 영상을 다시 분석하면 따로 셈, 전체 영상 수와 다를 수 있음)"
        />
        <MetricCard
          label="분석 1건당 처리 시간"
          value={processingSummary.averageSecondsPerVideo}
          formatValue={(value) => `${value.toFixed(1)}초`}
        />
        <MetricCard
          label="사용한 토큰"
          value={processingSummary.inputTokens + processingSummary.outputTokens}
          hint={`입력 ${formatCount(processingSummary.inputTokens)} · 출력 ${formatCount(processingSummary.outputTokens)}`}
        />
        <MetricCard
          label="추정 비용 (전체)"
          value={processingSummary.estimatedCostUsd}
          formatValue={formatUsd}
          hint="토큰 수 × 설정 단가"
        />
        <MetricCard
          label="추정 비용 (분석 1건당)"
          value={processingSummary.estimatedCostUsdPerVideo}
          formatValue={formatUsd}
        />
        <MetricCard
          label="수작업 절감 추정"
          value={processingSummary.estimatedManualMinutesSaved}
          formatValue={formatKoreanMinutes}
          trailingBadge={<Badge tone="outline">가정값</Badge>}
          hint={`가정: 사람이 영상 1건을 보고 옮겨 적는 데 ${assumptionMinutes}분`}
        />
      </div>
      <p className="text-xs text-text-muted">
        비용과 절감 시간은 실제 청구액·실측이 아니라 위 가정과 단가로 계산한
        추정입니다.
      </p>
    </div>
  );
}
