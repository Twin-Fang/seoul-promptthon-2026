"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import type { WaitingMessages } from "@/i18n/WaitingMessages";
import { FoundPlaceChips } from "./FoundPlaceChips";
import { SeoulCardCarousel } from "./SeoulCardCarousel";
import type { FoundPlaceChip } from "./toFoundPlaceChips";
import { WaitingProgress } from "./WaitingProgress";
import { toActiveStageKey, type WaitingStage, type WaitingStageKey } from "./waitingStages";

interface AnalysisLoadingProps {
  stages: WaitingStage[];
  chips: FoundPlaceChip[];
  isWaitingForMorePlaces: boolean;
  cards: SeoulCard[];
  uiLanguage: UiLanguage;
  messages: WaitingMessages;
}

type ActiveStageKey = WaitingStageKey | "done";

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
  isWaitingForMorePlaces,
  cards,
  uiLanguage,
  messages,
}: AnalysisLoadingProps) {
  const activeStageKey = toActiveStageKey(stages);
  const activeSeconds = useActiveStageSeconds(activeStageKey);
  const headingText = messages.headings[activeStageKey];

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
          <p className="text-sm text-text-muted break-keep">{cards.length === 0 ? messages.introTextWithoutCards : messages.introText}</p>
        </div>
      </div>
      <WaitingProgress stages={stages} activeSeconds={activeSeconds} messages={messages} />
      <FoundPlaceChips chips={chips} isWaitingForMore={isWaitingForMorePlaces} messages={messages} />
      <SeoulCardCarousel cards={cards} uiLanguage={uiLanguage} messages={messages} />
    </section>
  );
}
