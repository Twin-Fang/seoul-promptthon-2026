"use client";

import { useCallback } from "react";
import { fetchEngineStatus } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { Collapsible } from "@/design/components/Collapsible";
import { CollectionConfirmDialog } from "@/features/dashboard/CollectionConfirmDialog";
import { CollectionPanel } from "@/features/dashboard/CollectionPanel";
import { isWeeklyReportEmpty } from "@/features/dashboard/dashboardChartData";
import { DashboardSection } from "@/features/dashboard/DashboardSection";
import { McpInfoSection } from "@/features/dashboard/McpInfoSection";
import { ReportTools } from "@/features/dashboard/ReportTools";
import { useVideoCollection } from "@/features/dashboard/useVideoCollection";

interface CollectionToolsSectionProps {
  // 내보내기 대상 주
  reportResource: RemoteResource<WeeklyReport>;
  weekLabel: string;
}

/** 접힌 "수집·연동 도구": YouTube 수집, 리포트 내보내기, 다른 에이전트에서 쓰기(MCP) */
export function CollectionToolsSection({ reportResource, weekLabel }: CollectionToolsSectionProps) {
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
    <section className="rounded-notice border border-border bg-surface px-5 py-4">
      <Collapsible summary="수집·연동 도구" summaryClassName="text-base font-extrabold">
        <div className="flex flex-col gap-5 pt-5">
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
      </Collapsible>
      <CollectionConfirmDialog
        sourceToConfirm={collection.sourceToConfirm}
        onConfirmed={collection.confirmCollection}
        onCancelled={collection.cancelCollection}
      />
    </section>
  );
}
