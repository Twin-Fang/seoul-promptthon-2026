import type { AnalysisResponse, UiLanguage } from "@/api/seoulitApiTypes";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { ProfileSummary } from "@/features/profile/ProfileSummary";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { AnalysisLoading } from "./AnalysisLoading";
import { AnalysisResultCards } from "./AnalysisResultCards";
import { isYouTubeLink } from "./isYouTubeLink";
import { toFoundPlaceChips } from "./toFoundPlaceChips";
import { toTravelerErrorText } from "./toTravelerErrorText";
import type { AnalysisRunnerState, SubmittedInput } from "./useAnalysisRunner";
import { useSceneReveal } from "./useSceneReveal";
import { useSeoulCards } from "./useSeoulCards";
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
}

/** 장면 판독이 끝나거나 실패한 뒤에 결과 화면을 표시한다. */
export function AnalysisResultView({
  runnerState,
  uiLanguage,
  messages,
  onAnalysisRequested,
  onTimelineArrived,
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
  const isWaiting = isRunning || isReadingScenes || reveal.isRevealing;
  const seoulCards = useSeoulCards(uiLanguage, isWaiting);
  const runningVideoUrl = runnerState.runningInput?.videoUrl ?? "";
  const hasSceneStage =
    isReadingScenes || (isRunning && isYouTubeLink(runningVideoUrl)) || reveal.isRevealing;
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
      <div className="mx-auto flex w-full max-w-result flex-col gap-7 px-4 py-7 sm:px-8 lg:px-20">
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
            {messages.resultLanguageNotice}
          </InlineStatus>
        )}

        {isWaiting && (
          // 화면 가운데 배치, 글 분석 > 장면 판독 > 찾은 장소 연출 동안 같은 자리 유지
          <div className="mx-auto flex min-h-[75dvh] w-full max-w-form flex-col justify-center">
            <AnalysisLoading
              stages={waitingStages}
              chips={foundPlaceChips}
              isWaitingForMorePlaces={waitingStages.some((stage) => stage.status !== "done")}
              cards={seoulCards}
              uiLanguage={uiLanguage}
              messages={messages.waiting}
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
