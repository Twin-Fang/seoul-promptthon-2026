"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import { paceSteps } from "@/core/loadingPace";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { SeoulCardCarousel } from "./SeoulCardCarousel";
import type { PipelineStepView } from "./pipelineStepViews";
import { shouldShowLongWaitNotice } from "./longWaitNotice";
import { WaitingChecklist } from "./WaitingChecklist";
import { toWaitingChecklistRows } from "./toWaitingChecklistRows";
import type { WaitingStage } from "./waitingStages";

interface AnalysisLoadingProps {
  stages: WaitingStage[];
  stepViews: PipelineStepView[];
  // 지금까지 찾은 장소 수 (S2 줄 끝에 표시)
  foundPlaceCount: number;
  cards: SeoulCard[];
  uiLanguage: UiLanguage;
  messages: TravelerMessages;
  // 영상 제목 (분석 응답 전에는 null)
  videoTitle: string | null;
  // 유튜브 영상 주소 (캡션만 입력했으면 null)
  videoUrl: string | null;
}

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

/** 분석 대기 화면(시안 236:978): 왼쪽 꽃·제목·영상 줄·체크리스트, 오른쪽 서울 소식 큰 카드 (좁은 화면은 위아래) */
export function AnalysisLoading({
  stages,
  stepViews,
  foundPlaceCount,
  cards,
  uiLanguage,
  messages,
  videoTitle,
  videoUrl,
}: AnalysisLoadingProps) {
  const { waiting } = messages;
  // 저장된 결과처럼 일이 먼저 끝나도 줄은 최소 표시 시간에 걸쳐 차례로 체크됨
  const elapsedMilliseconds = useElapsedMilliseconds();
  const checklistRows = paceSteps(toWaitingChecklistRows(stepViews, stages), elapsedMilliseconds);
  const labelByRowKey: Record<string, string> = {
    ...messages.pipelineStepLabelByStepId,
    scenes: waiting.sceneStepLabel,
  };
  // 찾은 장소 수는 장소를 찾는 줄(S2) 끝에 붙여 정보를 잃지 않음
  if (foundPlaceCount > 0) {
    labelByRowKey.S2 = `${labelByRowKey.S2} · ${waiting.formatFoundPlaceCount(foundPlaceCount)}`;
  }
  const hasVideoLine = videoTitle !== null || videoUrl !== null;

  return (
    <section className="flex animate-fade flex-col gap-12 lg:flex-row lg:items-start lg:gap-30 lg:pl-10 lg:pt-2">
      {/* 왼쪽 열은 큰 카드 높이(774) 안에서 세로 가운데 */}
      <div className="flex w-full flex-col items-center justify-center gap-8 lg:h-193.5 lg:w-125 lg:shrink-0">
        <div className="flex w-full flex-col items-center gap-2">
          <Image
            src="/home/flower-emblem.png"
            alt=""
            width={60}
            height={60}
            unoptimized
            className="mb-6 shrink-0 animate-spin-slow"
          />
          <h2 role="status" className="text-center text-feature leading-8 font-bold tracking-heading break-keep">
            {waiting.title}
          </h2>
          {hasVideoLine && (
            <p className="flex max-w-full items-center justify-center gap-2 text-base leading-4">
              {videoTitle !== null && <span className="min-w-0 truncate">{videoTitle}</span>}
              {videoTitle !== null && videoUrl !== null && (
                <span aria-hidden className="h-3 w-px shrink-0 bg-text-faint" />
              )}
              {videoUrl !== null && (
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-text-subtle underline"
                >
                  {waiting.viewVideoLabel}
                </a>
              )}
            </p>
          )}
        </div>
        <div className="w-full">
          <WaitingChecklist
            rows={checklistRows}
            labelByRowKey={labelByRowKey}
            checklistLabel={waiting.checklistLabel}
          />
          {/* 한 줄 자리를 미리 확보해 나타날 때 레이아웃이 밀리지 않음 */}
          <p className="mt-4 min-h-6 text-center text-base leading-6 text-text-muted">
            {shouldShowLongWaitNotice(elapsedMilliseconds) && (
              <span className="animate-fade">{waiting.longWaitNotice}</span>
            )}
          </p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <SeoulCardCarousel cards={cards} uiLanguage={uiLanguage} messages={waiting} />
      </div>
    </section>
  );
}
