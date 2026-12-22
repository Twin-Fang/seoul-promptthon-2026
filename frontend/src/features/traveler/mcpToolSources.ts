import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { McpFlowStepId, SeoulitDataToolName } from "@/i18n/mcpMessages";
import type { ResultSectionId } from "./resultSectionIds";

/**
 * 장소 1곳의 값을 채운 데이터 서버 MCP 도구 (처리 순서)
 * 응답에는 도구 이름이 없어 값을 채우는 백엔드 경로로 정함:
 * - match_place: S3 장소 대조 (PlaceSearchService), verifiedSources 가 있는 결과만 (예전 저장 결과는 표시 안 함)
 * - get_place: S5 공식 상세, 공식 정보와 일치한 장소만
 * - get_official_info: 재단 공식 정보 조회 (OfficialInfoService), 불러온 뒤에만
 */
export function toPlaceMcpTools(
  place: AnalyzedPlace,
  hasFoundationInfo: boolean,
): SeoulitDataToolName[] {
  if (place.verifiedSources === undefined || place.verifiedSources === null) {
    return [];
  }
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const tools: SeoulitDataToolName[] = ["match_place"];
  if (isVerified) {
    tools.push("get_place");
  }
  if (isVerified && hasFoundationInfo) {
    tools.push("get_official_info");
  }
  return tools;
}

export interface SectionToolFacts {
  hasCityNow: boolean;
  hasLiveTransit: boolean;
  // 행사 카드의 출처: 주변 장소 검색, 지금 상황의 도시데이터 행사
  hasNearbyEvents: boolean;
  hasCityNowEvents: boolean;
}

/**
 * 결과 구역 > 그 구역 카드를 채운 도구 (백엔드 NearbyService, LiveInfoService 기준, 값이 없는 출처는 빼고)
 * 지금 상황이 분석 결과의 실시간 값만으로 그려진 경우는 도구를 알 수 없어 빈 목록
 */
export function toSectionMcpTools(facts: SectionToolFacts): Record<ResultSectionId, SeoulitDataToolName[]> {
  const eventTools: SeoulitDataToolName[] = [];
  if (facts.hasNearbyEvents) {
    eventTools.push("search_places");
  }
  if (facts.hasCityNowEvents) {
    eventTools.push("get_city_now");
  }
  return {
    now: facts.hasCityNow ? ["get_city_now"] : [],
    visit: ["search_places"],
    food: ["search_places"],
    events: eventTools,
    directions: facts.hasLiveTransit ? ["get_transit"] : [],
    safety: ["find_facilities"],
    programs: ["search_places"],
  };
}

// 홈 흐름 단계 > 그 단계에서 부르는 도구 (추출은 AI만, 대조는 S3, 공식 정보는 S5·재단 정보 조회)
export const MCP_FLOW_STEPS: Array<{ stepId: McpFlowStepId; toolNames: SeoulitDataToolName[] }> = [
  { stepId: "extract", toolNames: [] },
  { stepId: "match", toolNames: ["match_place"] },
  { stepId: "connect", toolNames: ["get_place", "get_official_info"] },
];

// 결과 화면 주변 구역을 채우는 도구 (NearbyService, LiveInfoService)
export const NEARBY_SECTION_TOOL_NAMES: SeoulitDataToolName[] = ["search_places", "find_facilities", "get_city_now", "get_transit"];

// 홈·안내 화면에 보여 줄 도구 순서 (장소 대조 > 공식 정보 > 주변 구역)
export const SEOULIT_DATA_TOOL_NAMES: SeoulitDataToolName[] = [
  "match_place",
  "get_place",
  "get_official_info",
  "search_places",
  "find_facilities",
  "get_city_now",
  "get_transit",
];

/** 복사용 JSON-RPC 요청: 도구 목록, 도구 부르기 (인자는 비워 둠) */
export function toMcpRequestExamples(toolName: string | null) {
  const listRequest = { jsonrpc: "2.0", id: 1, method: "tools/list" };
  const callRequest =
    toolName === null
      ? null
      : { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: toolName, arguments: {} } };
  return { listRequest, callRequest };
}

/** 터미널용 한 줄 요청 (주소, 토큰이 필요하면 헤더 자리 표시) */
export function toCurlExample(endpointUrl: string, isTokenRequired: boolean): string {
  const tokenHeader = isTokenRequired ? ` -H 'Authorization: Bearer <token>'` : "";
  return `curl -X POST '${endpointUrl}' -H 'Content-Type: application/json'${tokenHeader} -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;
}
