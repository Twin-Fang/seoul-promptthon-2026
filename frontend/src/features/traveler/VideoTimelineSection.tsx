"use client";

import { useImperativeHandle, useRef, type Ref } from "react";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { findActiveSegmentIndex } from "@/core/timelineMath";
import { toTimelineTrackData } from "@/core/videoTimelineData";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { SectionHeading } from "@/design/components/SectionHeading";
import { TimelineNowShowing } from "@/features/timeline/TimelineNowShowing";
import { TimelineTrack } from "@/features/timeline/TimelineTrack";
import { TimelineVideoPlayer } from "@/features/timeline/TimelineVideoPlayer";
import { useYouTubePlayback } from "@/features/timeline/useYouTubePlayback";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { EstimatedTimelineProgress } from "./EstimatedTimelineProgress";
import type { VideoTimelineStatus } from "./useVideoTimeline";

// 장소 카드의 시각 칩이 부르는 영상 이동
export interface VideoPlayback {
  seekTo: (seconds: number) => void;
}

interface VideoTimelineSectionProps {
  analysis: AnalysisResponse;
  // 분석 중·실패 상태 (타임라인이 있거나 읽기 전용이면 null)
  status: VideoTimelineStatus | null;
  messages: TravelerMessages;
  playbackRef: Ref<VideoPlayback>;
}

/** 결과 화면의 영상 타임라인: 플레이어 + (대기 단계 | 실패 안내 | 지금 장면) > 타임라인 판 */
export function VideoTimelineSection({
  analysis,
  status,
  messages,
  playbackRef,
}: VideoTimelineSectionProps) {
  const timelineMessages = getTimelineMessages(messages.uiLanguage);
  const sectionRef = useRef<HTMLElement>(null);
  const { iframeRef, currentSeconds, onPlayerLoaded, seekTo } =
    useYouTubePlayback();
  useImperativeHandle(
    playbackRef,
    () => ({
      seekTo: (seconds: number) => {
        sectionRef.current?.scrollIntoView({ block: "start" });
        seekTo(seconds);
      },
    }),
    [seekTo],
  );

  const trackData = toTimelineTrackData(analysis);
  const activeSegmentIndex = findActiveSegmentIndex(
    trackData?.segments ?? [],
    currentSeconds,
  );
  const activeSegment = trackData?.segments[activeSegmentIndex];

  return (
    <section ref={sectionRef} className="flex flex-col gap-5 pt-6">
      <SectionHeading size="heading" title={messages.videoTimeline.sectionTitle} />
      <div className="grid items-start gap-5 md:grid-cols-[20rem_1fr]">
        <TimelineVideoPlayer
          videoId={analysis.video.externalVideoId ?? ""}
          title={analysis.video.title ?? timelineMessages.videoPlayerTitle}
          iframeRef={iframeRef}
          onPlayerLoaded={onPlayerLoaded}
        />
        <div className="flex min-w-0 flex-col gap-4">
          {status?.isPending && (
            <EstimatedTimelineProgress messages={messages.videoTimeline} />
          )}
          {status !== null && status.errorCode !== null && (
            <InlineStatus
              tone="danger"
              action={
                <Button variant="outline" size="small" onClick={status.retry}>
                  {messages.retryLabel}
                </Button>
              }
            >
              {messages.videoTimeline.failedTitle} ·{" "}
              <span className="text-text-muted">
                {timelineMessages.errorTextByCode[status.errorCode] ??
                  timelineMessages.unknownErrorText}
              </span>
            </InlineStatus>
          )}
          <TimelineNowShowing
            messages={timelineMessages}
            segment={activeSegment}
            placesInSegment={
              trackData?.places.filter((place) =>
                activeSegment?.placeKeys.includes(place.placeKey),
              ) ?? []
            }
            isSummaryShown={analysis.uiLanguage === messages.uiLanguage}
          />
        </div>
      </div>
      {trackData !== null && (
        <TimelineTrack
          timeline={trackData}
          currentSeconds={currentSeconds}
          activeSegmentIndex={activeSegmentIndex}
          scenesLabel={timelineMessages.scenesLabel}
          onSeekRequested={seekTo}
        />
      )}
    </section>
  );
}
