import type { UiLanguage } from "@/api/seoulitApiTypes";
import { mcpMessagesJapanese, mcpMessagesSimplifiedChinese, mcpMessagesTraditionalChinese } from "./mcpMessagesAsia.ts";
import { mcpMessagesFrench, mcpMessagesGerman, mcpMessagesRussian, mcpMessagesSpanish } from "./mcpMessagesEurope.ts";

// 서울릿 데이터 MCP 서버에서 여행자 화면이 쓰는 도구 (백엔드 VisitSeoulMcpClient 의 도구 이름 그대로)
export type SeoulitDataToolName =
  | "match_place"
  | "get_place"
  | "get_official_info"
  | "search_places"
  | "find_facilities"
  | "get_city_now"
  | "get_transit";

export type McpFlowStepId = "extract" | "match" | "connect";

/** MCP 활용 문구: 홈 흐름 구역, 결과 화면 도구 표시·호출 과정, 외부 에이전트 안내 화면 */
export interface McpMessages {
  // 홈 구역
  homeEyebrow: string;
  homeTitle: string;
  homeLead: string;
  homeSteps: Record<McpFlowStepId, { title: string; description: string }>;
  homeAiOnlyText: string;
  homeNearbyText: string;
  homeGuideLink: string;
  // 결과 화면: 작은 도구 표시, 펼치는 호출 과정
  toolMarkLabel: string;
  trailTitle: string;
  formatTrailToolCount: (toolCount: number) => string;
  serverName: string;
  trailNote: string;
  toolPurposes: Record<SeoulitDataToolName, string>;
  officialInfoLoadedText: string;
  // 외부 에이전트 안내 화면
  guideEyebrow: string;
  guideTitle: string;
  guideLead: string;
  endpointTitle: string;
  endpointHint: string;
  copyAddressLabel: string;
  copyLabel: string;
  copiedLabel: string;
  toolListTitle: string;
  formatToolCount: (toolCount: number) => string;
  inputShapeLabel: string;
  examplesTitle: string;
  listExampleLabel: string;
  callExampleLabel: string;
  curlExampleLabel: string;
  loadingText: string;
  tokenRequiredText: string;
  loadFailedText: string;
  internalToolsTitle: string;
  internalToolsLead: string;
  footerLinkLabel: string;
}

const korean: McpMessages = {
  homeEyebrow: "MCP로 확인해요",
  homeTitle: "영상 하나에서 장소를 찾고, 공식 데이터와 MCP로 대조해요",
  homeLead: "AI가 읽은 이름을 그대로 믿지 않아요. 서울릿 데이터 MCP 서버의 도구로 서울관광재단 공식 데이터와 맞춰 보고, 맞은 곳만 공식 정보와 이어요.",
  homeSteps: {
    extract: { title: "AI 추출", description: "영상 글과 썸네일에서 장소 이름을 뽑아요" },
    match: { title: "MCP 대조", description: "장소마다 도구를 불러 공식 데이터 후보를 찾고 확정해요" },
    connect: { title: "공식 정보 연결", description: "확정한 곳에 주소, 운영시간, 재단 안내를 붙여요" },
  },
  homeAiOnlyText: "도구 없이 AI만",
  homeNearbyText: "결과 화면의 주변 구역도 같은 MCP 서버의 도구에서 와요",
  homeGuideLink: "다른 AI 에이전트에서 서울릿 쓰기",
  toolMarkLabel: "MCP 도구",
  trailTitle: "MCP 확인 과정",
  formatTrailToolCount: (toolCount) => `도구 ${toolCount}개`,
  serverName: "서울릿 데이터 MCP",
  trailNote: "이 장소의 값이 나온 도구를 처리 순서대로 보여 줘요. 저장해 둔 값을 쓴 경우에는 이번에 다시 부르지 않았을 수 있어요.",
  toolPurposes: {
    match_place: "공식 데이터에서 같은 장소를 찾고 확정",
    get_place: "공식 장소 정보 (주소, 운영시간, 가까운 역)",
    get_official_info: "서울관광재단 공식 안내 (소개, 사진, 안내 페이지)",
    search_places: "주변 장소, 맛집, 행사, 프로그램",
    find_facilities: "주변 역, 정류장, 화장실, 관광안내소",
    get_city_now: "지금 혼잡도, 날씨, 대기질",
    get_transit: "지하철·버스 도착, 주차장, 따릉이",
  },
  officialInfoLoadedText: "재단 안내를 불러왔어요",
  guideEyebrow: "MCP 서버",
  guideTitle: "다른 AI 에이전트에서 서울릿 쓰기",
  guideLead: "재단 챗봇이나 다른 AI 에이전트가 서울릿을 MCP 도구로 붙일 수 있어요. 아래 주소에 JSON-RPC 2.0으로 요청해요.",
  endpointTitle: "주소",
  endpointHint: "POST 요청 하나로 도구 목록을 받고 도구를 불러요.",
  copyAddressLabel: "주소 복사",
  copyLabel: "복사",
  copiedLabel: "복사됨",
  toolListTitle: "도구 목록",
  formatToolCount: (toolCount) => `서버가 알려 준 도구 ${toolCount}개`,
  inputShapeLabel: "입력 형태",
  examplesTitle: "복사용 호출 예시",
  listExampleLabel: "도구 목록 받기 (tools/list)",
  callExampleLabel: "도구 부르기 (tools/call)",
  curlExampleLabel: "터미널에서 바로 보내기",
  loadingText: "도구 목록을 불러오는 중이에요",
  tokenRequiredText: "이 서버는 접근 토큰이 필요해요. 서울릿 운영자에게 받은 토큰을 Authorization: Bearer 헤더에 넣어 주세요.",
  loadFailedText: "지금은 도구 목록을 불러오지 못했어요. 주소와 예시는 그대로 쓸 수 있어요.",
  internalToolsTitle: "서울릿이 안에서 부르는 MCP 도구",
  internalToolsLead: "결과 화면의 값은 서울릿 데이터 MCP 서버의 아래 도구에서 와요.",
  footerLinkLabel: "AI 에이전트용 MCP",
};

const english: McpMessages = {
  homeEyebrow: "Checked through MCP",
  homeTitle: "Find places in one video, then check them against official data through MCP",
  homeLead: "We don't take the names the AI reads at face value. Tools on the SEOULIT data MCP server match each one with Seoul Tourism Organization data, and only matches get official details.",
  homeSteps: {
    extract: { title: "AI extraction", description: "Reads place names from the video text and thumbnail" },
    match: { title: "MCP matching", description: "Calls a tool for each place to find and confirm the official entry" },
    connect: { title: "Official details", description: "Adds address, opening hours and foundation info to confirmed places" },
  },
  homeAiOnlyText: "AI only, no tools",
  homeNearbyText: "The nearby sections on the result screen come from tools on the same MCP server",
  homeGuideLink: "Use SEOULIT from another AI agent",
  toolMarkLabel: "MCP tool",
  trailTitle: "MCP check trail",
  formatTrailToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "tool" : "tools"}`,
  serverName: "SEOULIT data MCP",
  trailNote: "The tools these values come from, in processing order. If a saved copy was used, the tool may not have been called again this time.",
  toolPurposes: {
    match_place: "Finds and confirms the same place in official data",
    get_place: "Official place details (address, hours, nearby stations)",
    get_official_info: "Seoul Tourism Organization info (intro, photos, official page)",
    search_places: "Nearby spots, food, events and programs",
    find_facilities: "Nearby stations, stops, toilets and tourist information",
    get_city_now: "Current crowd level, weather and air quality",
    get_transit: "Subway and bus arrivals, parking and bike stations",
  },
  officialInfoLoadedText: "Foundation info loaded",
  guideEyebrow: "MCP server",
  guideTitle: "Use SEOULIT from another AI agent",
  guideLead: "The foundation chatbot or any AI agent can add SEOULIT as an MCP tool. Send JSON-RPC 2.0 requests to the address below.",
  endpointTitle: "Address",
  endpointHint: "One POST request lists the tools or calls one.",
  copyAddressLabel: "Copy address",
  copyLabel: "Copy",
  copiedLabel: "Copied",
  toolListTitle: "Tools",
  formatToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "tool" : "tools"} reported by the server`,
  inputShapeLabel: "Input shape",
  examplesTitle: "Request examples to copy",
  listExampleLabel: "List tools (tools/list)",
  callExampleLabel: "Call a tool (tools/call)",
  curlExampleLabel: "Send from a terminal",
  loadingText: "Loading the tool list",
  tokenRequiredText: "This server needs an access token. Put the token from the SEOULIT operator in an Authorization: Bearer header.",
  loadFailedText: "We couldn't load the tool list right now. The address and examples still work.",
  internalToolsTitle: "MCP tools SEOULIT calls inside",
  internalToolsLead: "Values on the result screen come from these tools on the SEOULIT data MCP server.",
  footerLinkLabel: "MCP for AI agents",
};

export const mcpMessagesByLanguage: Record<UiLanguage, McpMessages> = {
  ko: korean,
  en: english,
  ja: mcpMessagesJapanese,
  "zh-CN": mcpMessagesSimplifiedChinese,
  "zh-TW": mcpMessagesTraditionalChinese,
  es: mcpMessagesSpanish,
  fr: mcpMessagesFrench,
  de: mcpMessagesGerman,
  ru: mcpMessagesRussian,
};

/** 화면 언어 > MCP 문구 */
export function getMcpMessages(uiLanguage: UiLanguage): McpMessages {
  return mcpMessagesByLanguage[uiLanguage];
}
