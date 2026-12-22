/**
 * 관리자 API 호출 (/api/admin/**): 로그인, 대시보드, 평가, AI 판정 프롬프트
 * 토큰 붙이기·만료 처리는 seoulitApiClient 의 sendRequest
 */
import {
  ADMIN_LOGIN_PATH,
  isMockApiEnabled,
  requestBlob,
  requestJson,
  sendRequest,
} from "./seoulitApiClient";
import type {
  AdminSession,
  CollectionResult,
  CollectionSource,
  EngineStatus,
  EvaluationKind,
  EvaluationStartResponse,
  EvaluationStatus,
  McpInfo,
  PlaceIndexRebuildResponse,
  PlaceIndexStatus,
  PromptSetting,
  PromptSettingHistory,
  PromptSettingList,
  WeeklyReport,
  WeeklyReportSummary,
} from "./seoulitApiTypes";

/** weekStart(yyyy-MM-dd) 쿼리, 없으면 서버가 이번 주로 처리 */
function toWeekStartQuery(weekStart: string | null): string {
  return weekStart === null
    ? ""
    : `?weekStart=${encodeURIComponent(weekStart)}`;
}

export function createAdminSession(
  username: string,
  password: string,
): Promise<AdminSession> {
  return requestJson({
    method: "POST",
    path: ADMIN_LOGIN_PATH,
    requestBody: { username, password },
  });
}

export function fetchWeeklyReport(
  weekStart: string | null,
): Promise<WeeklyReport> {
  return requestJson({
    method: "GET",
    path: `/api/admin/weekly-report${toWeekStartQuery(weekStart)}`,
  });
}

export function createWeeklyReportSummary(
  weekStart: string,
): Promise<WeeklyReportSummary> {
  return requestJson({
    method: "POST",
    path: `/api/admin/weekly-report/summary${toWeekStartQuery(weekStart)}`,
  });
}

export function downloadWeeklyReportCsv(weekStart: string): Promise<Blob> {
  return requestBlob(
    `/api/admin/weekly-report.csv${toWeekStartQuery(weekStart)}`,
  );
}

export function downloadWeeklyReportMarkdown(weekStart: string): Promise<Blob> {
  return requestBlob(
    `/api/admin/weekly-report.md${toWeekStartQuery(weekStart)}`,
  );
}

export function runVideoCollection(
  source: CollectionSource,
): Promise<CollectionResult> {
  return requestJson({
    method: "POST",
    path: "/api/admin/collections",
    requestBody: { source },
  });
}

/** 오매칭 표시·해제 (응답 본문은 쓰지 않음) */
export async function markPlaceMentionMismatch(
  placeMentionId: number,
  isMismatch: boolean,
): Promise<void> {
  const path = `/api/admin/place-mentions/${placeMentionId}/mismatch`;
  if (isMockApiEnabled) {
    const { resolveMockJson } = await import("./mock/mockSeoulitApi");
    await resolveMockJson(path, { isMismatch });
    return;
  }
  await sendRequest({ method: "POST", path, requestBody: { isMismatch } });
}

export function fetchEngineStatus(): Promise<EngineStatus> {
  return requestJson({ method: "GET", path: "/api/admin/engine-status" });
}

export function fetchPlaceIndexStatus(): Promise<PlaceIndexStatus> {
  return requestJson({
    method: "GET",
    path: "/api/admin/place-index/status",
  });
}

export function rebuildPlaceIndex(): Promise<PlaceIndexRebuildResponse> {
  return requestJson({
    method: "POST",
    path: "/api/admin/place-index/rebuild",
  });
}

export function fetchMcpInfo(): Promise<McpInfo> {
  return requestJson({ method: "GET", path: "/api/admin/mcp-info" });
}

// ───── 평가 ─────

export function fetchEvaluationStatus(): Promise<EvaluationStatus> {
  return requestJson({ method: "GET", path: "/api/admin/evaluation" });
}

/** 평가 시작 (kind: ACCURACY 정확도, INJECTION 인젝션 회귀), 결과는 조회로 확인 */
export function startEvaluation(
  kind: EvaluationKind,
): Promise<EvaluationStartResponse> {
  return requestJson({
    method: "POST",
    path: `/api/admin/evaluation/${kind === "ACCURACY" ? "accuracy" : "injection"}/run`,
  });
}

// ───── AI 판정 프롬프트 ─────

export function fetchPromptSettings(): Promise<PromptSettingList> {
  return requestJson({ method: "GET", path: "/api/admin/prompts" });
}

/** 프롬프트 수정: value 가 비면 기본값으로 복귀, reason 은 선택 */
export function updatePromptSetting(
  key: string,
  value: string,
  reason: string,
): Promise<PromptSetting> {
  return requestJson({
    method: "PUT",
    path: `/api/admin/prompts/${encodeURIComponent(key)}`,
    requestBody: { value, reason: reason.trim() === "" ? null : reason },
  });
}

export function fetchPromptSettingHistory(
  key: string,
): Promise<PromptSettingHistory> {
  return requestJson({
    method: "GET",
    path: `/api/admin/prompts/${encodeURIComponent(key)}/history`,
  });
}
