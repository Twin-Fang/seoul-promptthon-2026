/**
 * 모의 모드 전용 고정 응답: 주간 리포트, 엔진 상태 (실제 모드에서는 불러오지 않음)
 */
import type { EngineStatus, TopPlace, WeeklyReport } from "../seoulitApiTypes";
import type { SavedPlaceStatistics } from "../seoulitSavedPlaceApiClient";

// 모의 장소 1곳: 근거 영상은 (채널, 조회수, 출처) 목록에서 만듦
// viewCount 가 null 이면 조회수를 모르는 영상, videoUrl 이 같으면 같은 영상
type MockEvidenceSeed = [channelTitle: string, viewCount: number | null, source: "SUBMITTED" | "COLLECTED", videoUrl?: string];

function buildMockTopPlace(
  rank: number,
  displayName: string,
  category: string,
  interestScore: number,
  videoCount: number,
  submittedCount: number,
  languageShare: Record<string, number>,
  isInVisitSeoul: boolean,
  missingLanguages: string[],
  evidenceSeeds: MockEvidenceSeed[],
): TopPlace {
  return {
    rank,
    placeKey: `mock:analysis-${rank}`,
    displayName,
    category,
    interestScore,
    videoCount,
    submittedCount,
    languageShare,
    isInVisitSeoul,
    missingLanguages,
    evidenceVideos: evidenceSeeds.map(([channelTitle, viewCount, source, videoUrl], seedOrder) => ({
      placeMentionId: rank * 10 + seedOrder,
      videoTitle: `${displayName} 방문기 ${seedOrder + 1}`,
      videoUrl: videoUrl ?? null,
      channelTitle,
      evidence: `${displayName} 앞에서 촬영한 장면`,
      source,
      viewCount,
      // 좋아요는 조회수의 3~4% (조회수를 모르면 모름)
      likeCount: viewCount === null ? null : Math.round(viewCount * (0.03 + seedOrder * 0.004)),
      isMarkedMismatch: false,
      analyzedAt: "2026-11-25T15:10:00+09:00",
    })),
  };
}

const mockTopPlaces: TopPlace[] = [
  buildMockTopPlace(1, "익선동 한옥거리", "attraction", 27.4, 24, 5, { en: 0.5, ja: 0.33, zh: 0.17 }, true, ["ru"], [["tartsandtrains", 4100000, "SUBMITTED", "https://www.youtube.com/shorts/mock-ikseon"], ["たびねこ韓国", 2600000, "COLLECTED", "https://www.youtube.com/shorts/mock-hanok-tour"], ["서울여행자", 1400000, "COLLECTED"]]),
  buildMockTopPlace(2, "감꽃당", "cafe", 25.8, 9, 2, { en: 0.45, ja: 0.33, zh: 0.22 }, true, ["ja", "es", "fr"], [["tartsandtrains", 3900000, "SUBMITTED", "https://www.youtube.com/shorts/mock-ikseon"], ["Mina in Seoul", 2800000, "COLLECTED", "https://www.youtube.com/shorts/mock-food-day"], ["小雨の旅", 1200000, "COLLECTED"]]),
  buildMockTopPlace(3, "달빛 소금빵 연구소", "cafe", 23.6, 7, 1, { en: 0.6, ja: 0.4 }, false, [], [["breadhunter", 4500000, "COLLECTED"], ["たびねこ韓国", 3100000, "COLLECTED"], ["서울여행자", 2200000, "COLLECTED"]]),
  buildMockTopPlace(4, "명동 길거리 음식", "street", 21.7, 9, 2, { en: 0.55, ja: 0.45 }, true, [], [["Mina in Seoul", 3800000, "COLLECTED", "https://www.youtube.com/shorts/mock-food-day"], ["서울여행자", 3200000, "COLLECTED"], ["tartsandtrains", 1800000, "SUBMITTED"]]),
  buildMockTopPlace(5, "북촌 한옥마을", "attraction", 20.4, 7, 1, { en: 0.6, ja: 0.3, zh: 0.1 }, true, ["ja", "zh", "ru"], [["たびねこ韓国", 3000000, "COLLECTED", "https://www.youtube.com/shorts/mock-bukchon"], ["小雨の旅", 2500000, "COLLECTED", "https://www.youtube.com/shorts/mock-hanok-tour"]]),
  buildMockTopPlace(6, "광장시장 순희네 빈대떡", "restaurant", 19.6, 6, 1, { ja: 0.5, en: 0.33, zh: 0.17 }, true, ["ja", "zh"], [["서울여행자", 2900000, "COLLECTED"], ["たびねこ韓国", 2100000, "COLLECTED"], ["Mina in Seoul", 1100000, "COLLECTED", "https://www.youtube.com/shorts/mock-food-day"]]),
  buildMockTopPlace(7, "망원 시장 호떡", "street", 17.9, 6, 0, { ja: 0.5, en: 0.5 }, false, [], [["小雨の旅", 2600000, "COLLECTED"], ["breadhunter", 2000000, "COLLECTED"]]),
  buildMockTopPlace(8, "홍대 걷고싶은거리", "attraction", 16.5, 8, 2, { en: 0.5, ja: 0.38, ms: 0.12 }, true, [], [["tartsandtrains", 2300000, "SUBMITTED"], ["서울여행자", 1900000, "COLLECTED"], ["Mina in Seoul", 1300000, "COLLECTED"]]),
  buildMockTopPlace(9, "성수 연방", "shopping", 15.1, 5, 1, { en: 0.6, zh: 0.4 }, true, ["ja", "zh", "ru"], [["breadhunter", 2000000, "COLLECTED"], ["小雨の旅", 1500000, "COLLECTED"]]),
  buildMockTopPlace(10, "연남 책방 골목", "shopping", 13.8, 5, 0, { ja: 0.6, en: 0.4 }, false, [], [["たびねこ韓国", 1800000, "COLLECTED"], ["Mina in Seoul", 1200000, "COLLECTED"]]),
  buildMockTopPlace(11, "경의선숲길", "nature", 12.2, 4, 1, { en: 1 }, true, ["ja", "zh", "ru"], [["서울여행자", 1600000, "COLLECTED"], ["tartsandtrains", 900000, "SUBMITTED"]]),
  buildMockTopPlace(12, "대림창고", "cafe", 10.9, 6, 0, { en: 1 }, true, ["ja"], [["breadhunter", 1300000, "COLLECTED"], ["Mina in Seoul", 700000, "COLLECTED"]]),
  // 오류 상황 확인용: 같은 장소가 이름만 달리 두 번 (상태가 서로 다름, 영상 하나는 같은 영상)
  buildMockTopPlace(13, "북촌한옥마을", "attraction", 9.8, 3, 0, { en: 0.7, ko: 0.3 }, false, [], [["Seoul Walks", 900000, "COLLECTED"], ["たびねこ韓国", 3000000, "COLLECTED", "https://www.youtube.com/shorts/mock-bukchon"]]),
  buildMockTopPlace(14, "별마당 도서관", "attraction", 9.1, 4, 0, { en: 0.5, ja: 0.5 }, true, ["ja"], [["Mina in Seoul", 800000, "COLLECTED"]]),
  buildMockTopPlace(15, "별마당도서관", "attraction", 8.2, 2, 0, { en: 1 }, false, [], [["tartsandtrains", 700000, "SUBMITTED"]]),
  buildMockTopPlace(16, "남대문시장", "shopping", 7.5, 8, 0, { ja: 0.5, en: 0.5 }, true, ["ja", "zh"], [["小雨の旅", null, "COLLECTED"], ["서울여행자", null, "COLLECTED"]]),
  buildMockTopPlace(17, "남대문 시장", "shopping", 6.4, 2, 0, { ja: 1 }, false, [], [["小雨の旅", null, "COLLECTED"]]),
];

export const mockWeeklyReport: WeeklyReport = {
  weekStart: "2026-11-23",
  weekEnd: "2026-11-29",
  videoCounts: {
    total: 282,
    collected: 196,
    submitted: 27,
    byLanguage: { en: 98, ja: 64, ko: 56, zh: 30, ms: 12, ru: 10, es: 8, OTHER: 4 },
  },
  foundationDataStatus: {
    lastSyncedAt: "2026-11-23T10:02:33+09:00",
    lastRunStatus: "partial",
    totalFetchedCount: 22168,
    pendingFailureCount: 17,
  },
  interestScoreFormula:
    "ln(1+조회수) + 0.5·ln(1+좋아요) + 0.5·ln(1+댓글) + 3.0 (여행자 제출)",
  topPlaces: mockTopPlaces,
  missingFromVisitSeoul: mockTopPlaces
    .filter((place) => !place.isInVisitSeoul)
    .map(({ placeKey, displayName, interestScore, videoCount }) => ({ placeKey, displayName, interestScore, videoCount })),
  languageGaps: mockTopPlaces
    .filter((place) => place.missingLanguages.length > 0)
    .map(({ placeKey, displayName, interestScore, missingLanguages }) => ({ placeKey, displayName, interestScore, missingLanguages })),
  mismatchMarkedPlaces: [],
  topThemes: [
    { theme: "야시장·길거리 음식", videoCount: 38 },
    { theme: "한옥·전통", videoCount: 31 },
    { theme: "소금빵·베이커리", videoCount: 24 },
    { theme: "호떡", videoCount: 19 },
    { theme: "에그타르트", videoCount: 14 },
    { theme: "책방·독립서점", videoCount: 11 },
    { theme: "한강 라면", videoCount: 9 },
  ],
  topFoods: [
    { name: "소금빵", videoCount: 24 },
    { name: "호떡", videoCount: 19 },
    { name: "빈대떡", videoCount: 15 },
    { name: "에그타르트", videoCount: 14 },
    { name: "떡볶이", videoCount: 12 },
  ],
};

export const mockEngineStatus: EngineStatus = {
  keys: {
    isLlmConfigured: true,
    isYoutubeConfigured: false,
    isSeoulOpenApiConfigured: false,
  },
  model: "claude-opus-5-5",
  analysisCount: 14,
  matchedPlaceCount: 21,
  extractedPlaceCount: 30,
  matchRate: 0.7,
  averageElapsedMilliseconds: 8900,
  suspiciousInstructionCount: 1,
  callsByTarget: [
    { target: "LLM", callCount: 28, averageDurationMilliseconds: 3100, failureCount: 0, inputTokens: 23000, outputTokens: 5200 },
    { target: "VISIT_SEOUL_MCP", callCount: 96, averageDurationMilliseconds: 420, failureCount: 2, inputTokens: null, outputTokens: null },
  ],
  recentCalls: [
    { createdAt: "2026-11-25T15:10:04+09:00", pipelineStep: "S3", target: "VISIT_SEOUL_MCP", operation: "search_contents", durationMilliseconds: 410, resultCount: 5, isSuccess: true },
    { createdAt: "2026-11-25T15:10:01+09:00", pipelineStep: "S2", target: "LLM", operation: "extract_places", durationMilliseconds: 3200, resultCount: 2, isSuccess: true },
  ],
};

export const mockSavedPlaceStatistics: SavedPlaceStatistics = {
  totalCount: 41,
  visitorCount: 17,
  placeCount: 9,
  categoryCounts: [
    { category: "ATTRACTION", count: 22 },
    { category: "RESTAURANT", count: 11 },
    { category: "EVENT", count: 8 },
  ],
  dailyCounts: [],
  topPlaces: [
    ["광장시장", "RESTAURANT", 11],
    ["익선동 한옥거리", "ATTRACTION", 9],
    ["북촌 한옥마을", "ATTRACTION", 7],
    ["감꽃당", "EVENT", 5],
    ["경의선숲길", "ATTRACTION", 4],
    ["남대문시장", "RESTAURANT", 3],
  ].map(([placeName, category, count]) => ({
    placeName: placeName as string,
    category: category as SavedPlaceStatistics["topPlaces"][number]["category"],
    count: count as number,
    lastSavedAt: "2026-12-10T12:00:00+09:00",
    videos: [],
  })),
};

// 엔진 MCP 서버 tools/list 결과 (백엔드 ExtractPlacesToolHandler, WeeklyTrendReportToolHandler 정의 그대로)
export const mockMcpTools = [
  {
    name: "extract_places_from_video",
    description: "Extract real Seoul places from a short-form video (YouTube link and/or pasted caption), verify each against the Seoul Tourism Organization official data, and attach crowd information. Provide url or caption_text (at least one).",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "YouTube video or Shorts link" },
        caption_text: { type: "string", description: "Caption text pasted from the video" },
        language: { type: "string", enum: ["en", "ko"], description: "Language of the place cards (default en)" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "weekly_trend_report",
    description: "Weekly report of Seoul places that foreign-language short-form videos are talking about: ranking by interest score, places not found in the official data by auto-matching, and popular places with missing language versions.",
    inputSchema: {
      type: "object",
      properties: {
        week_start: { type: "string", description: "Any date in the target week, YYYY-MM-DD (default: this week, Asia/Seoul)" },
      },
      additionalProperties: false,
    },
  },
];
