import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatCount, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { CategoryBarChart } from "@/design/components/CategoryBarChart";
import { StatTile } from "@/design/components/StatTile";
import { toLanguageColorVariable, toSyncStatusName } from "./dashboardLabels";

interface WeeklyReportHeaderProps {
  report: WeeklyReport;
  canMoveToNextWeek: boolean;
  isRefreshing: boolean;
  // -1 지난주, +1 다음 주
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 주간 리포트 머리: 주간 이동, 재단 데이터 기준 시각, 영상 수 타일, 언어별 차트 */
export function WeeklyReportHeader({
  report,
  canMoveToNextWeek,
  isRefreshing,
  onWeekShiftRequested,
}: WeeklyReportHeaderProps) {
  const { videoCounts, foundationDataStatus } = report;
  const languageChartItems = Object.entries(videoCounts.byLanguage).map(
    ([languageCode, videoCount]) => ({
      categoryKey: languageCode,
      label: toKoreanLanguageName(languageCode),
      value: videoCount,
      colorVariable: toLanguageColorVariable(languageCode),
    }),
  );

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-accent">
            주간 리포트
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            외국인이 쇼츠로 보는 서울
          </h1>
          <p className="mt-2 text-sm text-text-muted">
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
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="small"
            disabled={isRefreshing}
            onClick={() => onWeekShiftRequested(-1)}
          >
            ‹ 지난주
          </Button>
          <span className="px-1 text-sm font-semibold text-text tabular-nums">
            {report.weekStart} ~ {report.weekEnd}
          </span>
          <Button
            variant="secondary"
            size="small"
            disabled={isRefreshing || !canMoveToNextWeek}
            onClick={() => onWeekShiftRequested(1)}
          >
            다음 주 ›
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <StatTile label="전체 영상" value={formatCount(videoCounts.total)} />
        <StatTile
          label="수집"
          value={formatCount(videoCounts.collected)}
          hint="YouTube 주간 수집"
        />
        <StatTile
          label="샘플"
          value={formatCount(videoCounts.sample)}
          hint="예시 캡션, 실제 엔진 처리"
        />
        <StatTile
          label="여행자 제출"
          value={formatCount(videoCounts.submitted)}
          hint="여행자 화면에서 넣은 링크"
        />
        <Card className="col-span-2">
          <p className="text-xs font-semibold text-text-muted">언어별 영상 수</p>
          <div className="mt-2">
            {languageChartItems.length > 0 ? (
              <CategoryBarChart
                items={languageChartItems}
                chartLabel="언어별 영상 수"
              />
            ) : (
              <p className="text-sm text-text-subtle">아직 영상이 없습니다</p>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
