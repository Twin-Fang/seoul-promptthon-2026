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
  ADMIN_LOGIN_PATH,
} from "./seoulitHttp";
import type {
  AnalysisRequest,
  AnalysisResponse,
  NearbyDetail,
  NearbyInfo,
  UiLanguage,
  RouteResponse,
} from "./seoulitApiTypes";
import type { CityNow, NowGuide, Transit, OpenStatusResponse } from "./seoulitLiveInfoApiTypes";
import type { SeoulCard } from "./seoulitSeoulCardApiTypes";
import type { OfficialInfoResponse } from "./seoulitOfficialInfoApiTypes";
import type { Inspiration } from "./seoulitInspirationApiTypes";
import type { McpToolInfo } from "./seoulitDashboardApiTypes";
import type { PlaceShort } from "./seoulitPlaceShortsApiTypes";
import type {
  TimelineRequest,
  TimelineResponse,
} from "./seoulitTimelineApiTypes";

// 관리자 API 파일(seoulitAdminApiClient)이 함께 씀
export { ADMIN_LOGIN_PATH, isMockApiEnabled, requestBlob, requestJson, sendRequest };

// 실시간 단계 스트림만 직접 부를 백엔드 주소 (비우면 같은 출처 프록시)
const STREAM_ORIGIN = process.env.NEXT_PUBLIC_STREAM_ORIGIN ?? "";
const ANALYSIS_STREAM_PATH = "/api/analyses/stream";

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

/** 홈 추천: 저장된 인기 쇼츠 결과 (화면 언어로 저장된 것만) */
export function fetchInspirations(uiLanguage: UiLanguage): Promise<Inspiration[]> {
  return requestJson<Inspiration[]>({
    method: "GET",
    path: `/api/inspirations?${new URLSearchParams({ language: uiLanguage }).toString()}`,
  });
}

/** 좌표 주변의 시설·맛집·행사 */
/** 이 장소가 나온 다른 쇼츠 (excludeVideoId: 지금 보는 영상) */
export function fetchPlaceShorts(placeKey: string, excludeVideoId: string | null): Promise<PlaceShort[]> {
  const query = excludeVideoId ? `?${new URLSearchParams({ excludeVideoId }).toString()}` : "";
  return requestJson<PlaceShort[]>({
    method: "GET",
    path: `/api/places/${encodeURIComponent(placeKey)}/shorts${query}`,
  });
}

/** 장소 키 여러 개의 쇼츠 수를 한 번에 (영상 중복 제외, 없는 키는 0) */
export function fetchPlaceShortCounts(placeKeys: string[]): Promise<Record<string, number>> {
  const query = new URLSearchParams(placeKeys.map((placeKey) => ["placeKeys", placeKey]));
  return requestJson<Record<string, number>>({
    method: "GET",
    path: `/api/places/shorts-counts?${query.toString()}`,
  });
}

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

/** 분석 대기 중 보여줄 서울 소식 카드 (행사 먼저, 가볼 만한 곳 뒤) */
export function fetchSeoulCards(uiLanguage: UiLanguage): Promise<SeoulCard[]> {
  const query = new URLSearchParams({ language: uiLanguage });
  return requestJson<SeoulCard[]>({
    method: "GET",
    path: `/api/seoul-cards?${query.toString()}`,
  });
}

/** 주변 장소 1곳의 추가 정보 */
export function fetchNearbyDetail(placeId: string, uiLanguage: UiLanguage): Promise<NearbyDetail> {
  const query = new URLSearchParams({ placeId, language: uiLanguage });
  return requestJson({ method: "GET", path: `/api/places/nearby-detail?${query.toString()}` });
}

/** 공식 장소의 지금 영업 상태 */
export function fetchOpenStatus(contentId: string): Promise<OpenStatusResponse> {
  const query = new URLSearchParams({ contentId });
  return requestJson({ method: "GET", path: `/api/places/open-status?${query.toString()}` });
}

/** 좌표 근처의 지금 상황: 혼잡도, 날씨, 대기질, 행사 */
export function fetchCityNow(latitude: number, longitude: number): Promise<CityNow> {
  return requestJson({ method: "GET", path: `/api/places/city-now?${toPointQuery(latitude, longitude)}` });
}

/** 지금 상황 카드별 AI 안내 (모델이 느리거나 값이 없으면 모두 null) */
export function fetchCityNowGuide(latitude: number, longitude: number, uiLanguage: UiLanguage): Promise<NowGuide> {
  return requestJson({ method: "GET", path: `/api/places/city-now-guide?${toPointQuery(latitude, longitude)}&language=${uiLanguage}` });
}

/** 좌표 주변 교통: 지하철·버스 도착, 주차장, 따릉이 */
export function fetchTransit(latitude: number, longitude: number, uiLanguage: UiLanguage): Promise<Transit> {
  return requestJson({ method: "GET", path: `/api/places/transit?${toPointQuery(latitude, longitude)}&language=${uiLanguage}` });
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

// ───── MCP 서버 (외부 에이전트 안내 화면) ─────

// 엔진 MCP 서버 주소 (next.config 의 /mcp 프록시, 백엔드 McpServerController)
export const MCP_ENDPOINT_PATH = "/mcp";

interface McpToolListAnswer {
  result?: { tools?: McpToolInfo[] };
}

/** MCP 서버의 도구 목록 (JSON-RPC tools/list, 토큰이 필요한 서버면 401 오류) */
export async function fetchMcpToolList(): Promise<McpToolInfo[]> {
  const answer = await requestJson<McpToolListAnswer>({
    method: "POST",
    path: MCP_ENDPOINT_PATH,
    requestBody: { jsonrpc: "2.0", id: 1, method: "tools/list" },
  });
  return answer.result?.tools ?? [];
}
