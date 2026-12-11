import type { ProcessingSummary } from "@/api/seoulitApiTypes";
import { formatCount, formatUsd } from "@/core/seoulitFormatters";
import { MetricCard } from "@/design/components/MetricCard";
import { TokenSplitChart } from "./charts/OperationsCharts";

interface ProcessingCostBodyProps {
  // 서버가 아직 안 주면 undefined·null
  processingSummary: ProcessingSummary | null | undefined;
}

/** 처리 비용: 분석 실행 수, 영상당 시간, 토큰, 추정 비용(전체·1건당) 카드 + 토큰 입력·출력 도넛 (일별 값은 응답에 없음) */
export function ProcessingCostBody({
  processingSummary,
}: ProcessingCostBodyProps) {
  if (!processingSummary) {
    return <p className="text-sm text-text-muted">준비 중</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="grid grid-cols-2 content-start gap-2.5 lg:grid-cols-3">
        <MetricCard
          label="분석 실행 수"
          value={processingSummary.analyzedVideoCount}
          formatValue={(value) => `${formatCount(Math.round(value))}건`}
          hint="이 주에 엔진을 돌린 횟수 (재분석은 따로 셈)"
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
          hint="토큰 수 × 설정 단가, 실제 청구액 아님"
        />
        <MetricCard
          label="추정 비용 (분석 1건당)"
          value={processingSummary.estimatedCostUsdPerVideo}
          formatValue={formatUsd}
        />
      </div>
      <TokenSplitChart summary={processingSummary} />
    </div>
  );
}
