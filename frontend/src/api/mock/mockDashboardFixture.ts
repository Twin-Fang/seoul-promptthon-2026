/**
 * 모의 모드 전용 고정 응답: 주간 리포트, 엔진 상태 (실제 모드에서는 불러오지 않음)
 */
import type { EngineStatus, WeeklyReport } from "../seoulitApiTypes";

export const mockWeeklyReport: WeeklyReport = {
  weekStart: "2026-11-23",
  weekEnd: "2026-11-29",
  videoCounts: {
    total: 14,
    collected: 0,
    sample: 12,
    submitted: 2,
    byLanguage: { en: 8, ja: 4, zh: 2 },
  },
  foundationDataStatus: {
    lastSyncedAt: "2026-11-23T10:02:33+09:00",
    lastRunStatus: "partial",
    totalFetchedCount: 22168,
    pendingFailureCount: 17,
  },
  interestScoreFormula:
    "ln(1+조회수) + 0.5·ln(1+좋아요) + 0.5·ln(1+댓글) + 3.0 (여행자 제출)",
  topPlaces: [
    {
      rank: 1,
      placeKey: "official:031927",
      displayName: "감꽃당",
      category: "restaurant",
      interestScore: 27.4,
      videoCount: 3,
      submittedCount: 1,
      languageShare: { en: 0.67, ja: 0.33 },
      isInVisitSeoul: true,
      missingLanguages: ["es", "fr", "de"],
      evidenceVideos: [
        { placeMentionId: 31, videoTitle: "Hidden hanok cafes", videoUrl: "https://www.youtube.com/shorts/abc123", channelTitle: "seoul.vibes", evidence: "익선동 감꽃당 에그타르트", source: "SUBMITTED", viewCount: 120000, isMarkedMismatch: false, analyzedAt: "2026-11-25T15:10:00+09:00" },
        { placeMentionId: 41, videoTitle: "ソウル韓屋カフェ巡り", videoUrl: null, channelTitle: "seoul_trip_jp", evidence: "益善洞のカムコッタン", source: "SAMPLE", viewCount: 48000, isMarkedMismatch: false, analyzedAt: "2026-11-25T15:10:00+09:00" },
      ],
    },
    {
      rank: 2,
      placeKey: "name:seoulsbestsaltbread",
      displayName: "Seoul's best salt bread",
      category: "restaurant",
      interestScore: 11.2,
      videoCount: 1,
      submittedCount: 0,
      languageShare: { en: 1 },
      isInVisitSeoul: false,
      missingLanguages: [],
      evidenceVideos: [
        { placeMentionId: 32, videoTitle: "Seongsu bakery run", videoUrl: null, channelTitle: "breadhunter", evidence: "best salt bread in Seongsu", source: "COLLECTED", viewCount: 9100, isMarkedMismatch: false, analyzedAt: "2026-11-25T15:10:00+09:00" },
      ],
    },
  ],
  missingFromVisitSeoul: [
    { placeKey: "name:seoulsbestsaltbread", displayName: "Seoul's best salt bread", interestScore: 11.2, videoCount: 1 },
  ],
  languageGaps: [
    { placeKey: "official:031927", displayName: "감꽃당", interestScore: 27.4, missingLanguages: ["es", "fr", "de"] },
  ],
  mismatchMarkedPlaces: [],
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
