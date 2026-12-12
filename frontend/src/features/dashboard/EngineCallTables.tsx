import type { CallsByTarget, RecentCall } from "@/api/seoulitApiTypes";
import {
  formatCount,
  formatDuration,
  formatSeoulDateTime,
} from "@/core/seoulitFormatters";
import { StatusSeal } from "@/design/components/StatusSeal";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { pipelineStepLegendItems, toCallTargetName } from "./dashboardLabels";

interface EngineCallTablesProps {
  callsByTarget: CallsByTarget[];
  recentCalls: RecentCall[];
}

const callsByTargetColumns: Array<DataTableColumn<CallsByTarget>> = [
  {
    columnKey: "target",
    header: "호출 대상",
    renderCell: (targetCalls) => toCallTargetName(targetCalls.target),
  },
  {
    columnKey: "callCount",
    header: "호출 수",
    isNumeric: true,
    renderCell: (targetCalls) => formatCount(targetCalls.callCount),
  },
  {
    columnKey: "averageDuration",
    header: "평균 시간",
    isNumeric: true,
    renderCell: (targetCalls) =>
      formatDuration(targetCalls.averageDurationMilliseconds),
  },
  {
    columnKey: "failureCount",
    header: "실패",
    isNumeric: true,
    renderCell: (targetCalls) => formatCount(targetCalls.failureCount),
  },
  {
    columnKey: "tokens",
    header: "토큰 입력 / 출력",
    isNumeric: true,
    renderCell: (targetCalls) =>
      targetCalls.inputTokens === null && targetCalls.outputTokens === null
        ? "-"
        : `${formatCount(targetCalls.inputTokens)} / ${formatCount(targetCalls.outputTokens)}`,
  },
];

const recentCallColumns: Array<DataTableColumn<RecentCall>> = [
  {
    columnKey: "createdAt",
    header: "시각",
    renderCell: (recentCall) => (
      <span className="whitespace-nowrap tabular-nums">
        {formatSeoulDateTime(recentCall.createdAt)}
      </span>
    ),
  },
  {
    columnKey: "pipelineStep",
    header: "단계",
    renderCell: (recentCall) => recentCall.pipelineStep ?? "-",
  },
  {
    columnKey: "target",
    header: "대상",
    renderCell: (recentCall) => toCallTargetName(recentCall.target),
  },
  {
    columnKey: "operation",
    header: "작업",
    isHiddenOnSmallScreen: true,
    renderCell: (recentCall) => (
      <span className="font-mono text-xs">{recentCall.operation ?? "-"}</span>
    ),
  },
  {
    columnKey: "duration",
    header: "시간",
    isNumeric: true,
    renderCell: (recentCall) => formatDuration(recentCall.durationMilliseconds),
  },
  {
    columnKey: "resultCount",
    header: "결과",
    isNumeric: true,
    isHiddenOnSmallScreen: true,
    renderCell: (recentCall) => formatCount(recentCall.resultCount),
  },
  {
    columnKey: "isSuccess",
    header: "성공",
    renderCell: (recentCall) =>
      recentCall.isSuccess ? (
        <StatusSeal tone="verified" label="성공" />
      ) : (
        <StatusSeal tone="missing" label="실패" />
      ),
  },
];

/** 엔진 호출 표 2개: 대상별 합계(토큰 포함), 최근 호출 기록 */
export function EngineCallTables({
  callsByTarget,
  recentCalls,
}: EngineCallTablesProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-lg font-semibold text-text">대상별 외부 호출</h3>
        {callsByTarget.length === 0 ? (
          <p className="text-sm text-text-muted">아직 호출 기록이 없습니다</p>
        ) : (
          <DataTable paginationName="engine-calls-by-target"
            caption="대상별 외부 호출"
            columns={callsByTargetColumns}
            rows={callsByTarget}
            getRowKey={(targetCalls) => targetCalls.target}
          />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-lg font-semibold text-text">
          최근 호출 {recentCalls.length}건
        </h3>
        {recentCalls.length > 0 && (
          <p className="text-xs text-text-muted">
            단계:{" "}
            {pipelineStepLegendItems
              .map(({ stepId, meaning }) => `${stepId} ${meaning}`)
              .join(" · ")}
          </p>
        )}
        {recentCalls.length > 0 && (
          <DataTable paginationName="engine-recent-calls"
            caption="최근 호출 기록"
            columns={recentCallColumns}
            rows={recentCalls}
            getRowKey={(recentCall, rowIndex) =>
              `${recentCall.createdAt}-${rowIndex}`
            }
          />
        )}
      </div>
    </div>
  );
}
