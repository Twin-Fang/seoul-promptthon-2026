import type { AnalysisResponse, UiLanguage } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { SectionHeading } from "@/design/components/SectionHeading";
import { ProfileSummary } from "@/features/profile/ProfileSummary";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { AnalysisLoading } from "./AnalysisLoading";
import { AnalysisResultCards } from "./AnalysisResultCards";
import { ModelOutputModal } from "./ModelOutputModal";
import { PipelineStepper } from "./PipelineStepper";
import { SeoulFactsCarousel } from "./SeoulFactsCarousel";
import { ShareActions } from "./ShareActions";
import { isYouTubeLink } from "./isYouTubeLink";
import { toCleanVideoTitle } from "./toCleanVideoTitle";
import { toTravelerErrorText } from "./toTravelerErrorText";
import type {
  AnalysisRunnerState,
  ProgressMode,
  SubmittedInput,
} from "./useAnalysisRunner";
import { useVideoTimeline } from "./useVideoTimeline";

interface AnalysisResultViewProps {
  runnerState: AnalysisRunnerState;
  uiLanguage: UiLanguage;
  messages: TravelerMessages;
  onAnalysisRequested: (submittedInput: SubmittedInput) => void;
  // 머리줄의 메뉴 자리
  menuSlot: HTMLElement | null;
  onTimelineArrived: (shareId: string, response: AnalysisResponse) => void;
}

/** 결과 화면: 한 줄 상태 > 대기 화면 | 결과 > 처리 단계 (장면 판독이 끝나거나 실패한 뒤에 결과 표시, 장소 0곳이면 공유 없음) */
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
  const isWaiting = isRunning || isReadingScenes;
  const waitingVideo = isRunning ? null : (completed?.analysis.video ?? null);
  const waitingVideoUrl = isRunning
    ? (runnerState.runningInput?.videoUrl ?? null)
    : (waitingVideo?.url ?? null);
  const hasSceneStep =
    isReadingScenes || (isRunning && isYouTubeLink(waitingVideoUrl ?? ""));
  const hintByProgressMode: Record<ProgressMode, string> = {
    live: messages.liveProgressHint,
    estimated: messages.estimatedProgressHint,
    finishing: messages.finishingProgressHint,
  };
  // 결과가 다른 언어로 만들어졌으면 다시 찾기 안내 (비용 때문에 자동 재실행 안 함)
  const hasResultInOtherLanguage =
    !isWaiting &&
    completed !== null &&
    completed.submittedInput.uiLanguage !== uiLanguage;
  const stepViews = isRunning
    ? runnerState.runningStepViews
    : (completed?.stepViews ?? []);
  const hasFoundPlace = completed !== null && completed.analysis.places.length > 0;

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
        {!isWaiting && completed !== null && runnerState.isRestoredFromSession && (
          <InlineStatus tone="info" isMuted>
            {messages.restoredFromSessionNotice}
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
          // 화면 가운데 배치, 글 분석 > 장면 판독 동안 같은 자리 유지 (지난 시간 이어짐)
          <div className="mx-auto flex min-h-[75dvh] w-full max-w-sheet flex-col justify-center gap-5">
            <AnalysisLoading
              stepViews={stepViews}
              sceneStepStatus={
                hasSceneStep ? (isReadingScenes ? "active" : "pending") : null
              }
              videoTitle={toCleanVideoTitle(waitingVideo?.title ?? null) ?? waitingVideoUrl}
              videoUrl={waitingVideoUrl}
              hint={
                hasSceneStep
                  ? messages.videoTimeline.pendingHint
                  : hintByProgressMode[runnerState.progressMode]
              }
              messages={messages}
            />
            <SeoulFactsCarousel messages={messages.videoTimeline} />
          </div>
        )}

        {!isWaiting && completed !== null && (
          <AnalysisResultCards
            analysis={completed.analysis}
            hasSubmittedCaption={completed.submittedInput.captionText !== null}
            messages={messages}
            timelineStatus={timelineStatus}
            menuSlot={menuSlot}
            profileBox={<ProfileSummary uiLanguage={uiLanguage} />}
            headerActions={
              <>
                {completed.analysis.shareId && hasFoundPlace && (
                  <ShareActions
                    shareId={completed.analysis.shareId}
                    placeNames={completed.analysis.places.map(
                      (place) => place.displayName,
                    )}
                    messages={messages}
                  />
                )}
                {completed.analysis.rawModelOutputs && (
                  <ModelOutputModal
                    rawModelOutputs={completed.analysis.rawModelOutputs}
                    messages={messages}
                  />
                )}
              </>
            }
          />
        )}
        {!isWaiting && stepViews.length > 0 && (
          <section className="flex flex-col gap-4 pt-3">
            <SectionHeading
              title={messages.pipelineTitle}
              description={messages.pipelineDescription}
              action={
                completed !== null && (
                  <p className="font-mono text-title font-semibold text-text tabular-nums">
                    {formatDuration(completed.analysis.elapsedMilliseconds)}
                  </p>
                )
              }
            />
            <PipelineStepper stepViews={stepViews} messages={messages} />
          </section>
        )}
      </div>
    </div>
  );
}
