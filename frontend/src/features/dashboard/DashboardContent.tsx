"use client";

import { useCallback, useState } from "react";
import { fetchEngineStatus, fetchWeeklyReport } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { CopyButton } from "@/design/components/CopyButton";
import { EmptyState } from "@/design/components/EmptyState";
import { SubNavigation } from "@/design/components/SubNavigation";
import { CollectionConfirmDialog } from "./CollectionConfirmDialog";
import { CollectionPanel } from "./CollectionPanel";
import {
  readWeekStartFromLocation,
  sectionLinks,
  toSeoulDateText,
  WEEK_START_QUERY_NAME,
} from "./dashboardNavigation";
import { DashboardSection } from "./DashboardSection";
import { EngineStatusBody } from "./EngineStatusBody";
import { EvaluationSection } from "./EvaluationSection";
import {
  EvidenceVideosDrawer,
  type EvidencePlace,
} from "./EvidenceVideosDrawer";
import { McpInfoSection } from "./McpInfoSection";
import { MismatchMarkedPlaces } from "./MismatchMarkedPlaces";
import { PlaceIndexSection } from "./PlaceIndexSection";
import { PlaceTodoLists } from "./PlaceTodoLists";
import { ProcessingCostBody } from "./ProcessingCostBody";
import { ProfileStatisticsSection } from "./ProfileStatisticsSection";
import { ReportTools } from "./ReportTools";
import { SavedPlacesSection } from "./SavedPlacesSection";
import { shiftWeekStart } from "./shiftWeekStart";
import { ThemesAndFoodsBody } from "./ThemesAndFoodsBody";
import { TopPlacesTable } from "./TopPlacesTable";
import { useVideoCollection } from "./useVideoCollection";
import { WeeklySummaryBody } from "./WeeklySummaryBody";
import { WeekNavigation } from "./WeekNavigation";

// sessionStorage: 이번 주 리포트 (새로고침 뒤 먼저 보여 줌)
const CURRENT_WEEK_REPORT_STORAGE_KEY = "seoulit.weeklyReport.current";
/** 대시보드 본문: 보조 내비 + 구역 카드들 (구역마다 따로 불러오고 따로 실패) */
export function DashboardContent() {
  // null: 서버가 정하는 이번 주
  const [requestedWeekStart, setRequestedWeekStart] = useState<string | null>(
    readWeekStartFromLocation,
  );
  const [selectedPlace, setSelectedPlace] = useState<EvidencePlace | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // 패널을 열 때마다 새로 그림 (이전 장소에서 바꾼 표시 상태 초기화)
  const [drawerOpenCount, setDrawerOpenCount] = useState(0);

  const fetchRequestedReport = useCallback(
    () => fetchWeeklyReport(requestedWeekStart),
    [requestedWeekStart],
  );
  const reportResource = useRemoteResource<WeeklyReport>(fetchRequestedReport, {
    snapshotKey:
      requestedWeekStart === null ? CURRENT_WEEK_REPORT_STORAGE_KEY : undefined,
  });
  // 연동 여부는 수집·요약 버튼을 미리 막는 데도 씀
  const engineStatusResource = useRemoteResource(fetchEngineStatus);
  const integrationKeys = engineStatusResource.data?.keys ?? null;

  const reloadReport = reportResource.reload;
  const reloadEngineStatus = engineStatusResource.reload;
  const reloadReportAndEngine = useCallback(() => {
    reloadReport();
    reloadEngineStatus();
  }, [reloadReport, reloadEngineStatus]);
  const collection = useVideoCollection(reloadReportAndEngine);
  const { collectionState, requestCollection } = collection;

  const report = reportResource.data;
  // 다른 주를 불러오는 중이면 이전 주 값이 남아 있음 (불러오기 전: 고른 주가 없을 때만 "이번 주")
  const weekLabel =
    report !== null
      ? `${report.weekStart} ~ ${report.weekEnd}`
      : requestedWeekStart === null
        ? "이번 주"
        : `${requestedWeekStart} 주`;
  const hasNoVideo =
    report !== null &&
    report.videoCounts.total === 0 &&
    report.topPlaces.length === 0 &&
    report.mismatchMarkedPlaces.length === 0;

  const onWeekShiftRequested = (weekOffset: number) => {
    if (report === null) {
      return;
    }
    const shiftedWeekStart = shiftWeekStart(report.weekStart, weekOffset);
    setRequestedWeekStart(shiftedWeekStart);
    // 주소에도 반영 (복사한 리포트 링크와 같은 모양)
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${WEEK_START_QUERY_NAME}=${shiftedWeekStart}`,
    );
  };

  const onPlaceSelected = (place: EvidencePlace) => {
    setSelectedPlace(place);
    setDrawerOpenCount((previousCount) => previousCount + 1);
    setIsDrawerOpen(true);
  };

  const onDrawerCloseRequested = (hasMismatchChanged: boolean) => {
    setIsDrawerOpen(false);
    if (hasMismatchChanged) {
      reloadReportAndEngine();
    }
  };

  return (
    <>
      <SubNavigation
        links={sectionLinks}
        navigationLabel="대시보드 구역"
        trailingContent={
          report !== null && (
            <span className="hidden sm:inline-flex">
              <CopyButton
                getTextToCopy={() =>
                  `${window.location.origin}/admin?${WEEK_START_QUERY_NAME}=${report.weekStart}`
                }
                label="리포트 링크 복사"
                copiedLabel="링크 복사됨"
              />
            </span>
          )
        }
      />
      <div className="mx-auto flex w-full max-w-dashboard flex-col gap-7 px-4 py-7 sm:px-6">
        <DashboardSection
          sectionId="summary"
          eyebrow={weekLabel}
          title="외국인이 쇼츠로 보는 서울"
          resource={reportResource}
          action={
            report !== null && (
              <WeekNavigation
                weekStart={report.weekStart}
                weekEnd={report.weekEnd}
                canMoveToNextWeek={report.weekEnd < toSeoulDateText(new Date())}
                isDisabled={reportResource.isFetching}
                onWeekShiftRequested={onWeekShiftRequested}
              />
            )
          }
        >
          {(loadedReport) => <WeeklySummaryBody report={loadedReport} />}
        </DashboardSection>

        <DashboardSection
          title="수집과 내보내기"
          description="수집은 영상을 모아 여행자 화면과 같은 엔진으로 처리합니다. 샘플 수집은 YouTube 연동 없이도 실행됩니다."
          resource={reportResource}
        >
          {(loadedReport) => (
            <div className="flex flex-col gap-4">
              <CollectionPanel
                collectionState={collectionState}
                integrationKeys={integrationKeys}
                onCollectionRequested={requestCollection}
              />
              {!hasNoVideo && (
                <ReportTools
                  weekStart={loadedReport.weekStart}
                  isSummaryAvailable={integrationKeys?.isLlmConfigured !== false}
                />
              )}
            </div>
          )}
        </DashboardSection>

        <DashboardSection
          sectionId="places"
          eyebrow={weekLabel}
          title="외국인 관심 장소 TOP 20"
          description="행을 누르면 근거 영상과 근거 구절을 볼 수 있습니다."
          resource={reportResource}
        >
          {(loadedReport) =>
            hasNoVideo ? (
              <EmptyState
                title="이 주에는 아직 분석한 영상이 없습니다"
                description="샘플 수집을 실행하면 예시 캡션을 실제 엔진으로 처리해 순위표를 채웁니다. 여행자 화면에서 링크를 넣어도 여기에 반영됩니다."
                action={
                  <Button
                    isLoading={collectionState.runningSource === "SAMPLE"}
                    disabled={
                      collectionState.runningSource !== null ||
                      integrationKeys?.isLlmConfigured !== true
                    }
                    onClick={() => requestCollection("SAMPLE")}
                  >
                    샘플 수집 실행
                  </Button>
                }
              />
            ) : (
              <div className="flex flex-col gap-6">
                <TopPlacesTable
                  topPlaces={loadedReport.topPlaces}
                  onPlaceSelected={onPlaceSelected}
                />
                <p className="text-sm text-text-muted">
                  관심점수 ={" "}
                  <code className="font-mono text-xs break-words text-text">
                    {loadedReport.interestScoreFormula}
                  </code>{" "}
                  · YouTube는 저장 수를 공개하지 않아 공개 지표와 여행자
                  제출로 대신합니다. 점수와 순위는 서버가 계산합니다.
                </p>
                <MismatchMarkedPlaces
                  mismatchMarkedPlaces={loadedReport.mismatchMarkedPlaces}
                  onPlaceSelected={onPlaceSelected}
                />
              </div>
            )
          }
        </DashboardSection>

        <DashboardSection
          sectionId="todo"
          eyebrow={weekLabel}
          title="할 일"
          description="순위에서 바로 이어지는 콘텐츠 작업 두 가지입니다."
          resource={reportResource}
        >
          {(loadedReport) => (
            <PlaceTodoLists
              missingFromVisitSeoul={loadedReport.missingFromVisitSeoul}
              languageGaps={loadedReport.languageGaps}
            />
          )}
        </DashboardSection>

        <DashboardSection
          sectionId="themes"
          eyebrow={weekLabel}
          title="주제와 음식"
          description="영상 글에 적힌 주제와 음식을 영상 수로 센 값입니다. 이름은 영상 글에서 뽑힌 표기 그대로이며 번역하지 않습니다."
          resource={reportResource}
        >
          {(loadedReport) => (
            <ThemesAndFoodsBody
              topThemes={loadedReport.topThemes}
              topFoods={loadedReport.topFoods}
            />
          )}
        </DashboardSection>

        <DashboardSection
          sectionId="cost"
          eyebrow={weekLabel}
          title="처리 비용과 절감"
          resource={reportResource}
        >
          {(loadedReport) => (
            <ProcessingCostBody
              processingSummary={loadedReport.processingSummary}
            />
          )}
        </DashboardSection>

        <SavedPlacesSection />
        <ProfileStatisticsSection />
        <EvaluationSection
          isLlmConfigured={integrationKeys?.isLlmConfigured ?? null}
        />
        <PlaceIndexSection retrieval={engineStatusResource.data?.retrieval} />
        <DashboardSection
          title="엔진 상태"
          description="서버가 실제로 잰 값입니다. 영상 글을 읽는 Claude에는 도구 권한이 없고, 외부 호출은 모두 코드가 합니다."
          resource={engineStatusResource}
        >
          {(engineStatus) => <EngineStatusBody engineStatus={engineStatus} />}
        </DashboardSection>
        <McpInfoSection />
      </div>

      <CollectionConfirmDialog
        sourceToConfirm={collection.sourceToConfirm}
        onConfirmed={collection.confirmCollection}
        onCancelled={collection.cancelCollection}
      />
      <EvidenceVideosDrawer
        key={drawerOpenCount}
        isOpen={isDrawerOpen}
        place={selectedPlace}
        onCloseRequested={onDrawerCloseRequested}
      />
    </>
  );
}
