import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import type { VideoTimeline } from "@/api/seoulitTimelineApiTypes";
import { toSceneImageSource } from "@/core/toSceneImageSource";

/** 장소가 영상에 처음 나온 순간 (타임라인이 없으면 시각·장면은 null) */
export interface PlaceMoment {
  startSeconds: number | null;
  seenSummary: string | null;
  // 간판·자막 등 화면에서 읽은 글자
  visibleTexts: string[];
  speechText: string | null;
  imageSource: string | null;
  evidence: string | null;
}

export function toPlaceMoment(place: AnalyzedPlace, timeline: VideoTimeline | null | undefined): PlaceMoment {
  const appearances = timeline?.places.find((item) => item.placeMentionId === place.placeMentionId)?.appearances;
  const startSeconds = appearances?.length ? Math.min(...appearances.map((item) => item.startSeconds)) : null;
  // 처음 나온 구간의 장면
  const segment = timeline?.segments.find((item) => item.placeMentionIds.includes(place.placeMentionId));
  return {
    startSeconds,
    seenSummary: segment?.seenSummary || null,
    visibleTexts: segment?.visibleTexts ?? [],
    speechText: segment?.speechText || null,
    imageSource: toSceneImageSource(segment),
    evidence: place.evidence,
  };
}
