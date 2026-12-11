/** 영상 타임라인 API 형태 (POST /api/timeline) */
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
