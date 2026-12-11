"use client";

import { useCallback } from "react";
import { fetchEngineStatus } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { CollectionConfirmDialog } from "@/features/dashboard/CollectionConfirmDialog";
import { CollectionPanel } from "@/features/dashboard/CollectionPanel";
import { isWeeklyReportEmpty } from "@/features/dashboard/dashboardChartData";
import { DashboardSection } from "@/features/dashboard/DashboardSection";
import { McpInfoSection } from "@/features/dashboard/McpInfoSection";
import { ReportTools } from "@/features/dashboard/ReportTools";
import { useVideoCollection } from "@/features/dashboard/useVideoCollection";
import { WeekControls } from "@/features/dashboard/WeekControls";
import { OperatorPageHeader } from "../OperatorPageHeader";

interface ToolsViewProps {
  // 내보내기 대상 주
  reportResource: RemoteResource<WeeklyReport>;
  weekLabel: string;
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 수집·연동 화면: YouTube 수집, 리포트 내보내기(주 선택), 다른 에이전트에서 쓰기(MCP)를 펼쳐서 보여 줌 */
export function ToolsView({ reportResource, weekLabel, onWeekShiftRequested }: ToolsViewProps) {
  // 연동 여부는 수집·요약 버튼을 미리 막는 데도 씀
  const engineStatusResource = useRemoteResource(fetchEngineStatus);
  const integrationKeys = engineStatusResource.data?.keys ?? null;
  const reloadReport = reportResource.reload;
  const reloadEngineStatus = engineStatusResource.reload;
  // 수집이 끝나면 주간 리포트와 엔진 상태 모두 새로 받음
  const reloadReportAndEngine = useCallback(() => {
    reloadReport();
    reloadEngineStatus();
  }, [reloadReport, reloadEngineStatus]);
  const collection = useVideoCollection(reloadReportAndEngine);

  return (
    <>
      <OperatorPageHeader
        title="수집·연동"
        subtitle="영상 수집 · 리포트 내보내기 · 다른 에이전트에서 쓰기"
        actions={
          <WeekControls
            report={reportResource.data}
            isFetching={reportResource.isFetching}
            onWeekShiftRequested={onWeekShiftRequested}
          />
        }
      />
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        <DashboardSection
          title="수집과 내보내기"
          eyebrow={`내보내기 대상 ${weekLabel}`}
          description="수집은 영상을 모아 여행자 화면과 같은 엔진으로 처리합니다."
          resource={reportResource}
        >
          {(loadedReport) => (
            <div className="flex flex-col gap-4">
              <CollectionPanel
                collectionState={collection.collectionState}
                integrationKeys={integrationKeys}
                onCollectionRequested={collection.requestCollection}
              />
              {!isWeeklyReportEmpty(loadedReport) && (
                <ReportTools
                  weekStart={loadedReport.weekStart}
                  isSummaryAvailable={integrationKeys?.isLlmConfigured !== false}
                />
              )}
            </div>
          )}
        </DashboardSection>
        <McpInfoSection />
      </div>
      <CollectionConfirmDialog
        sourceToConfirm={collection.sourceToConfirm}
        onConfirmed={collection.confirmCollection}
        onCancelled={collection.cancelCollection}
      />
    </>
  );
}
