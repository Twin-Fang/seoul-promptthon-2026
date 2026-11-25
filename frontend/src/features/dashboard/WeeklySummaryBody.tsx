import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatCount, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { BarList } from "@/design/components/BarList";
import { MetricCard } from "@/design/components/MetricCard";
import { CollectionFunnelRow } from "./CollectionFunnelRow";
import { toSyncStatusName } from "./dashboardLabels";

interface WeeklySummaryBodyProps {
  report: WeeklyReport;
}

/** 주간 요약 본문: 재단 데이터 기준 시각, 영상 수 지표 4개, 언어별 영상 수 막대, 수집 영상 깔때기 */
export function WeeklySummaryBody({ report }: WeeklySummaryBodyProps) {
  const { videoCounts, foundationDataStatus } = report;
  const languageBarItems = Object.entries(videoCounts.byLanguage).map(
    ([languageCode, videoCount]) => ({
      itemKey: languageCode,
      label: toKoreanLanguageName(languageCode),
      value: videoCount,
    }),
  );

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-text-muted">
        {foundationDataStatus?.lastSyncedAt
          ? `재단 데이터 기준 시각 ${formatSeoulDateTime(foundationDataStatus.lastSyncedAt)}`
          : "재단 데이터 기준 시각을 가져오지 못했습니다"}
        {foundationDataStatus?.lastRunStatus &&
          ` · 동기화 상태 ${toSyncStatusName(foundationDataStatus.lastRunStatus)}`}
        {foundationDataStatus &&
          foundationDataStatus.totalFetchedCount !== null &&
          ` · 전체 ${formatCount(foundationDataStatus.totalFetchedCount)}건`}
        {foundationDataStatus &&
          foundationDataStatus.pendingFailureCount !== null &&
          ` · 보류 실패 ${formatCount(foundationDataStatus.pendingFailureCount)}건`}
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="grid grid-cols-2 items-start gap-2.5 lg:grid-cols-4">
          <MetricCard
            label="전체 영상"
            value={videoCounts.total}
            hint="이 주에 분석한 서로 다른 영상 (다시 분석해도 1건)"
          />
          <MetricCard
            label="수집"
            value={videoCounts.collected}
            hint="YouTube 주간 수집"
          />
          <MetricCard
            label="샘플"
            value={videoCounts.sample}
            hint="예시 캡션, 실제 엔진 처리"
          />
          <MetricCard
            label="여행자 제출"
            value={videoCounts.submitted}
            hint="여행자 화면에서 넣은 링크"
          />
        </div>
        <div>
          <p className="label-caps mb-3">언어별 영상 수</p>
          {languageBarItems.length > 0 ? (
            <BarList items={languageBarItems} chartLabel="언어별 영상 수" />
          ) : (
            <p className="text-sm text-text-muted">아직 영상이 없습니다</p>
          )}
        </div>
      </div>

      {report.collectionFunnel && (
        <CollectionFunnelRow collectionFunnel={report.collectionFunnel} />
      )}
    </div>
  );
}
