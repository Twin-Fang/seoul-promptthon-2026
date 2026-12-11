/** 영상 타임라인 API 형태 (POST /api/timeline, 분석 결과에 합친 timeline) */
import type {
  LocatedPlace, OfficialPlace, UiLanguage } from "./seoulitApiTypes";

export interface TimelineRequest {
  url: string;
  uiLanguage: UiLanguage;
}

export interface TimelineTimeRange {
  startSeconds: number;
  endSeconds: number;
}

export interface TimelineSegment {
  startSeconds: number;
  endSeconds: number;
  speechText: string;
  seenSummary: string;
  visibleTexts: string[];
  placeKeys: string[];
  // 대표 화면 JPEG (base64)
  thumbnailBase64: string;
}

export interface TimelinePlace {
  placeKey: string;
  nameOriginal: string;
  displayName: string;
  category: string;
  evidence: string;
  confidence: string;
  matchStatus: "MATCHED" | "UNVERIFIED";
  official: OfficialPlace | null;
  appearances: TimelineTimeRange[];
  locatedPlace?: LocatedPlace | null;
}

export interface TimelineResponse {
  video: {
    videoId: string;
    url: string;
    title: string;
    durationSeconds: number;
  };
  segments: TimelineSegment[];
  places: TimelinePlace[];
  elapsedMilliseconds: number;
}

// 분석 결과에 합친 타임라인: 장소 정보는 places(장소 카드)에 있고 placeMentionId 로 연결
export interface VideoTimeline {
  durationSeconds: number;
  segments: {
    startSeconds: number;
    endSeconds: number;
    speechText: string;
    seenSummary: string;
    visibleTexts: string[];
    placeMentionIds: number[];
    // 방금 분석한 응답에만 있음 (저장하지 않음)
    thumbnailBase64: string | null;
    // 저장소에 둔 캡처 경로 (/api/scene-images/..), 예전 결과·저장소 미설정은 없음
    imageUrl?: string | null;
  }[];
  places: {
    placeMentionId: number;
    appearances: TimelineTimeRange[];
    // 첫 분석에는 없고 영상에서 새로 찾은 장소
    isFoundInVideo: boolean;
  }[];
}
