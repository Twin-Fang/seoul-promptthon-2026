"use client";

import { useState } from "react";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import type { RemoteResource } from "@/core/useRemoteResource";
import { InlineStatus } from "@/design/components/InlineStatus";
import { TopPlacesInterestChart } from "@/features/dashboard/charts/AnalysisCharts";
import { isWeeklyReportEmpty } from "@/features/dashboard/dashboardChartData";
import { DashboardSection } from "@/features/dashboard/DashboardSection";
import {
  EvidenceVideosDrawer,
  type EvidencePlace,
} from "@/features/dashboard/EvidenceVideosDrawer";
import { MismatchMarkedPlaces } from "@/features/dashboard/MismatchMarkedPlaces";
import { SavedPlacesSection } from "@/features/dashboard/SavedPlacesSection";
import { ThemesAndFoodsBody } from "@/features/dashboard/ThemesAndFoodsBody";
import { TopPlacesTable } from "@/features/dashboard/TopPlacesTable";
import { WeekControls } from "@/features/dashboard/WeekControls";
import { WeeklySummaryBody } from "@/features/dashboard/WeeklySummaryBody";
import { OperatorPageHeader } from "../OperatorPageHeader";

interface AnalysisViewProps {
  reportResource: RemoteResource<WeeklyReport>;
  weekLabel: string;
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 콘텐츠 분석 화면: 주간 요약 > 인기 장소 TOP(그래프 + 표) > 주제와 음식 > 하트 받은 장소 */
export function AnalysisView({
  reportResource,
  weekLabel,
  onWeekShiftRequested,
}: AnalysisViewProps) {
  const [selectedPlace, setSelectedPlace] = useState<EvidencePlace | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // 패널을 열 때마다 새로 그림 (이전 장소에서 바꾼 표시 상태 초기화)
  const [drawerOpenCount, setDrawerOpenCount] = useState(0);
  const report = reportResource.data;
  const isReportEmpty = report !== null && isWeeklyReportEmpty(report);

  const onPlaceSelected = (place: EvidencePlace) => {
    setSelectedPlace(place);
    setDrawerOpenCount((previousCount) => previousCount + 1);
    setIsDrawerOpen(true);
  };

  const onDrawerCloseRequested = (hasMismatchChanged: boolean) => {
    setIsDrawerOpen(false);
    if (hasMismatchChanged) {
      reportResource.reload();
    }
  };

  return (
    <>
      <OperatorPageHeader
        title="콘텐츠 분석"
        subtitle={`${weekLabel} · 외국인이 쇼츠로 보는 서울`}
        actions={
          <WeekControls
            report={report}
            isFetching={reportResource.isFetching}
            onWeekShiftRequested={onWeekShiftRequested}
          />
        }
      />
      <div className="mx-auto flex w-full max-w-dashboard flex-col gap-7 px-4 py-7 sm:px-6">
        <DashboardSection title="주간 요약" resource={reportResource}>
          {(loadedReport) => <WeeklySummaryBody report={loadedReport} />}
        </DashboardSection>

        <DashboardSection
          sectionId="places"
          title="외국인 관심 장소 TOP 20"
          description="행을 누르면 근거 영상과 근거 구절을 볼 수 있습니다."
          resource={reportResource}
        >
          {(loadedReport) =>
            isReportEmpty ? (
              <InlineStatus tone="info" isMuted>
                이 주에는 아직 분석한 영상이 없습니다
              </InlineStatus>
            ) : (
              <div className="flex flex-col gap-6">
                <TopPlacesInterestChart topPlaces={loadedReport.topPlaces} />
                <TopPlacesTable
                  topPlaces={loadedReport.topPlaces}
                  onPlaceSelected={onPlaceSelected}
                />
                <p className="text-sm text-text-muted">
                  관심점수 ={" "}
                  <code className="font-mono text-xs break-words text-text">
                    {loadedReport.interestScoreFormula}
                  </code>{" "}
                  · 점수와 순위는 서버가 계산합니다.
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
          sectionId="themes"
          title="주제와 음식"
          description="영상 글에 적힌 표기 그대로이며 번역하지 않습니다."
          resource={reportResource}
        >
          {(loadedReport) => (
            <ThemesAndFoodsBody
              topThemes={loadedReport.topThemes}
              topFoods={loadedReport.topFoods}
            />
          )}
        </DashboardSection>

        <SavedPlacesSection />
      </div>
      <EvidenceVideosDrawer
        key={drawerOpenCount}
        isOpen={isDrawerOpen}
        place={selectedPlace}
        onCloseRequested={onDrawerCloseRequested}
      />
    </>
  );
}
