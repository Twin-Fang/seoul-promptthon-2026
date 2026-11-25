/**
 * Spring API 호출 단일 지점: 경로, 관리자 토큰, 오류 변환
 * 모의 모드(NEXT_PUBLIC_USE_MOCK_API=1)면 src/api/mock 고정 응답 사용
 */
import {
  toSeoulitApiError,
  toSeoulitApiErrorFromResponse,
} from "./SeoulitApiError";
import { readAdminToken, saveAdminToken } from "./adminTokenStore";
import type {
  AnalysisRequest,
  AnalysisResponse,
  CollectionResult,
  CollectionSource,
  DashboardAuthStatus,
  DashboardLoginResponse,
  EngineStatus,
  EvaluationKind,
  EvaluationStartResponse,
  EvaluationStatus,
  McpInfo,
  PlaceIndexRebuildResponse,
  PlaceIndexStatus,
  RouteResponse,
  WeeklyReport,
  WeeklyReportSummary,
} from "./seoulitApiTypes";

// 개발 도구 전용 (기본 꺼짐): 1 이면 백엔드 없이 고정 응답
export const isMockApiEnabled = process.env.NEXT_PUBLIC_USE_MOCK_API === "1";

const ADMIN_TOKEN_HEADER_NAME = "X-Admin-Token";
// 실시간 단계 스트림만 직접 부를 백엔드 주소 (비우면 같은 출처 프록시)
const STREAM_ORIGIN = process.env.NEXT_PUBLIC_STREAM_ORIGIN ?? "";
const ANALYSIS_STREAM_PATH = "/api/analyses/stream";

// 토큰 만료·오류(401) 알림을 받을 곳 (대시보드 잠금 화면 전환용)
const unauthorizedListeners = new Set<() => void>();
const DASHBOARD_LOGIN_PATH = "/api/dashboard/login";

export { readAdminToken } from "./adminTokenStore";

/** 401 알림 구독, 반환값은 구독 해제 함수 */
export function subscribeToUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

interface ApiRequestOptions {
  method: "GET" | "POST";
  path: string;
  requestBody?: unknown;
  // 다른 출처로 보낼 때만 (스트림 직접 호출)
  origin?: string;
  signal?: AbortSignal;
  acceptHeader?: string;
}

/** 요청 1건: 헤더 구성 > 호출 > 실패 시 공통 오류 변환 */
async function sendRequest(options: ApiRequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.acceptHeader !== undefined) {
    headers.Accept = options.acceptHeader;
  }
  if (options.requestBody !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const adminToken = readAdminToken();
  if (adminToken !== null && options.path.startsWith("/api/dashboard/")) {
    headers[ADMIN_TOKEN_HEADER_NAME] = adminToken;
  }

  let response: Response;
  try {
    response = await fetch(`${options.origin ?? ""}${options.path}`, {
      method: options.method,
      headers,
      body:
        options.requestBody === undefined
          ? undefined
          : JSON.stringify(options.requestBody),
      cache: "no-store",
      signal: options.signal,
    });
  } catch (caughtError) {
    throw toSeoulitApiError(caughtError);
  }
  if (!response.ok) {
    const apiError = await toSeoulitApiErrorFromResponse(response);
    // 로그인 실패(비밀번호 틀림)는 제외, 그 밖의 401 은 토큰 폐기 후 알림
    if (apiError.code === "UNAUTHORIZED" && options.path !== DASHBOARD_LOGIN_PATH) {
      saveAdminToken(null);
      unauthorizedListeners.forEach((listener) => listener());
    }
    throw apiError;
  }
  return response;
}

async function requestJson<ResponseBody>(
  options: ApiRequestOptions,
): Promise<ResponseBody> {
  if (isMockApiEnabled) {
    const { resolveMockJson } = await import("./mock/mockSeoulitApi");
    return resolveMockJson<ResponseBody>(options.path, options.requestBody);
  }
  const response = await sendRequest(options);
  return (await response.json()) as ResponseBody;
}

async function requestBlob(path: string): Promise<Blob> {
  if (isMockApiEnabled) {
    const { resolveMockBlob } = await import("./mock/mockSeoulitApi");
    return resolveMockBlob(path);
  }
  const response = await sendRequest({ method: "GET", path });
  return response.blob();
}

/** weekStart(yyyy-MM-dd) 쿼리, 없으면 서버가 이번 주로 처리 */
function toWeekStartQuery(weekStart: string | null): string {
  return weekStart === null
    ? ""
    : `?weekStart=${encodeURIComponent(weekStart)}`;
}

// ───── 여행자 ─────

export function createAnalysis(
  analysisRequest: AnalysisRequest,
): Promise<AnalysisResponse> {
  return requestJson({
    method: "POST",
    path: "/api/analyses",
    requestBody: analysisRequest,
  });
}

/**
 * 실시간 단계 스트림 열기 (본문 읽기는 analysisStreamClient)
 * streamPathOverride: 개발용 실패 재현 경로
 */
export function openAnalysisStream(
  analysisRequest: AnalysisRequest,
  signal: AbortSignal,
  streamPathOverride: string | null,
): Promise<Response> {
  return sendRequest({
    method: "POST",
    path: streamPathOverride ?? ANALYSIS_STREAM_PATH,
    origin: STREAM_ORIGIN,
    requestBody: analysisRequest,
    signal,
    acceptHeader: "text/event-stream",
  });
}

/** 공유 주소(/r/{shareId})의 저장된 결과 */
export function fetchSharedAnalysis(shareId: string): Promise<AnalysisResponse> {
  return requestJson({
    method: "GET",
    path: `/api/analyses/shared/${encodeURIComponent(shareId)}`,
  });
}

export function createRoute(analysisId: number): Promise<RouteResponse> {
  return requestJson({
    method: "POST",
    path: "/api/routes",
    requestBody: { analysisId },
  });
}

// ───── 대시보드 ─────

export function fetchDashboardAuthStatus(): Promise<DashboardAuthStatus> {
  return requestJson({ method: "GET", path: "/api/dashboard/auth-status" });
}

/** 로그인 성공 시 토큰 저장까지 */
export async function loginToDashboard(password: string): Promise<void> {
  const loginResponse = await requestJson<DashboardLoginResponse>({
    method: "POST",
    path: DASHBOARD_LOGIN_PATH,
    requestBody: { password },
  });
  saveAdminToken(loginResponse.token);
}

export function fetchWeeklyReport(
  weekStart: string | null,
): Promise<WeeklyReport> {
  return requestJson({
    method: "GET",
    path: `/api/dashboard/weekly-report${toWeekStartQuery(weekStart)}`,
  });
}

export function createWeeklyReportSummary(
  weekStart: string,
): Promise<WeeklyReportSummary> {
  return requestJson({
    method: "POST",
    path: `/api/dashboard/weekly-report/summary${toWeekStartQuery(weekStart)}`,
  });
}

export function downloadWeeklyReportCsv(weekStart: string): Promise<Blob> {
  return requestBlob(
    `/api/dashboard/weekly-report.csv${toWeekStartQuery(weekStart)}`,
  );
}

export function downloadWeeklyReportMarkdown(weekStart: string): Promise<Blob> {
  return requestBlob(
    `/api/dashboard/weekly-report.md${toWeekStartQuery(weekStart)}`,
  );
}

export function runVideoCollection(
  source: CollectionSource,
): Promise<CollectionResult> {
  return requestJson({
    method: "POST",
    path: "/api/dashboard/collections",
    requestBody: { source },
  });
}

/** 오매칭 표시·해제 (응답 본문은 쓰지 않음) */
export async function markPlaceMentionMismatch(
  placeMentionId: number,
  isMismatch: boolean,
): Promise<void> {
  const path = `/api/dashboard/place-mentions/${placeMentionId}/mismatch`;
  if (isMockApiEnabled) {
    const { resolveMockJson } = await import("./mock/mockSeoulitApi");
    await resolveMockJson(path, { isMismatch });
    return;
  }
  await sendRequest({ method: "POST", path, requestBody: { isMismatch } });
}

export function fetchEngineStatus(): Promise<EngineStatus> {
  return requestJson({ method: "GET", path: "/api/dashboard/engine-status" });
}

export function fetchPlaceIndexStatus(): Promise<PlaceIndexStatus> {
  return requestJson({
    method: "GET",
    path: "/api/dashboard/place-index/status",
  });
}

export function rebuildPlaceIndex(): Promise<PlaceIndexRebuildResponse> {
  return requestJson({
    method: "POST",
    path: "/api/dashboard/place-index/rebuild",
  });
}

export function fetchMcpInfo(): Promise<McpInfo> {
  return requestJson({ method: "GET", path: "/api/dashboard/mcp-info" });
}

// ───── 평가 ─────

export function fetchEvaluationStatus(): Promise<EvaluationStatus> {
  return requestJson({ method: "GET", path: "/api/dashboard/evaluation" });
}

/** 평가 시작 (kind: ACCURACY 정확도, INJECTION 인젝션 회귀), 결과는 조회로 확인 */
export function startEvaluation(
  kind: EvaluationKind,
): Promise<EvaluationStartResponse> {
  return requestJson({
    method: "POST",
    path: `/api/dashboard/evaluation/${kind === "ACCURACY" ? "accuracy" : "injection"}/run`,
  });
}
