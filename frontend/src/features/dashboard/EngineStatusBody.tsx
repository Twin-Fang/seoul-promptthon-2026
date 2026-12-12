import type { EngineStatus } from "@/api/seoulitApiTypes";
import {
  formatCount,
  formatDuration,
  formatPercent,
} from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { MetricCard } from "@/design/components/MetricCard";
import {
  CallDurationChart,
  CallsByTargetChart,
  RecentCallDurationChart,
  TokensByTargetChart,
} from "./charts/OperationsCharts";
import { ChartGrid } from "./charts/DashboardChartParts";
import { toOverallSuccessRate } from "./dashboardChartData";
import { EngineCallTables } from "./EngineCallTables";
import { LlmFailureBreakdown } from "./LlmFailureBreakdown";

interface EngineStatusBodyProps {
  engineStatus: EngineStatus;
}

/** 엔진 상태 본문: 모델·연동 배지(5개) > 지표 > 호출 그래프 4개 > 호출 표 */
export function EngineStatusBody({ engineStatus }: EngineStatusBodyProps) {
  const { keys } = engineStatus;
  const overallSuccessRate = toOverallSuccessRate(engineStatus.callsByTarget);
  // 연동 5개: 연결돼 있으면 실제 연결, 아니면 대체 동작 (서버가 아직 안 주는 값은 생략)
  const integrationFlags = [
    { name: "Claude API", isConfigured: keys.isLlmConfigured, fallbackText: "분석 불가" },
    {
      name: "YouTube Data API",
      isConfigured: keys.isYoutubeConfigured,
      fallbackText: "제목·채널명만 수집",
    },
    {
      name: "서울 실시간 도시데이터",
      isConfigured: keys.isSeoulOpenApiConfigured,
      fallbackText: "데이터 서버로 조회",
    },
    {
      name: "임베딩 서버",
      isConfigured: keys.isEmbeddingConfigured,
      fallbackText: "키워드 검색만",
    },
    {
      name: "벡터 DB",
      isConfigured: keys.isVectorDatabaseConfigured,
      fallbackText: "키워드 검색만",
    },
  ].filter((integrationFlag) => integrationFlag.isConfigured !== undefined);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        <Badge tone="ink">모델 · {engineStatus.model}</Badge>
        {integrationFlags.map((integrationFlag) => (
          <Badge
            key={integrationFlag.name}
            tone={integrationFlag.isConfigured ? "verified" : "outline"}
          >
            {integrationFlag.name} ·{" "}
            {integrationFlag.isConfigured
              ? "실제 연결"
              : `연동 전 (${integrationFlag.fallbackText})`}
          </Badge>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <MetricCard
          label="일치율"
          value={engineStatus.matchRate}
          formatValue={formatPercent}
          hint={`누적 · 영상마다 따로 센 추출 장소 ${formatCount(engineStatus.extractedPlaceCount)}건 중 ${formatCount(engineStatus.matchedPlaceCount)}건 공식 정보 대조`}
        />
        <MetricCard
          label="평균 처리 시간"
          value={engineStatus.averageElapsedMilliseconds}
          formatValue={formatDuration}
          hint="누적 · 분석 1건당"
        />
        <MetricCard
          label="분석 실행 수"
          value={engineStatus.analysisCount}
          hint="누적 · 실패 제외, 같은 영상 재분석 포함"
        />
        <MetricCard
          label="호출 성공률"
          value={overallSuccessRate === null ? "-" : formatPercent(overallSuccessRate)}
          hint="누적 · 대상별 호출 합계 기준"
        />
        <MetricCard
          label="의심 명령 감지"
          value={engineStatus.suspiciousInstructionCount}
          hint="무시하고 장소만 추출"
        />
      </div>

      {engineStatus.callsByTarget.length > 0 && (
        <ChartGrid>
          <CallsByTargetChart callsByTarget={engineStatus.callsByTarget} />
          <CallDurationChart callsByTarget={engineStatus.callsByTarget} />
          <TokensByTargetChart callsByTarget={engineStatus.callsByTarget} />
          <RecentCallDurationChart recentCalls={engineStatus.recentCalls} />
        </ChartGrid>
      )}
      <EngineCallTables
        callsByTarget={engineStatus.callsByTarget}
        recentCalls={engineStatus.recentCalls}
      />
      <LlmFailureBreakdown
        llmFailureBreakdown={engineStatus.llmFailureBreakdown ?? []}
      />
    </div>
  );
}
