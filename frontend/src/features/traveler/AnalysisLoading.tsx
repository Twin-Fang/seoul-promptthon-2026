"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import { paceSteps } from "@/core/loadingPace";
import type { WaitingMessages } from "@/i18n/WaitingMessages";
import { FoundPlaceChips } from "./FoundPlaceChips";
import { SeoulCardCarousel } from "./SeoulCardCarousel";
import type { FoundPlaceChip } from "./toFoundPlaceChips";
import { WaitingProgress } from "./WaitingProgress";
import { toActiveStageKey, type WaitingStage, type WaitingStageKey } from "./waitingStages";

interface AnalysisLoadingProps {
  stages: WaitingStage[];
  chips: FoundPlaceChip[];
  cards: SeoulCard[];
  uiLanguage: UiLanguage;
  messages: WaitingMessages;
}

type ActiveStageKey = WaitingStageKey | "done";

// 지난 시간을 다시 읽는 간격
const ELAPSED_TICK_MILLISECONDS = 250;

/** 화면에 뜬 뒤 지난 밀리초 (결과가 먼저 와도 최소 표시 시간에 걸쳐 단계를 차례로 켜는 데 씀) */
function useElapsedMilliseconds(): number {
  const [elapsedMilliseconds, setElapsedMilliseconds] = useState(0);
  useEffect(() => {
    const startedAtMilliseconds = Date.now();
    const timerId = window.setInterval(() => {
      setElapsedMilliseconds(Date.now() - startedAtMilliseconds);
    }, ELAPSED_TICK_MILLISECONDS);
    return () => window.clearInterval(timerId);
  }, []);
  return elapsedMilliseconds;
}

/** 지금 진행 중인 단계에 머문 초 (단계가 바뀐 렌더부터 0 으로 읽어 막대가 튀지 않음) */
function useActiveStageSeconds(activeStageKey: ActiveStageKey): number {
  const [stageSeconds, setStageSeconds] = useState<{ stageKey: ActiveStageKey; seconds: number }>({
    stageKey: activeStageKey,
    seconds: 0,
  });
  useEffect(() => {
    const timerId = window.setInterval(() => {
      setStageSeconds((current) => ({
        stageKey: activeStageKey,
        seconds: current.stageKey === activeStageKey ? current.seconds + 1 : 1,
      }));
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [activeStageKey]);
  return stageSeconds.stageKey === activeStageKey ? stageSeconds.seconds : 0;
}

/** 분석 대기 화면: 꽃과 제목 > 진행 막대와 단계 > 지금까지 찾은 곳 > 서울 소식 카드 */
export function AnalysisLoading({
  stages,
  chips,
  cards,
  uiLanguage,
  messages,
}: AnalysisLoadingProps) {
  // 저장된 결과처럼 일이 먼저 끝나도 단계는 최소 표시 시간에 걸쳐 차례로 켜짐
  const pacedStages = paceSteps(stages, useElapsedMilliseconds());
  const activeStageKey = toActiveStageKey(pacedStages);
  const activeSeconds = useActiveStageSeconds(activeStageKey);
  const headingText = messages.headings[activeStageKey];
  const introText = cards.length === 0 ? messages.introTextWithoutCards : messages.introText;

  return (
    <section className="flex animate-fade flex-col gap-7">
      <div className="flex items-center gap-3.5">
        <Image
          src="/home/flower-emblem.png"
          alt=""
          width={44}
          height={44}
          unoptimized
          className="shrink-0 animate-spin-slow"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            role="status"
            // 단계가 바뀔 때마다 새로 떠오름
            key={headingText}
            className="animate-rise text-title tracking-tight break-keep"
          >
            {headingText}
          </h2>
          <p className="text-sm text-text-muted break-keep">{introText}</p>
        </div>
      </div>
      <WaitingProgress stages={pacedStages} activeSeconds={activeSeconds} messages={messages} />
      <FoundPlaceChips
        chips={chips}
        isWaitingForMore={pacedStages.some((stage) => stage.status !== "done")}
        messages={messages}
      />
      <SeoulCardCarousel cards={cards} uiLanguage={uiLanguage} messages={messages} />
    </section>
  );
}
