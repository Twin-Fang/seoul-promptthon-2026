"use client";

import type {
  OperatorUpdates,
  VisitSeoulUpdate,
} from "@/api/seoulitOperatorApiTypes";
import type { RemoteResource } from "@/core/useRemoteResource";
import { formatCount, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge, type BadgeTone } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Skeleton } from "@/design/components/Skeleton";
import { joinClassNames } from "@/design/joinClassNames";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { TodoPagination } from "../todo/TodoPagination";
import { toUpdateTitle, toUpdateTypeLabel } from "./newsLabels";

// 등록은 초록, 삭제는 주홍 선, 수정은 보조색
const badgeToneByUpdateType: Record<string, BadgeTone> = {
  PUBLISH: "verified",
  UPDATE: "neutral",
  UNPUBLISH: "alert",
};

const columns: DataTableColumn<VisitSeoulUpdate>[] = [
  {
    columnKey: "occurredAt",
    header: "시각",
    renderCell: (update) => (
      <span className="font-mono whitespace-nowrap text-text-muted tabular-nums">
        {formatSeoulDateTime(update.occurredAt)}
      </span>
    ),
  },
  {
    columnKey: "type",
    header: "구분",
    renderCell: (update) => (
      <Badge tone={badgeToneByUpdateType[update.type] ?? "neutral"}>
        {toUpdateTypeLabel(update.type)}
      </Badge>
    ),
  },
  {
    columnKey: "content",
    header: "콘텐츠",
    renderCell: (update) => (
      <span className="font-semibold break-words">
        <ExternalLink externalUrl={update.url}>
          {toUpdateTitle(update)}
        </ExternalLink>
      </span>
    ),
  },
];

/** 전체 쪽 수: 건수로 계산하되, 다음 쪽이 있다고 하면 적어도 한 쪽 더 */
function countPages(updates: OperatorUpdates): number {
  const pageCountByTotal = Math.ceil(updates.totalCount / updates.pageSize);
  const minimumPageCount = updates.hasNext ? updates.page + 1 : updates.page;
  return Math.max(pageCountByTotal, minimumPageCount);
}

interface NewsViewProps {
  updatesResource: RemoteResource<OperatorUpdates>;
  onPageChanged: (page: number) => void;
}

/** 비짓서울 새 소식 화면: 등록·수정·삭제 이력 표, 이전·다음 쪽 (다른 쪽을 불러오는 동안 이전 쪽을 흐리게 보여 줌) */
export function NewsView({ updatesResource, onPageChanged }: NewsViewProps) {
  const { data, error, isFetching, reload } = updatesResource;
  // 쪽을 넘기면 새 쪽의 맨 위부터 보이게
  const changePage = (page: number) => {
    window.scrollTo({ top: 0 });
    onPageChanged(page);
  };

  return (
    <div className="flex flex-col gap-6 px-4 py-6 sm:px-6">
      <header>
        <h1 className="font-display text-title text-text">비짓서울 새 소식</h1>
        {data !== null && data.isAvailable && (
          <p className="mt-1 text-sm text-text-muted">
            최신순 · 전체{" "}
            <span className="tabular-nums">{formatCount(data.totalCount)}</span>
            건
          </p>
        )}
      </header>
      {data === null && error === null && (
        <div role="status" className="flex flex-col gap-6">
          <p className="text-base text-text">
            새 소식을 불러오는 중입니다. 할 일을 먼저 불러온 뒤 이어서 불러오느라
            최대 1분쯤 걸릴 수 있습니다.
          </p>
          <div aria-hidden className="flex flex-col gap-3">
            {Array.from({ length: 8 }, (_, rowIndex) => (
              <Skeleton key={rowIndex} className="h-8 w-full" />
            ))}
          </div>
        </div>
      )}
      {error !== null && (
        <ErrorState
          title={
            data === null
              ? "새 소식을 불러오지 못했습니다"
              : "최신 값을 불러오지 못해 이전 값을 보여 줍니다"
          }
          message={toDashboardErrorText(error)}
          retryLabel="다시 시도"
          onRetryRequested={reload}
        />
      )}
      {data !== null && !data.isAvailable && (
        <EmptyState
          title="지금은 새 소식을 볼 수 없습니다"
          description="잠시 뒤에 다시 열어 주세요."
        />
      )}
      {data !== null && data.isAvailable && data.updates.length === 0 && (
        <EmptyState
          title="새 소식이 없습니다"
          description="비짓서울에 올라온 등록·수정·삭제가 아직 없습니다."
        />
      )}
      {data !== null && data.updates.length > 0 && (
        <div
          className={joinClassNames(
            "transition-opacity duration-(--seoulit-duration-base)",
            isFetching && "opacity-60",
          )}
        >
          <DataTable
            caption="비짓서울 새 소식"
            columns={columns}
            rows={data.updates}
            getRowKey={(update, rowIndex) =>
              `${update.cid}-${update.occurredAt}-${rowIndex}`
            }
          />
          <TodoPagination
            page={data.page}
            pageCount={countPages(data)}
            onPageChanged={changePage}
          />
        </div>
      )}
    </div>
  );
}
