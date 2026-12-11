/**
 * 모의 모드 전용: 분석 결과에 합치는 타임라인 응답 (화면 이미지 없음)
 */
import type { AnalysisResponse } from "../seoulitApiTypes";

const MOCK_NEW_PLACE_ID = 35;

/** 첫 분석 응답 + 영상에서 새로 찾은 장소 1곳 + 타임라인 */
export function buildMockTimelineResponse(
  analysis: AnalysisResponse,
): AnalysisResponse {
  const isKorean = analysis.uiLanguage === "ko";
  const scene = (
    startSeconds: number,
    endSeconds: number,
    summaries: [string, string],
    placeMentionIds: number[],
  ) => ({
    startSeconds,
    endSeconds,
    speechText: "then we walked over for coffee",
    seenSummary: summaries[isKorean ? 0 : 1],
    visibleTexts: [],
    placeMentionIds,
    thumbnailBase64: null,
  });
  return {
    ...analysis,
    places: [
      ...analysis.places,
      {
        placeMentionId: MOCK_NEW_PLACE_ID,
        nameOriginal: "오월의 종",
        displayName: isKorean ? "오월의 종" : "Oworui Jong",
        category: "restaurant",
        evidence: "오월의 종",
        confidence: "mid",
        matchStatus: "UNVERIFIED",
        official: null,
        realtime: null,
        realtimeUnavailableReason: "NOT_MATCHED",
      },
    ],
    timeline: {
      durationSeconds: 36,
      segments: [
        scene(0, 9, ["한옥 골목의 카페 앞", "A cafe front in a hanok alley"], [31]),
        scene(9, 20, ["궁궐 문을 지나는 모습", "Walking through a palace gate"], [32]),
        scene(20, 28, ["시장 먹거리 가판", "Food stalls in a market"], [33]),
        scene(28, 36, ["빵집 간판", "A bakery sign"], [MOCK_NEW_PLACE_ID]),
      ],
      places: [
        { placeMentionId: 31, appearances: [{ startSeconds: 0, endSeconds: 9 }], isFoundInVideo: false },
        { placeMentionId: 32, appearances: [{ startSeconds: 9, endSeconds: 20 }], isFoundInVideo: false },
        { placeMentionId: 33, appearances: [{ startSeconds: 20, endSeconds: 28 }], isFoundInVideo: false },
        { placeMentionId: MOCK_NEW_PLACE_ID, appearances: [{ startSeconds: 28, endSeconds: 36 }], isFoundInVideo: true },
      ],
    },
  };
}
