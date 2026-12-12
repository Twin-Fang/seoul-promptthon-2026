"use client";

import { useCallback } from "react";
import { fetchEngineStatus } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { CollectionConfirmDialog } from "@/features/dashboard/CollectionConfirmDialog";
import { CollectionPanel } from "@/features/dashboard/CollectionPanel";
import { DashboardSection } from "@/features/dashboard/DashboardSection";
import { McpInfoSection } from "@/features/dashboard/McpInfoSection";
import { useVideoCollection } from "@/features/dashboard/useVideoCollection";
import { OperatorPageHeader } from "../OperatorPageHeader";

interface ToolsViewProps {
  // 수집이 끝나면 다시 받을 주간 리포트
  reportResource: RemoteResource<WeeklyReport>;
}

/** 관리 설정 화면: YouTube 수집, 다른 에이전트에서 쓰기(MCP)를 펼쳐서 보여 줌 */
export function ToolsView({ reportResource }: ToolsViewProps) {
  // 연동 여부는 수집 버튼을 미리 막는 데도 씀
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
      <OperatorPageHeader title="관리 설정" subtitle="영상 수집 · 다른 에이전트에서 쓰기" />
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        <DashboardSection
          title="영상 수집"
          description="영상을 모아 여행자 화면과 같은 엔진으로 처리합니다."
          resource={reportResource}
        >
          {() => (
            <CollectionPanel
              collectionState={collection.collectionState}
              integrationKeys={integrationKeys}
              onCollectionRequested={collection.requestCollection}
            />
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
