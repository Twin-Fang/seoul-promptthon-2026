import type { EngineStatus } from "@/api/seoulitApiTypes";
import {
  formatCount,
  formatDuration,
  formatPercent,
} from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { ErrorState } from "@/design/components/ErrorState";
import { LoadingState } from "@/design/components/LoadingState";
import { SectionHeader } from "@/design/components/SectionHeader";
import { StatTile } from "@/design/components/StatTile";
import { toDashboardErrorText } from "./dashboardLabels";
import { EngineCallTables } from "./EngineCallTables";
import type { EngineStatusViewState } from "./useEngineStatus";

interface EngineStatusSectionProps {
  // 불러오기는 DashboardContent 의 useEngineStatus (연동 여부를 수집 버튼과 함께 씀)
  viewState: EngineStatusViewState;
}

/** 엔진 상태 구역: 연동 여부, 모델, 매칭률, 평균 시간, 호출 표 */
export function EngineStatusSection({ viewState }: EngineStatusSectionProps) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        title="엔진 상태"
        description="서버가 실제로 잰 값입니다. 영상 글을 읽는 Claude에는 도구 권한이 없고, 외부 호출은 모두 코드가 합니다."
      />
      {viewState.phase === "loading" && (
        <LoadingState message="엔진 상태를 불러오는 중" />
      )}
      {viewState.phase === "failed" && (
        <ErrorState
          title="엔진 상태를 불러오지 못했습니다"
          message={toDashboardErrorText(viewState.apiError)}
        />
      )}
      {viewState.phase === "loaded" && (
        <EngineStatusBody engineStatus={viewState.engineStatus} />
      )}
    </section>
  );
}

/** 엔진 상태 본문: 모델·연동 배지 > 숫자 타일 > 호출 표 */
function EngineStatusBody({ engineStatus }: { engineStatus: EngineStatus }) {
  // 연동 3개: 연결돼 있으면 실제 연결, 아니면 대체 동작
  const integrationFlags = [
    {
      name: "Claude API",
      isConfigured: engineStatus.keys.isLlmConfigured,
      fallbackText: "분석 불가",
    },
    {
      name: "YouTube Data API",
      isConfigured: engineStatus.keys.isYoutubeConfigured,
      fallbackText: "제목·채널명만 수집",
    },
    {
      name: "서울 실시간 도시데이터",
      isConfigured: engineStatus.keys.isSeoulOpenApiConfigured,
      fallbackText: "혼잡 정보 없음",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        <Badge tone="accent">모델 · {engineStatus.model}</Badge>
        {integrationFlags.map((integrationFlag) => (
          <Badge
            key={integrationFlag.name}
            tone={integrationFlag.isConfigured ? "success" : "outline"}
          >
            {integrationFlag.name} ·{" "}
            {integrationFlag.isConfigured
              ? "실제 연결"
              : `연동 전 (${integrationFlag.fallbackText})`}
          </Badge>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="매칭률"
          value={formatPercent(engineStatus.matchRate)}
          hint={`추출 ${formatCount(engineStatus.extractedPlaceCount)}곳 중 ${formatCount(engineStatus.matchedPlaceCount)}곳 대조`}
        />
        <StatTile
          label="평균 처리 시간"
          value={formatDuration(engineStatus.averageElapsedMilliseconds)}
          hint="영상 1건당"
        />
        <StatTile
          label="분석한 영상"
          value={formatCount(engineStatus.analysisCount)}
        />
        <StatTile
          label="의심 명령 감지"
          value={formatCount(engineStatus.suspiciousInstructionCount)}
          hint="무시하고 장소만 추출"
        />
      </div>

      <EngineCallTables
        callsByTarget={engineStatus.callsByTarget}
        recentCalls={engineStatus.recentCalls}
      />
    </div>
  );
}
