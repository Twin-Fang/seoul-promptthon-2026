import { formatCount, formatDuration } from "@/core/seoulitFormatters";
import { toIntlLocale } from "@/core/uiLanguages";
import { Stepper, type StepperStep } from "@/design/components/Stepper";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { PipelineStepView } from "./pipelineStepViews";
import { toStepDetailText } from "./toStepDetailText";

interface PipelineStepperProps {
  stepViews: PipelineStepView[];
  messages: TravelerMessages;
}

/** 단계 1개의 한 줄 요약: 시간 · 결과 수 · 토큰 (받은 값만) */
function toStepMetaText(
  stepView: PipelineStepView,
  messages: TravelerMessages,
): string | undefined {
  const metaParts: string[] = [];
  if (stepView.status === "failed") {
    metaParts.push(messages.stepFailedText);
  }
  if (stepView.status === "skipped") {
    metaParts.push(messages.stepSkippedText);
  }
  if (stepView.durationMilliseconds !== null) {
    metaParts.push(formatDuration(stepView.durationMilliseconds));
  }
  if (stepView.resultCount !== null) {
    metaParts.push(messages.formatStepResultCount(stepView.resultCount));
  }
  if (stepView.inputTokens !== null || stepView.outputTokens !== null) {
    metaParts.push(
      messages.formatStepTokens(
        formatCount(stepView.inputTokens, toIntlLocale(messages.uiLanguage)),
        formatCount(stepView.outputTokens, toIntlLocale(messages.uiLanguage)),
      ),
    );
  }
  return metaParts.length === 0 ? undefined : metaParts.join(" · ");
}

/** 처리 단계 표시: S1~S6 상태를 화면 언어 이름으로 (모르는 단계는 서버 이름) */
export function PipelineStepper({ stepViews, messages }: PipelineStepperProps) {
  const steps: StepperStep[] = stepViews.map((stepView) => ({
    stepKey: stepView.stepId,
    badgeText: stepView.stepId,
    label:
      messages.pipelineStepLabelByStepId[stepView.stepId] ??
      stepView.serverLabel ??
      stepView.stepId,
    status: stepView.status,
    metaText: toStepMetaText(stepView, messages),
    detailText: toStepDetailText(
      stepView.detailFacts,
      stepView.detail,
      messages.stepDetail,
    ),
  }));
  return <Stepper steps={steps} stepperLabel={messages.pipelineTitle} />;
}
