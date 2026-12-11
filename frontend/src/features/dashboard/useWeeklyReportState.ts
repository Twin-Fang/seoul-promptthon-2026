"use client";

import { useCallback, useMemo, useState } from "react";
import { fetchWeeklyReport } from "@/api/seoulitAdminApiClient";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { useRemoteResource, type RemoteResource } from "@/core/useRemoteResource";
import { readWeekStartFromLocation } from "./dashboardNavigation";
import { shiftWeekStart } from "./shiftWeekStart";

// sessionStorage: 이번 주 리포트 (새로고침 뒤 먼저 보여 줌)
const CURRENT_WEEK_REPORT_STORAGE_KEY = "seoulit.weeklyReport.current";

export interface WeeklyReportState {
  reportResource: RemoteResource<WeeklyReport>;
  // 제목 옆 기간 문구 (불러오기 전에는 "이번 주")
  weekLabel: string;
  // 주 이동: 이동한 주 시작일 (리포트가 아직 없으면 null)
  shiftWeek: (weekOffset: number) => string | null;
  // 현재 보는 주 시작일 (서버가 정하는 이번 주면 null)
  requestedWeekStart: string | null;
}

/**
 * 주간 리포트 불러오기와 주 이동 (콘텐츠 분석·운영·비용·설정 화면이 같은 주를 공유)
 * isEnabled 가 false 면 부르지 않음 (주간 값을 안 쓰는 화면에서는 요청하지 않음)
 */
export function useWeeklyReportState(isEnabled: boolean): WeeklyReportState {
  // null: 서버가 정하는 이번 주
  const [requestedWeekStart, setRequestedWeekStart] = useState<string | null>(
    readWeekStartFromLocation,
  );
  const fetchRequestedReport = useMemo(
    () => (isEnabled ? () => fetchWeeklyReport(requestedWeekStart) : null),
    [isEnabled, requestedWeekStart],
  );
  const reportResource = useRemoteResource<WeeklyReport>(fetchRequestedReport, {
    snapshotKey:
      requestedWeekStart === null ? CURRENT_WEEK_REPORT_STORAGE_KEY : undefined,
  });
  const report = reportResource.data;

  const shiftWeek = useCallback(
    (weekOffset: number) => {
      if (report === null) {
        return null;
      }
      const shiftedWeekStart = shiftWeekStart(report.weekStart, weekOffset);
      setRequestedWeekStart(shiftedWeekStart);
      return shiftedWeekStart;
    },
    [report],
  );

  // 다른 주를 불러오는 중이면 이전 주 값이 남아 있음
  const weekLabel =
    report !== null
      ? `${report.weekStart} ~ ${report.weekEnd}`
      : requestedWeekStart === null
        ? "이번 주"
        : `${requestedWeekStart} 주`;

  return { reportResource, weekLabel, shiftWeek, requestedWeekStart };
}
