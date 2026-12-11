"use client";

import { useRef, useState, type FormEvent } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { TimelineResponse } from "@/api/seoulitTimelineApiTypes";
import { createTimeline } from "@/api/seoulitApiClient";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { findActiveSegmentIndex } from "@/core/timelineMath";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Button } from "@/design/components/Button";
import { ErrorState } from "@/design/components/ErrorState";
import { SkeletonBlock } from "@/design/components/Skeleton";
import { TextInput } from "@/design/components/TextInput";
import { AppTopBar } from "@/features/shared/AppTopBar";
import { isYouTubeLink } from "@/features/traveler/isYouTubeLink";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { TimelineNowShowing } from "./TimelineNowShowing";
import { TimelinePlaceList } from "./TimelinePlaceList";
import { TimelineTrack } from "./TimelineTrack";
import { TimelineVideoPlayer } from "./TimelineVideoPlayer";
import { useYouTubePlayback } from "./useYouTubePlayback";

type TimelineState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; timeline: TimelineResponse; language: UiLanguage }
  | { kind: "failed"; errorCode: string };

/** 결과 화면: 왼쪽 영상, 오른쪽 지금 장면과 장소, 아래 타임라인 */
function TimelineResult({
  timeline,
  uiLanguage,
  resultLanguage,
}: {
  timeline: TimelineResponse;
  uiLanguage: UiLanguage;
  // 분석할 때의 언어 (장면 설명이 이 언어)
  resultLanguage: UiLanguage;
}) {
  const messages = getTimelineMessages(uiLanguage);
  const { iframeRef, currentSeconds, onPlayerLoaded, seekTo } =
    useYouTubePlayback();
  const activeSegmentIndex = findActiveSegmentIndex(
    timeline.segments,
    currentSeconds,
  );
  const activeSegment = timeline.segments[activeSegmentIndex];
  const placesInActiveSegment = timeline.places.filter(
    (place) => activeSegment?.placeKeys.includes(place.placeKey) ?? false,
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <TimelineVideoPlayer
          videoId={timeline.video.videoId}
          title={timeline.video.title || messages.pageTitle}
          iframeRef={iframeRef}
          onPlayerLoaded={onPlayerLoaded}
        />
        <div className="flex flex-col gap-6">
          <TimelineNowShowing
            messages={messages}
            segment={activeSegment}
            placesInSegment={placesInActiveSegment}
            isSummaryShown={resultLanguage === uiLanguage}
          />
          <TimelinePlaceList
            messages={messages}
            places={timeline.places}
            onSeekRequested={seekTo}
          />
        </div>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="label-caps text-text-muted">{messages.timelineHeading}</h2>
        <TimelineTrack
          timeline={{
            durationSeconds: timeline.video.durationSeconds,
            segments: timeline.segments,
            places: timeline.places,
          }}
          currentSeconds={currentSeconds}
          activeSegmentIndex={activeSegmentIndex}
          scenesLabel={messages.scenesLabel}
          onSeekRequested={seekTo}
        />
      </section>
    </div>
  );
}

/** 영상 타임라인 화면 (/timeline): 쇼츠 링크 입력 > 분석 > 결과 */
export function TimelinePage() {
  const [uiLanguage, setUiLanguage] = useUiLanguage();
  const messages = getTimelineMessages(uiLanguage);
  const travelerMessages = getTravelerMessages(uiLanguage);
  const [videoUrl, setVideoUrl] = useState("");
  const [isLinkInvalid, setIsLinkInvalid] = useState(false);
  const [timelineState, setTimelineState] = useState<TimelineState>({
    kind: "idle",
  });
  // 오래된 요청의 응답이 새 요청 결과를 덮지 않게 요청 번호로 구분
  const latestRequestNumberRef = useRef(0);

  const requestTimeline = async () => {
    const requestNumber = ++latestRequestNumberRef.current;
    setTimelineState({ kind: "loading" });
    try {
      const timeline = await createTimeline({ url: videoUrl.trim(), uiLanguage });
      if (requestNumber === latestRequestNumberRef.current) {
        setTimelineState({ kind: "done", timeline, language: uiLanguage });
      }
    } catch (caughtError) {
      if (requestNumber === latestRequestNumberRef.current) {
        setTimelineState({
          kind: "failed",
          errorCode: toSeoulitApiError(caughtError).code,
        });
      }
    }
  };

  const onFormSubmitted = (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (!isYouTubeLink(videoUrl.trim())) {
      setIsLinkInvalid(true);
      return;
    }
    setIsLinkInvalid(false);
    void requestTimeline();
  };

  const isLoading = timelineState.kind === "loading";

  return (
    <>
      <AppTopBar
        currentScreen="traveler"
        themeToggleLabel={travelerMessages.themeToggleLabel}
        travelerScreenLinkLabel={travelerMessages.travelerScreenLinkLabel}
        dashboardScreenLinkLabel={travelerMessages.dashboardScreenLinkLabel}
        dashboardScreenShortLabel={travelerMessages.dashboardScreenShortLabel}
        trailingContent={
          <Button
            variant="outline"
            size="small"
            className="sm:h-10 sm:px-5"
            onClick={() => setUiLanguage(uiLanguage === "en" ? "ko" : "en")}
          >
            {travelerMessages.languageToggleLabel}
          </Button>
        }
      />
      <main className="mx-auto flex w-full max-w-dashboard flex-col gap-8 px-4 py-8 sm:px-6">
        <header className="flex flex-col gap-2">
          <h1 className="font-display text-title font-bold text-text">
            {messages.pageTitle}
          </h1>
          <p className="text-base text-text-muted">{messages.pageLead}</p>
        </header>

        <form noValidate onSubmit={onFormSubmitted} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <TextInput
              id="timeline-video-url"
              type="text"
              inputMode="url"
              appearance="outlined"
              aria-invalid={isLinkInvalid}
              autoComplete="off"
              label={messages.urlInputLabel}
              isLabelHidden
              placeholder={messages.urlInputPlaceholder}
              value={videoUrl}
              disabled={isLoading}
              onChange={(changeEvent) => {
                setVideoUrl(changeEvent.target.value);
                setIsLinkInvalid(false);
              }}
            />
          </div>
          <Button type="submit" isLoading={isLoading}>
            {messages.analyzeButton}
          </Button>
        </form>
        {isLinkInvalid && (
          <p role="alert" className="-mt-4 text-sm text-accent-text">
            {messages.invalidLinkMessage}
          </p>
        )}

        {isLoading && (
          <div className="flex flex-col gap-2">
            <SkeletonBlock label={messages.loadingLabel} lineCount={4} />
            <p className="text-sm text-text-muted">{messages.loadingHint}</p>
          </div>
        )}
        {timelineState.kind === "failed" && (
          <ErrorState
            title={messages.errorTitle}
            message={
              messages.errorTextByCode[timelineState.errorCode] ??
              messages.unknownErrorText
            }
            retryLabel={messages.retryButton}
            onRetryRequested={() => void requestTimeline()}
          />
        )}
        {timelineState.kind === "done" && (
          <TimelineResult
            key={timelineState.timeline.video.videoId}
            timeline={timelineState.timeline}
            uiLanguage={uiLanguage}
            resultLanguage={timelineState.language}
          />
        )}
      </main>
    </>
  );
}
