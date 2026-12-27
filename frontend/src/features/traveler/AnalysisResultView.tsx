import { useEffect } from "react";
import type { AnalysisResponse, UiLanguage } from "@/api/seoulitApiTypes";
import { MINIMUM_LOADING_MILLISECONDS } from "@/core/loadingPace";
import { useMinimumDuration } from "@/core/useMinimumDuration";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { ProfileSummary } from "@/features/profile/ProfileSummary";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { AnalysisLoading } from "./AnalysisLoading";
import { AnalysisResultCards } from "./AnalysisResultCards";
import { isYouTubeLink } from "./isYouTubeLink";
import { toCleanVideoTitle } from "./toCleanVideoTitle";
import { toFoundPlaceChips } from "./toFoundPlaceChips";
import { toTravelerErrorText } from "./toTravelerErrorText";
import type { AnalysisRunnerState, SubmittedInput } from "./useAnalysisRunner";
import { useSceneReveal } from "./useSceneReveal";
import { useSeoulCards } from "./useSeoulCards";
import { useTranslationRefresh } from "./useTranslationRefresh";
import { useVideoTimeline } from "./useVideoTimeline";
import { toWaitingStages } from "./waitingStages";

interface AnalysisResultViewProps {
  runnerState: AnalysisRunnerState;
  uiLanguage: UiLanguage;
  messages: TravelerMessages;
  onAnalysisRequested: (submittedInput: SubmittedInput) => void;
  // 머리줄의 메뉴 자리
  menuSlot: HTMLElement | null;
  onTimelineArrived: (shareId: string, response: AnalysisResponse) => void;
  // 뒤에서 끝난 번역이 담긴 결과를 다시 읽었을 때
  onTranslationRefreshed: (shareId: string, response: AnalysisResponse) => void;
  // 대기 화면이 떴는지 알림 (대기 중 머리줄은 로고 + 아이콘만)
  onWaitingChanged: (isWaiting: boolean) => void;
}

/** 장면 판독이 끝나거나 실패한 뒤에 결과 화면을 표시한다. */
export function AnalysisResultView({
  runnerState,
  uiLanguage,
  messages,
  onAnalysisRequested,
  onTimelineArrived,
  onTranslationRefreshed,
  onWaitingChanged,
  menuSlot,
}: AnalysisResultViewProps) {
  const { completed, isRunning, lastError, failedInput } = runnerState;
  const timelineStatus = useVideoTimeline(
    isRunning ? null : (completed?.analysis ?? null),
    onTimelineArrived,
  );
  // 장면 판독이 끝날 때까지 결과를 숨김 (실패·시간 초과면 찾은 결과를 보여 줌)
  const isReadingScenes = timelineStatus?.isPending === true;
  const resultPlaces = isRunning ? null : (completed?.analysis.places ?? null);
  // 장면에서 새로 찾은 장소를 다 보여줄 때까지 대기 화면 유지
  const reveal = useSceneReveal({ isRunning, isReadingScenes, places: resultPlaces });
  const isProcessing = isRunning || isReadingScenes || reveal.isRevealing;
  // 저장된 결과가 바로 와도 대기 화면은 최소 시간 유지 (실패는 바로 알림)
  const isHeld = useMinimumDuration(isProcessing, MINIMUM_LOADING_MILLISECONDS);
  const isWaiting = isProcessing || (isHeld && lastError === null);
  // 번역이 뒤에서 끝나길 기다리는 결과는 대기 화면이 끝난 뒤부터 조용히 다시 읽음 (공유 결과 화면과 같은 로직)
  useTranslationRefresh(isWaiting ? null : (completed?.analysis ?? null), uiLanguage, onTranslationRefreshed);
  // 머리줄이 입력 칸을 숨기도록 알림 (화면이 사라질 때는 해제)
  useEffect(() => {
    onWaitingChanged(isWaiting);
    return () => onWaitingChanged(false);
  }, [isWaiting, onWaitingChanged]);
  const seoulCards = useSeoulCards(uiLanguage, isWaiting);
  const waitingVideoUrl = isRunning
    ? (runnerState.runningInput?.videoUrl ?? "")
    : (completed?.analysis.video.url ?? "");
  // 연출이나 최소 표시 시간 동안에도 영상 입력이면 장면 단계를 유지
  const hasSceneStage =
    isReadingScenes || reveal.isRevealing || (isWaiting && isYouTubeLink(waitingVideoUrl));
  // 결과가 다른 언어로 만들어졌으면 다시 찾기 안내 (비용 때문에 자동 재실행 안 함)
  const hasResultInOtherLanguage =
    !isWaiting &&
    completed !== null &&
    completed.submittedInput.uiLanguage !== uiLanguage;
  const stepViews = isRunning ? runnerState.runningStepViews : (completed?.stepViews ?? []);
  const waitingStages = toWaitingStages({
    stepViews,
    isTextAnalysisRunning: isRunning,
    hasSceneStage,
    isReadingScenes,
  });
  const foundPlaceChips = toFoundPlaceChips({
    stepViews,
    places: resultPlaces,
    scenePlaceIds: reveal.scenePlaceIds,
    visibleSceneCount: reveal.visibleSceneCount,
  });

  return (
    <div className="flex-1 bg-canvas">
      <div className="mx-auto flex w-full max-w-result flex-col gap-7 px-4 py-7 sm:px-8 lg:px-20 lg:pt-18.5">
        {lastError !== null && (
          <InlineStatus
            tone="danger"
            action={
              failedInput !== null && (
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => onAnalysisRequested(failedInput)}
                >
                  {messages.retryLabel}
                </Button>
              )
            }
          >
            {messages.errorTitle} ·{" "}
            <span className="text-text-muted">
              {toTravelerErrorText(lastError, messages)}
            </span>
          </InlineStatus>
        )}
        {hasResultInOtherLanguage && completed !== null && (
          <InlineStatus
            tone="info"
            isMuted
            action={
              <Button
                variant="outline"
                size="small"
                onClick={() =>
                  onAnalysisRequested({ ...completed.submittedInput, uiLanguage })
                }
              >
                {messages.searchAgainInThisLanguageButton}
              </Button>
            }
          >
            {messages.formatResultLanguageNotice(
              messages.toLanguageName(completed.submittedInput.uiLanguage),
            )}
          </InlineStatus>
        )}

        {isWaiting && (
          // 글 분석 > 장면 판독 > 찾은 장소 연출 동안 같은 자리 유지
          <div className="flex min-h-[75dvh] w-full flex-col justify-center">
            <AnalysisLoading
              stages={waitingStages}
              stepViews={stepViews}
              foundPlaceCount={foundPlaceChips.length}
              cards={seoulCards}
              uiLanguage={uiLanguage}
              messages={messages}
              videoTitle={
                isRunning ? null : toCleanVideoTitle(completed?.analysis.video.title ?? null)
              }
              videoUrl={isYouTubeLink(waitingVideoUrl) ? waitingVideoUrl : null}
            />
          </div>
        )}

        {!isWaiting && completed !== null && (
          <AnalysisResultCards
            analysis={completed.analysis}
            messages={messages}
            timelineStatus={timelineStatus}
            menuSlot={menuSlot}
            profileBox={<ProfileSummary uiLanguage={uiLanguage} />}
          />
        )}
      </div>
    </div>
  );
}
