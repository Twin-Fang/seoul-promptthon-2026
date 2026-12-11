import type { ReactNode } from "react";
import type { AnalysisResponse, UiLanguage } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { Icon } from "@/design/components/Icon";
import { InlineStatus } from "@/design/components/InlineStatus";
import { SectionHeading } from "@/design/components/SectionHeading";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { AnalysisLoading } from "./AnalysisLoading";
import { AnalysisResultCards } from "./AnalysisResultCards";
import { ModelOutputModal } from "./ModelOutputModal";
import { PipelineStepper } from "./PipelineStepper";
import { ResultSummaryBand } from "./ResultSummaryBand";
import { SeoulFactsCarousel } from "./SeoulFactsCarousel";
import { ShareActions } from "./ShareActions";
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
  // 결과 화면 위쪽의 입력 폼
  searchForm: ReactNode;
  onAnalysisRequested: (submittedInput: SubmittedInput) => void;
  // 결과를 지우고 첫 화면으로
  onNewSearchRequested: () => void;
  onTimelineArrived: (shareId: string, response: AnalysisResponse) => void;
}

/** 결과 화면: 새로 찾기 > 입력 줄 > 한 줄 상태 > 대기 화면 | 단계 띠 > 결과 요약 띠 > 결과 카드 (실패해도 이전 결과 유지, 장소 0곳이면 요약 띠·공유 없음) */
export function AnalysisResultView({
  runnerState,
  uiLanguage,
  messages,
  searchForm,
  onAnalysisRequested,
  onNewSearchRequested,
  onTimelineArrived,
}: AnalysisResultViewProps) {
  const { completed, isRunning, lastError, failedInput } = runnerState;
  const timelineStatus = useVideoTimeline(
    isRunning ? null : (completed?.analysis ?? null),
    onTimelineArrived,
  );
  const hintByProgressMode: Record<ProgressMode, string> = {
    live: messages.liveProgressHint,
    estimated: messages.estimatedProgressHint,
    finishing: messages.finishingProgressHint,
  };
  // 결과가 다른 언어로 만들어졌으면 다시 찾기 안내 (비용 때문에 자동 재실행 안 함)
  const hasResultInOtherLanguage =
    !isRunning &&
    completed !== null &&
    completed.submittedInput.uiLanguage !== uiLanguage;
  const stepViews = isRunning
    ? runnerState.runningStepViews
    : (completed?.stepViews ?? []);
  const hasFoundPlace = completed !== null && completed.analysis.places.length > 0;

  return (
    <div className="flex-1 bg-canvas">
      <div className="mx-auto flex w-full max-w-landing flex-col gap-7 px-4 py-7 sm:px-6">
        <div className="flex justify-end">
          <Button variant="outline" size="small" onClick={onNewSearchRequested}>
            <Icon name="close" />
            {messages.newSearchButton}
          </Button>
        </div>
        <Card>{searchForm}</Card>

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
        {!isRunning && completed !== null && runnerState.isRestoredFromSession && (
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

        {isRunning && (
          <AnalysisLoading
            stepViews={stepViews}
            hint={hintByProgressMode[runnerState.progressMode]}
            messages={messages}
          />
        )}

        {!isRunning && stepViews.length > 0 && (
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

      {!isRunning && completed !== null && hasFoundPlace && (
        <ResultSummaryBand analysis={completed.analysis} messages={messages} />
      )}

      <div className="mx-auto flex w-full max-w-landing flex-col gap-7 px-4 py-7 sm:px-6">
        {isRunning && <SeoulFactsCarousel messages={messages.videoTimeline} />}
        {!isRunning && completed !== null && (
          <AnalysisResultCards
            analysis={completed.analysis}
            hasSubmittedCaption={completed.submittedInput.captionText !== null}
            messages={messages}
            timelineStatus={timelineStatus}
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
      </div>
    </div>
  );
}
