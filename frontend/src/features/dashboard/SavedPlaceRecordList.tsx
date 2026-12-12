"use client";

import { useCallback, useState } from "react";
import {
  fetchSavedPlaceRecords,
  type SavedPlaceFilter,
  type SavedPlaceRecords,
} from "@/api/seoulitSavedPlaceApiClient";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { DataTable } from "@/design/components/DataTable";
import { ExternalLink } from "@/design/components/ExternalLink";
import { InlineStatus } from "@/design/components/InlineStatus";
import { savedPlaceCategoryNames } from "./savedPlaceLabels";

type SavedPlaceRecord = SavedPlaceRecords["records"][number];

/** 하트 전체 기록: 최근 순, 50건씩 */
export function SavedPlaceRecordList({ filter }: { filter: SavedPlaceFilter }) {
  const [page, setPage] = useState(0);
  const fetchRecords = useCallback(() => fetchSavedPlaceRecords(filter, page), [filter, page]);
  const { data, error, isFetching, reload } = useRemoteResource(fetchRecords);
  const pageCount = data === null ? 1 : Math.max(Math.ceil(data.totalCount / data.pageSize), 1);

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-semibold text-text">전체 기록</h3>
      {error !== null && (
        <InlineStatus
          tone="danger"
          action={
            <Button variant="outline" size="small" onClick={reload}>
              다시 시도
            </Button>
          }
        >
          기록을 불러오지 못했습니다
        </InlineStatus>
      )}
      {data !== null && (
        <DataTable paginationName="saved-place-records"
          caption="하트 전체 기록"
          columns={[
            {
              columnKey: "savedAt",
              header: "누른 시각",
              renderCell: (record: SavedPlaceRecord) => formatSeoulDateTime(record.savedAt),
            },
            { columnKey: "placeName", header: "장소", renderCell: (record) => record.placeName },
            {
              columnKey: "category",
              header: "분류",
              renderCell: (record) => savedPlaceCategoryNames[record.category],
              isHiddenOnSmallScreen: true,
            },
            {
              columnKey: "video",
              header: "나온 영상",
              renderCell: (record) =>
                record.shareId === null ? (
                  "-"
                ) : (
                  <ExternalLink externalUrl={record.videoUrl}>{record.videoTitle ?? "제목 없는 영상"}</ExternalLink>
                ),
              isHiddenOnSmallScreen: true,
            },
            {
              columnKey: "language",
              header: "화면 언어",
              renderCell: (record) => (record.uiLanguage === null ? "-" : toKoreanLanguageName(record.uiLanguage)),
              isHiddenOnSmallScreen: true,
            },
          ]}
          rows={data.records}
          getRowKey={(record, rowIndex) => `${record.savedAt}.${rowIndex}`}
        />
      )}
      {pageCount > 1 && (
        <div className="flex items-center gap-3 text-sm text-text-muted">
          <Button variant="outline" size="small" disabled={page === 0 || isFetching} onClick={() => setPage(page - 1)}>
            이전
          </Button>
          {page + 1} / {pageCount}
          <Button
            variant="outline"
            size="small"
            disabled={page + 1 >= pageCount || isFetching}
            onClick={() => setPage(page + 1)}
          >
            다음
          </Button>
        </div>
      )}
    </div>
  );
}
