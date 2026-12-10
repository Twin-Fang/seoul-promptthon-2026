import Image from "next/image";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { PipelineStepView } from "./pipelineStepViews";

interface AnalysisLoadingProps {
  stepViews: PipelineStepView[];
  // 진행 방식 안내 한 줄 (실시간·추정·마무리)
  hint: string;
  messages: TravelerMessages;
}

// 꽃 뒤로 퍼지는 원의 시작 시각 차이 (초)
const RIPPLE_DELAYS_SECONDS = [0, 0.8, 1.6];
// 끝난 것으로 세는 상태
const FINISHED_STATUSES = new Set(["done", "failed", "skipped"]);

/** 분석 대기 화면: 피고 도는 꽃 > 지금 하는 일 > 진행 막대 > 단계 목록 */
export function AnalysisLoading({ stepViews, hint, messages }: AnalysisLoadingProps) {
  const toStepLabel = (stepView: PipelineStepView) =>
    messages.pipelineStepLabelByStepId[stepView.stepId] ??
    stepView.serverLabel ??
    stepView.stepId;
  const finishedCount = stepViews.filter((view) =>
    FINISHED_STATUSES.has(view.status),
  ).length;
  const activeStepView = stepViews.find((view) => view.status === "active");
  // 진행 중인 단계는 반쯤 온 것으로 표시 (처음에도 막대가 비어 보이지 않게)
  const progressPercent =
    stepViews.length === 0
      ? 0
      : ((finishedCount + 0.5) / stepViews.length) * 100;

  return (
    <section className="flex animate-fade flex-col items-center gap-8 rounded-card bg-surface-muted px-6 py-14 text-center">
      <div aria-hidden className="relative flex size-40 items-center justify-center">
        {RIPPLE_DELAYS_SECONDS.map((delaySeconds) => (
          <span
            key={delaySeconds}
            className="absolute inset-4 animate-ripple rounded-full bg-accent-soft"
            style={{ animationDelay: `${delaySeconds}s` }}
          />
        ))}
        <span className="relative animate-bloom">
          <Image
            src="/home/flower-emblem.png"
            alt=""
            width={96}
            height={96}
            unoptimized
            className="animate-spin-slow"
          />
        </span>
      </div>

      <div role="status" className="flex flex-col items-center gap-2">
        <h2
          // 단계가 바뀔 때마다 새로 떠오름
          key={activeStepView?.stepId ?? "waiting"}
          className="animate-rise text-title tracking-tight"
        >
          {activeStepView ? toStepLabel(activeStepView) : messages.progressTitle}
        </h2>
        <p className="text-sm text-text-muted">{hint}</p>
      </div>

      <div
        role="progressbar"
        aria-label={messages.progressTitle}
        aria-valuemin={0}
        aria-valuemax={stepViews.length}
        aria-valuenow={finishedCount}
        className="h-2 w-full max-w-sheet overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-700 ease-spring"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <ol className="flex flex-wrap justify-center gap-2">
        {stepViews.map((stepView) => (
          <li
            key={stepView.stepId}
            className={joinClassNames(
              "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-(--seoulit-duration-base)",
              stepView.status === "active" && "bg-accent text-on-accent",
              stepView.status === "done" && "bg-surface text-text",
              stepView.status !== "active" &&
                stepView.status !== "done" &&
                "bg-surface text-text-muted",
            )}
          >
            {stepView.status === "done" && (
              <Icon name="check" className="size-4 text-brand" />
            )}
            {toStepLabel(stepView)}
          </li>
        ))}
      </ol>
    </section>
  );
}
