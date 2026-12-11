/** 분석 결과의 타임라인 다루기: 새 응답 합치기, 보관용 이미지 제거, 타임라인 판이 그리는 형태로 변환 */
import type { AnalysisResponse } from "../api/seoulitApiTypes";
import type { TimelineTimeRange } from "../api/seoulitTimelineApiTypes";

// 타임라인 판·지금 장면이 그리는 형태 (/timeline 응답과 결과 화면 공용)
export interface TimelineTrackData {
  durationSeconds: number;
  segments: {
    startSeconds: number;
    endSeconds: number;
    speechText: string;
    seenSummary: string;
    visibleTexts: string[];
    placeKeys: string[];
    thumbnailBase64: string | null;
    imageUrl?: string | null;
  }[];
  places: {
    placeKey: string;
    displayName: string;
    matchStatus: "MATCHED" | "UNVERIFIED";
    appearances: TimelineTimeRange[];
  }[];
}

const toPlaceKey = (placeMentionId: number) => `mention-${placeMentionId}`;

/** 타임라인 응답 합치기: 기존 장소 카드는 그대로(저장하지 않는 위치 정보 유지), 새 카드만 뒤에 추가 */
export function mergeTimelineResponse(
  currentAnalysis: AnalysisResponse,
  timelineResponse: AnalysisResponse,
): AnalysisResponse {
  const knownIds = new Set(
    currentAnalysis.places.map((place) => place.placeMentionId),
  );
  return {
    ...currentAnalysis,
    status: timelineResponse.status,
    places: [
      ...currentAnalysis.places,
      ...timelineResponse.places.filter(
        (place) => !knownIds.has(place.placeMentionId),
      ),
    ],
    timeline: timelineResponse.timeline,
  };
}

/** 세션 보관용: 장면 이미지 제거 (저장 용량 초과 방지) */
export function withoutTimelineImages(
  analysis: AnalysisResponse,
): AnalysisResponse {
  if (!analysis.timeline) {
    return analysis;
  }
  return {
    ...analysis,
    timeline: {
      ...analysis.timeline,
      segments: analysis.timeline.segments.map((segment) => ({
        ...segment,
        thumbnailBase64: null,
      })),
    },
  };
}

/** 분석 결과 > 타임라인 판 형태 (타임라인이 없으면 null) */
export function toTimelineTrackData(
  analysis: AnalysisResponse,
): TimelineTrackData | null {
  const timeline = analysis.timeline;
  if (!timeline) {
    return null;
  }
  const appearancesById = new Map(
    timeline.places.map((place) => [place.placeMentionId, place.appearances]),
  );
  return {
    durationSeconds: timeline.durationSeconds,
    segments: timeline.segments.map(({ placeMentionIds, ...segment }) => ({
      ...segment,
      placeKeys: placeMentionIds.map(toPlaceKey),
    })),
    places: analysis.places
      .filter((place) => appearancesById.has(place.placeMentionId))
      .map((place) => ({
        placeKey: toPlaceKey(place.placeMentionId),
        displayName: place.displayName,
        matchStatus: place.matchStatus,
        appearances: appearancesById.get(place.placeMentionId) ?? [],
      })),
  };
}
