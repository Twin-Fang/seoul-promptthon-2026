/**
 * Spring API 호출 단일 지점: 경로, 오류 변환
 * 모의 모드(NEXT_PUBLIC_USE_MOCK_API=1)면 src/api/mock 고정 응답 사용
 */
import {
  isMockApiEnabled,
  requestBlob,
  requestJson,
  sendRequest,
  type ApiRequestOptions,
} from "./seoulitHttp";
import type {
  AnalysisRequest,
  AnalysisResponse,
  CollectionResult,
  CollectionSource,
  EngineStatus,
  EvaluationKind,
  EvaluationStartResponse,
  EvaluationStatus,
  McpInfo,
  NearbyInfo,
  UiLanguage,
  PlaceIndexRebuildResponse,
  PlaceIndexStatus,
  RouteResponse,
  WeeklyReport,
  WeeklyReportSummary,
} from "./seoulitApiTypes";
import type { CityNow, Transit } from "./seoulitLiveInfoApiTypes";
import type { OfficialInfoResponse } from "./seoulitOfficialInfoApiTypes";
import type {
  TimelineRequest,
  TimelineResponse,
} from "./seoulitTimelineApiTypes";

export { isMockApiEnabled };

// 실시간 단계 스트림만 직접 부를 백엔드 주소 (비우면 같은 출처 프록시)
const STREAM_ORIGIN = process.env.NEXT_PUBLIC_STREAM_ORIGIN ?? "";
const ANALYSIS_STREAM_PATH = "/api/analyses/stream";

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

/** 쇼츠 링크 > 구간별 장면·장소 타임라인 (영상 분석이라 수십 초 걸림) */
export function createTimeline(
  timelineRequest: TimelineRequest,
): Promise<TimelineResponse> {
  return requestJson({
    method: "POST",
    path: "/api/timeline",
    requestBody: timelineRequest,
  });
}

/** 저장된 분석에 영상 타임라인 더하기 (최대 몇 분, 이미 있으면 바로 반환) */
export function createAnalysisTimeline(
  shareId: string,
): Promise<AnalysisResponse> {
  return requestJson({
    method: "POST",
    path: `/api/analyses/shared/${encodeURIComponent(shareId)}/timeline`,
  });
}

/** "이 결과가 맞나요?" 답 보내기 (응답 본문 없음) */
export async function submitPlaceFeedback(
  shareId: string,
  placeMentionId: number,
  isCorrect: boolean,
): Promise<void> {
  const options: ApiRequestOptions = {
    method: "POST",
    path: `/api/analyses/shared/${encodeURIComponent(shareId)}/places/${placeMentionId}/feedback`,
    requestBody: { isCorrect },
  };
  if (isMockApiEnabled) {
    await requestJson(options);
    return;
  }
  await sendRequest(options);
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

/** 좌표 주변의 시설·맛집·행사 */
export function fetchNearbyInfo(
  latitude: number,
  longitude: number,
  uiLanguage: UiLanguage,
): Promise<NearbyInfo> {
  const query = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    language: uiLanguage,
  });
  return requestJson<NearbyInfo>({
    method: "GET",
    path: `/api/places/nearby?${query.toString()}`,
  });
}

/** 좌표 근처의 지금 상황: 혼잡도, 날씨, 대기질, 행사 */
export function fetchCityNow(latitude: number, longitude: number): Promise<CityNow> {
  return requestJson({ method: "GET", path: `/api/places/city-now?${toPointQuery(latitude, longitude)}` });
}

/** 좌표 주변 교통: 지하철·버스 도착, 주차장, 따릉이 */
export function fetchTransit(latitude: number, longitude: number): Promise<Transit> {
  return requestJson({ method: "GET", path: `/api/places/transit?${toPointQuery(latitude, longitude)}` });
}

const toPointQuery = (latitude: number, longitude: number) =>
  new URLSearchParams({ latitude: String(latitude), longitude: String(longitude) }).toString();

/** 서울관광재단 공식 정보 1건 (contentId 는 공식 장소의 데이터 서버 ID) */
export function fetchOfficialInfo(
  contentId: string,
  uiLanguage: UiLanguage,
): Promise<OfficialInfoResponse> {
  const query = new URLSearchParams({ contentId, language: uiLanguage });
  return requestJson<OfficialInfoResponse>({
    method: "GET",
    path: `/api/places/official-info?${query.toString()}`,
  });
}
