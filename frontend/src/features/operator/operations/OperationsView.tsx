"use client";

import { fetchEngineStatus } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { DashboardSection } from "@/features/dashboard/DashboardSection";
import { EngineStatusBody } from "@/features/dashboard/EngineStatusBody";
import { EvaluationSection } from "@/features/dashboard/EvaluationSection";
import { PlaceIndexSection } from "@/features/dashboard/PlaceIndexSection";
import { ProcessingCostBody } from "@/features/dashboard/ProcessingCostBody";
import { WeekControls } from "@/features/dashboard/WeekControls";
import { OperatorPageHeader } from "../OperatorPageHeader";

interface OperationsViewProps {
  reportResource: RemoteResource<WeeklyReport>;
  weekLabel: string;
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 운영·비용 화면: 처리 비용(주간) > 엔진 상태(누적) > 평가 > 검색 색인 */
export function OperationsView({
  reportResource,
  weekLabel,
  onWeekShiftRequested,
}: OperationsViewProps) {
  const engineStatusResource = useRemoteResource(fetchEngineStatus);
  return (
    <>
      <OperatorPageHeader
        title="운영·비용"
        subtitle={`${weekLabel} · 처리 비용 · 엔진 상태 · 평가 · 검색 색인`}
        actions={
          <WeekControls
            report={reportResource.data}
            isFetching={reportResource.isFetching}
            onWeekShiftRequested={onWeekShiftRequested}
          />
        }
      />
      <div className="mx-auto flex w-full max-w-dashboard flex-col gap-7 px-4 py-7 sm:px-6">
        <DashboardSection
          sectionId="cost"
          eyebrow={weekLabel}
          title="처리 비용"
          resource={reportResource}
        >
          {(loadedReport) => (
            <ProcessingCostBody processingSummary={loadedReport.processingSummary} />
          )}
        </DashboardSection>
        <DashboardSection
          sectionId="engine"
          title="엔진 상태"
          description="서버가 실제로 잰 누적 값입니다."
          resource={engineStatusResource}
        >
          {(engineStatus) => <EngineStatusBody engineStatus={engineStatus} />}
        </DashboardSection>
        <EvaluationSection
          isLlmConfigured={engineStatusResource.data?.keys.isLlmConfigured ?? null}
        />
        <PlaceIndexSection retrieval={engineStatusResource.data?.retrieval} />
      </div>
    </>
  );
}
