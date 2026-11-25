"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchWeeklyReport } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { LoadingState } from "@/design/components/LoadingState";
import { SectionHeader } from "@/design/components/SectionHeader";
import { CollectionPanel } from "./CollectionPanel";
import { toDashboardErrorText } from "./dashboardLabels";
import { EngineStatusSection } from "./EngineStatusSection";
import {
  EvidenceVideosDrawer,
  type EvidencePlace,
} from "./EvidenceVideosDrawer";
import { MismatchMarkedPlaces } from "./MismatchMarkedPlaces";
import { PlaceTodoLists } from "./PlaceTodoLists";
import { ReportTools } from "./ReportTools";
import { shiftWeekStart } from "./shiftWeekStart";
import { TopPlacesTable } from "./TopPlacesTable";
import { useEngineStatus } from "./useEngineStatus";
import { useVideoCollection } from "./useVideoCollection";
import { WeeklyReportHeader } from "./WeeklyReportHeader";

type WeeklyReportViewState =
  | { phase: "loading" }
  | { phase: "loaded"; report: WeeklyReport }
  | { phase: "failed"; apiError: SeoulitApiError };

/** 대시보드 본문: 주간 머리 > 수집·도구 > 순위표(+오매칭으로 제외한 곳) > 할 일 2개 > 엔진 상태 */
export function DashboardContent() {
  // null: 서버가 정하는 이번 주
  const [requestedWeekStart, setRequestedWeekStart] = useState<string | null>(
    null,
  );
  // 처음 받은 이번 주 시작일 (다음 주 버튼 한계)
  const [currentWeekStart, setCurrentWeekStart] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewState, setViewState] = useState<WeeklyReportViewState>({
    phase: "loading",
  });
  const [selectedPlace, setSelectedPlace] = useState<EvidencePlace | null>(
    null,
  );
  // 연동 여부는 수집·요약 버튼을 미리 막는 데도 씀
  const engineStatusViewState = useEngineStatus(reloadCount);
  const integrationKeys =
    engineStatusViewState.phase === "loaded"
      ? engineStatusViewState.engineStatus.keys
      : null;

  // 주간 리포트 불러오기 (주 이동, 수집·오매칭 뒤 다시)
  useEffect(() => {
    let isCancelled = false;
    fetchWeeklyReport(requestedWeekStart)
      .then((report) => {
        if (isCancelled) {
          return;
        }
        setViewState({ phase: "loaded", report });
        if (requestedWeekStart === null) {
          setCurrentWeekStart(report.weekStart);
        }
      })
      .catch((caughtError) => {
        if (!isCancelled) {
          setViewState({
            phase: "failed",
            apiError: toSeoulitApiError(caughtError),
          });
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsRefreshing(false);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [requestedWeekStart, reloadCount]);

  const reloadReport = useCallback(() => {
    setIsRefreshing(true);
    setReloadCount((previousCount) => previousCount + 1);
  }, []);

  const { collectionState, startCollection } = useVideoCollection(reloadReport);

  const onWeekShiftRequested = (weekOffset: number, weekStart: string) => {
    setIsRefreshing(true);
    setRequestedWeekStart(shiftWeekStart(weekStart, weekOffset));
  };

  const onDrawerCloseRequested = (hasMismatchChanged: boolean) => {
    setSelectedPlace(null);
    if (hasMismatchChanged) {
      reloadReport();
    }
  };

  if (viewState.phase === "loading") {
    return <LoadingState message="주간 리포트를 불러오는 중" />;
  }
  if (viewState.phase === "failed") {
    return (
      <ErrorState
        title="주간 리포트를 불러오지 못했습니다"
        message={toDashboardErrorText(viewState.apiError)}
        retryLabel="다시 시도"
        onRetryRequested={reloadReport}
      />
    );
  }

  const { report } = viewState;
  const hasNoVideo =
    report.videoCounts.total === 0 &&
    report.topPlaces.length === 0 &&
    report.mismatchMarkedPlaces.length === 0;

  return (
    <div className="flex flex-col gap-12">
      <WeeklyReportHeader
        report={report}
        canMoveToNextWeek={
          currentWeekStart !== null && report.weekStart < currentWeekStart
        }
        isRefreshing={isRefreshing}
        onWeekShiftRequested={(weekOffset) =>
          onWeekShiftRequested(weekOffset, report.weekStart)
        }
      />

      <section className="flex flex-col gap-4">
        <SectionHeader
          title="수집과 내보내기"
          description="수집은 영상을 모아 여행자 화면과 같은 엔진으로 처리합니다. 샘플 수집은 YouTube 연동 없이도 실행됩니다."
        />
        <CollectionPanel
          collectionState={collectionState}
          integrationKeys={integrationKeys}
          onCollectionRequested={startCollection}
        />
        {!hasNoVideo && (
          <ReportTools
            weekStart={report.weekStart}
            isSummaryAvailable={integrationKeys?.isLlmConfigured !== false}
          />
        )}
      </section>

      {hasNoVideo ? (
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
              onClick={() => startCollection("SAMPLE")}
            >
              샘플 수집 실행
            </Button>
          }
        />
      ) : (
        <>
          <section className="flex flex-col gap-4">
            <SectionHeader
              title="외국인 관심 장소 TOP 20"
              description="행을 누르면 근거 영상과 근거 구절을 볼 수 있습니다."
            />
            <p className="rounded-md bg-surface-muted px-4 py-3 text-xs text-text-muted">
              <span className="font-bold text-text">관심점수 계산식</span>{" "}
              <code className="font-mono break-words">
                {report.interestScoreFormula}
              </code>
              <br />
              YouTube는 저장 수를 공개하지 않아 공개 지표와 여행자 제출로
              대신합니다. 점수와 순위는 서버가 계산합니다.
            </p>
            <div className={isRefreshing ? "opacity-60" : undefined}>
              <TopPlacesTable
                topPlaces={report.topPlaces}
                onPlaceSelected={setSelectedPlace}
              />
            </div>
            <MismatchMarkedPlaces
              mismatchMarkedPlaces={report.mismatchMarkedPlaces}
              onPlaceSelected={setSelectedPlace}
            />
          </section>

          <section className="flex flex-col gap-4">
            <SectionHeader
              title="할 일"
              description="순위에서 바로 이어지는 콘텐츠 작업 두 가지입니다."
            />
            <PlaceTodoLists
              missingFromVisitSeoul={report.missingFromVisitSeoul}
              languageGaps={report.languageGaps}
            />
          </section>
        </>
      )}

      <EngineStatusSection viewState={engineStatusViewState} />

      <EvidenceVideosDrawer
        key={selectedPlace?.placeKey ?? "closed"}
        place={selectedPlace}
        onCloseRequested={onDrawerCloseRequested}
      />
    </div>
  );
}
