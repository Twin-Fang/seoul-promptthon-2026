"use client";

import { useState } from "react";
import { fetchTodoResolutions, revertTodoResolution } from "@/api/seoulitOperatorApiClient";
import type { TodoResolution } from "@/api/seoulitOperatorApiTypes";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { toDashboardErrorText } from "../../dashboard/dashboardLabels";
import type { TodoListKind } from "./todoFilter";
import { todoListLabelByKind } from "./todoLabels";
import { todoResolutionLabelByType } from "./todoResolutionLabels";

interface TodoHistoryPanelProps {
  // 되돌리면 할 일 목록에 다시 나와야 해서 목록을 다시 불러옴
  onReverted: () => void;
}

// 처리 시각: 서울 시각 "12.12 14:05"
const resolvedAtFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const toResolvedAtText = (isoText: string) => {
  const partValueByType = Object.fromEntries(
    resolvedAtFormat.formatToParts(new Date(isoText)).map((part) => [part.type, part.value]),
  );
  return `${partValueByType.month}.${partValueByType.day} ${partValueByType.hour}:${partValueByType.minute}`;
};

/** 처리 내역: 장소·목록·처리 종류·사유·처리 시각, 처리 중인 건은 되돌리기 (되돌린 건은 기록만 남음) */
export function TodoHistoryPanel({ onReverted }: TodoHistoryPanelProps) {
  const historyResource = useRemoteResource(fetchTodoResolutions);
  const [revertingId, setRevertingId] = useState<number | null>(null);
  const [revertErrorText, setRevertErrorText] = useState<string | null>(null);

  const revertResolution = async (resolution: TodoResolution) => {
    setRevertingId(resolution.id);
    setRevertErrorText(null);
    try {
      await revertTodoResolution(resolution.id);
      historyResource.reload();
      onReverted();
    } catch (caughtError) {
      setRevertErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    } finally {
      setRevertingId(null);
    }
  };

  const columns: Array<DataTableColumn<TodoResolution>> = [
    { columnKey: "place", header: "장소", renderCell: (resolution) => <b>{resolution.displayName}</b> },
    {
      columnKey: "kind",
      header: "목록",
      renderCell: (resolution) => todoListLabelByKind[resolution.listKind as TodoListKind] ?? resolution.listKind,
    },
    { columnKey: "type", header: "처리", renderCell: (resolution) => todoResolutionLabelByType[resolution.resolutionType] },
    { columnKey: "reason", header: "사유", renderCell: (resolution) => <span className="break-words">{resolution.reason}</span> },
    {
      columnKey: "resolvedAt",
      header: "처리 시각",
      renderCell: (resolution) => <span className="whitespace-nowrap text-text-muted tabular-nums">{toResolvedAtText(resolution.resolvedAt)}</span>,
    },
    {
      columnKey: "revert",
      header: "",
      isNumeric: true,
      renderCell: (resolution) =>
        resolution.isReverted ? (
          <span className="text-text-muted">되돌림</span>
        ) : (
          <Button variant="outline" size="small" isLoading={revertingId === resolution.id} onClick={() => void revertResolution(resolution)}>
            되돌리기
          </Button>
        ),
    },
  ];

  if (historyResource.error !== null && historyResource.data === null) {
    return (
      <ErrorState
        title="처리 내역을 불러오지 못했습니다"
        message={toDashboardErrorText(historyResource.error)}
        retryLabel="다시 시도"
        onRetryRequested={historyResource.reload}
      />
    );
  }
  const resolutions = historyResource.data?.resolutions ?? [];
  if (historyResource.data !== null && resolutions.length === 0) {
    return <EmptyState title="처리한 내역이 없습니다." description="할 일을 처리하면 사유와 함께 이곳에 남습니다." />;
  }
  return (
    <div className="flex flex-col gap-3">
      {revertErrorText !== null && <InlineStatus tone="warning">{revertErrorText}</InlineStatus>}
      <DataTable
        paginationName="todo-history"
        appearance="card"
        caption="할 일 처리 내역"
        columns={columns}
        rows={resolutions}
        getRowKey={(resolution) => String(resolution.id)}
      />
    </div>
  );
}
