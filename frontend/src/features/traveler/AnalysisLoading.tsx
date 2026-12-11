"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { paceSteps } from "@/core/loadingPace";
import { formatTimestampText } from "@/core/timelineMath";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Icon } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { PipelineStepView, PipelineStepViewStatus } from "./pipelineStepViews";
import { WaitingStepList, type WaitingStep } from "./WaitingStepList";

interface AnalysisLoadingProps {
  stepViews: PipelineStepView[];
  // 영상 장면 판독 단계 (YouTube 영상이 아니면 null)
  sceneStepStatus: PipelineStepViewStatus | null;
  // 어떤 영상인지 (제목을 받기 전에는 주소, 캡션만 넣었으면 null)
  videoTitle: string | null;
  videoUrl: string | null;
  // 진행 방식 안내 한 줄 (걸리는 시간)
  hint: string;
  messages: TravelerMessages;
}

// 꽃 뒤로 퍼지는 원의 시작 시각 차이 (초)
const RIPPLE_DELAYS_SECONDS = [0, 0.8, 1.6];

/** 화면에 뜬 뒤 지난 밀리초 */
function useElapsedMilliseconds(): number {
  const [elapsedMilliseconds, setElapsedMilliseconds] = useState(0);
  useEffect(() => {
    const startedAtMilliseconds = Date.now();
    const timerId = window.setInterval(() => {
      setElapsedMilliseconds(Date.now() - startedAtMilliseconds);
    }, 250);
    return () => window.clearInterval(timerId);
  }, []);
  return elapsedMilliseconds;
}

/** 분석 대기 화면: 꽃 > 지금 하는 일 > 어떤 영상 > 걸리는 시간·지난 시간 > 단계 목록 (글 분석부터 장면 판독까지 한 흐름) */
export function AnalysisLoading({
  stepViews,
  sceneStepStatus,
  videoTitle,
  videoUrl,
  hint,
  messages,
}: AnalysisLoadingProps) {
  const elapsedMilliseconds = useElapsedMilliseconds();
  const sceneMessages = messages.videoTimeline;
  const steps: WaitingStep[] = stepViews.map((stepView) => ({
    stepKey: stepView.stepId,
    label:
      messages.pipelineStepLabelByStepId[stepView.stepId] ??
      stepView.serverLabel ??
      stepView.stepId,
    status: stepView.status,
  }));
  if (sceneStepStatus !== null) {
    steps.push({
      stepKey: "scene",
      label: sceneMessages.sceneStepLabel,
      status: sceneStepStatus,
    });
  }
  const pacedSteps = paceSteps(steps, elapsedMilliseconds);
  const activeStep = pacedSteps.find((step) => step.status === "active");
  const headingText = activeStep?.label ?? messages.progressTitle;

  return (
    <section className="flex animate-fade flex-col items-center gap-3 text-center">
      <div aria-hidden className="relative flex size-20 items-center justify-center">
        {RIPPLE_DELAYS_SECONDS.map((delaySeconds) => (
          <span
            key={delaySeconds}
            className="absolute inset-3 animate-ripple rounded-full bg-accent-soft"
            style={{ animationDelay: `${delaySeconds}s` }}
          />
        ))}
        <span className="relative animate-bloom">
          <Image
            src="/home/flower-emblem.png"
            alt=""
            width={52}
            height={52}
            unoptimized
            className="animate-spin-slow"
          />
        </span>
      </div>

      <div className="flex max-w-full flex-col items-center gap-1">
        <h2
          role="status"
          // 단계가 바뀔 때마다 새로 떠오름
          key={headingText}
          className="animate-rise text-title tracking-tight break-keep"
        >
          {headingText}
        </h2>
        {videoTitle !== null && (
          <p className="flex max-w-full items-center gap-2 text-base text-text">
            <Icon name="video" className="size-5 shrink-0 text-brand" />
            <span className="truncate">{videoTitle}</span>
            {videoUrl !== null && (
              <span className="shrink-0 border-l border-border pl-2">
                <ExternalLink externalUrl={videoUrl}>{messages.openVideoLabel}</ExternalLink>
              </span>
            )}
          </p>
        )}
        <p className="text-sm text-text-muted">
          {hint} · {sceneMessages.elapsedLabel}{" "}
          <span className="tabular-nums">{formatTimestampText(Math.floor(elapsedMilliseconds / 1000))}</span>
        </p>
      </div>

      <WaitingStepList steps={pacedSteps} listLabel={messages.pipelineTitle} />
    </section>
  );
}
