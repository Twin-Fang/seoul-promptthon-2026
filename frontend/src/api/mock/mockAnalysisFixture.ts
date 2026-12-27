/**
 * 모의 모드 전용 고정 응답: 영상 분석, 코스 (실제 모드에서는 불러오지 않음)
 */
import type {
  AnalysisResponse,
  AnalyzedPlace,
  RouteResponse,
} from "../seoulitApiTypes";

const mockMatchedPlaces: AnalyzedPlace[] = [
  {
    placeMentionId: 31,
    nameOriginal: "감꽃당",
    displayName: "Gamkkotdang",
    category: "restaurant",
    evidence: "익선동 감꽃당 에그타르트",
    confidence: "high",
    matchStatus: "MATCHED",
    verifiedSources: ["visitSeoul", "tourApi"],
    official: {
      contentId: "ENP031927",
      baseId: "031927",
      title: "Gamkkotdang",
      summary: "An Ikseon-dong hanok cafe known for egg tarts.",
      address: "38, Donhwamun-ro 11da-gil, Jongno-gu, Seoul",
      subwayInfo: "Subway Line 1/ 3/ 5  Jongno 3-ga Station  Exit 4 ,    209m",
      operatingHours: "Daily 10:30 KST - 22:00 KST",
      latitude: 37.5737976,
      longitude: 126.9900835,
      availableLanguages: ["ko", "en", "ja", "zh-CN", "zh-TW", "ru"],
      missingLanguages: ["es", "fr", "de"],
      sourceFetchedAt: "2026-08-17T05:03:06+09:00",
    },
    realtime: {
      areaName: "종로·청계 관광특구",
      distanceMeters: 420,
      congestionLevel: "붐빔",
      congestionMessage: "사람이 몰려 있어 이동이 불편할 수 있어요.",
      measuredAt: "2026-11-25T15:10:00+09:00",
      temperatureCelsius: 4.0,
      precipitationMessage: "비 또는 눈 소식이 없어요.",
      forecasts: [
        { time: "2026-11-25T16:00:00+09:00", congestionLevel: "약간 붐빔" },
        { time: "2026-11-25T17:00:00+09:00", congestionLevel: "보통" },
        { time: "2026-11-25T18:00:00+09:00", congestionLevel: "보통" },
      ],
    },
    realtimeUnavailableReason: null,
  },
  {
    placeMentionId: 32,
    nameOriginal: "Gyeongbokgung",
    displayName: "Gyeongbokgung Palace",
    category: "attraction",
    evidence: "then walked to Gyeongbokgung in hanbok",
    confidence: "high",
    matchStatus: "MATCHED",
    verifiedSources: ["visitSeoul", "tourApi"],
    official: {
      contentId: "ENP000123",
      baseId: "000123",
      title: "Gyeongbokgung Palace",
      summary: "The main royal palace of the Joseon dynasty.",
      address: "161, Sajik-ro, Jongno-gu, Seoul",
      subwayInfo: "Subway Line 3  Gyeongbokgung Station  Exit 5",
      operatingHours: "09:00 KST - 17:00 KST (closed Tuesdays)",
      latitude: 37.579617,
      longitude: 126.977041,
      availableLanguages: ["ko", "en", "ja", "zh-CN", "zh-TW", "ru", "es", "fr", "de"],
      missingLanguages: [],
      sourceFetchedAt: "2026-08-17T05:03:06+09:00",
    },
    realtime: null,
    realtimeUnavailableReason: "KEY_NOT_CONFIGURED",
    // 대조 후보 (결과 화면 MCP 확인 과정의 판정 과정 확인용)
    matchCandidates: [
      { contentId: "ENP000123", title: "Gyeongbokgung Palace", address: "161, Sajik-ro, Jongno-gu, Seoul", source: "BOTH", similarity: 0.93, isChosen: true },
      { contentId: "ENP000456", title: "National Palace Museum of Korea", address: "12, Hyoja-ro, Jongno-gu, Seoul", source: "VECTOR", similarity: 0.71, isChosen: false },
    ],
  },
  {
    placeMentionId: 33,
    nameOriginal: "Gwangjang Market",
    displayName: "Gwangjang Market",
    category: "market",
    evidence: "ended with bindaetteok at Gwangjang Market",
    confidence: "medium",
    matchStatus: "MATCHED",
    verifiedSources: ["visitSeoul"],
    official: {
      contentId: "ENP000456",
      baseId: "000456",
      title: "Gwangjang Market",
      summary: null,
      address: "88, Changgyeonggung-ro, Jongno-gu, Seoul",
      subwayInfo: "Subway Line 1  Jongno 5-ga Station  Exit 8",
      operatingHours: null,
      latitude: 37.570028,
      longitude: 126.999306,
      availableLanguages: ["ko", "en", "ja"],
      missingLanguages: ["zh-CN", "zh-TW", "ru", "es", "fr", "de"],
      sourceFetchedAt: "2026-08-17T05:03:06+09:00",
    },
    realtime: null,
    realtimeUnavailableReason: "OUT_OF_COVERAGE",
  },
];

const mockUnverifiedPlace: AnalyzedPlace = {
  placeMentionId: 34,
  nameOriginal: "Seoul's best salt bread",
  displayName: "Seoul's best salt bread",
  category: "restaurant",
  evidence: "best salt bread in Seongsu",
  confidence: "low",
  matchStatus: "UNVERIFIED",
  // 공식 데이터 대조 (match_place) 를 거쳤지만 확인한 출처 없음
  verifiedSources: [],
  official: null,
  realtime: null,
  realtimeUnavailableReason: "NOT_MATCHED",
};

/** 캡션에 지시형 문구가 있으면 경고 켜진 응답 */
export function buildMockAnalysisResponse(
  hasInstructionLikeText: boolean,
  hasVideoUrl: boolean,
): AnalysisResponse {
  return {
    analysisId: 12,
    status: "SUCCEEDED",
    video: hasVideoUrl
      ? {
          platform: "YOUTUBE",
          // 임베드 되는 공개 영상 (Blender Big Buck Bunny)
          externalVideoId: "aqz-KE-bpKQ",
          url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
          title: "Hidden hanok cafes in Seoul",
          channelTitle: "seoul.vibes",
          thumbnailUrl: null,
          hasFullMetadata: false,
        }
      : {
          platform: "INSTAGRAM_CAPTION",
          externalVideoId: null,
          url: null,
          title: null,
          channelTitle: null,
          thumbnailUrl: null,
          hasFullMetadata: false,
        },
    hasSuspiciousInstruction: hasInstructionLikeText,
    shareId: "mockShare0000001",
    elapsedMilliseconds: 9120,
    places: hasInstructionLikeText
      ? [mockMatchedPlaces[0]]
      : [...mockMatchedPlaces, mockUnverifiedPlace],
    pipelineSteps: [
      { step: "S1", label: "Collect video text", durationMilliseconds: 310, callCount: 1, resultCount: 1, inputTokens: null, outputTokens: null, isSuccess: true },
      { step: "S2", label: "Extract places (Claude, no tools)", durationMilliseconds: 3200, callCount: 1, resultCount: 4, inputTokens: 820, outputTokens: 190, isSuccess: true },
      { step: "S3", label: "Search Visit Seoul MCP", durationMilliseconds: 1480, callCount: 7, resultCount: 12, inputTokens: null, outputTokens: null, isSuccess: true },
      { step: "S4", label: "Judge matches (Claude, no tools)", durationMilliseconds: 2900, callCount: 1, resultCount: 3, inputTokens: 1640, outputTokens: 120, isSuccess: true },
      { step: "S5", label: "Fetch official detail", durationMilliseconds: 890, callCount: 3, resultCount: 3, inputTokens: null, outputTokens: null, isSuccess: true },
      { step: "S6", label: "Attach realtime city data", durationMilliseconds: 340, callCount: 1, resultCount: 1, inputTokens: null, outputTokens: null, isSuccess: true },
    ],
  };
}

export const mockRouteResponse: RouteResponse = {
  stops: [
    { order: 1, placeMentionId: 31, displayName: "Gamkkotdang", latitude: 37.5737976, longitude: 126.9900835, distanceFromPreviousMeters: 0, suggestedVisitTime: "2026-11-25T17:00:00+09:00", suggestedCongestionLevel: "보통" },
    { order: 2, placeMentionId: 33, displayName: "Gwangjang Market", latitude: 37.570028, longitude: 126.999306, distanceFromPreviousMeters: 910, suggestedVisitTime: null, suggestedCongestionLevel: null },
    { order: 3, placeMentionId: 32, displayName: "Gyeongbokgung Palace", latitude: 37.579617, longitude: 126.977041, distanceFromPreviousMeters: 2230, suggestedVisitTime: null, suggestedCongestionLevel: null },
  ],
  totalDistanceMeters: 3140,
};
