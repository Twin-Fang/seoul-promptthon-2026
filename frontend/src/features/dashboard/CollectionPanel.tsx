"use client";

import { useEffect, useState } from "react";
import type { CollectionSource, EngineKeys } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { toDashboardErrorText } from "./dashboardLabels";
import type { VideoCollectionState } from "./useVideoCollection";

const MILLISECONDS_PER_SECOND = 1000;

// 수집 종류 > 표시 이름
const collectionNameBySource: Record<CollectionSource, string> = {
  SAMPLE: "샘플 수집",
  YOUTUBE: "YouTube 수집",
};

interface CollectionPanelProps {
  collectionState: VideoCollectionState;
  // 연동 여부 (불러오는 중이면 null: 버튼을 잠시 막음)
  integrationKeys: EngineKeys | null;
  // 실행 요청 (호출하는 쪽이 확인 대화상자를 거쳐 실행)
  onCollectionRequested: (source: CollectionSource) => void;
}

/** 실행 중 경과 시간 (1초마다 갱신) */
function ElapsedSecondsText() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  useEffect(() => {
    const timerId = window.setInterval(
      () => setElapsedSeconds((previousSeconds) => previousSeconds + 1),
      MILLISECONDS_PER_SECOND,
    );
    return () => window.clearInterval(timerId);
  }, []);
  return <span className="tabular-nums">{elapsedSeconds}초 경과</span>;
}

/** 수집 실행: 샘플·YouTube 수집 버튼(연동 전이면 미리 막고 짧은 이유), 진행·결과·오류 한 줄 */
export function CollectionPanel({
  collectionState,
  integrationKeys,
  onCollectionRequested,
}: CollectionPanelProps) {
  const { runningSource, lastResult, lastError } = collectionState;
  const isRunning = runningSource !== null;
  // 수집은 Claude 로 처리하므로 둘 다 Claude 연동 필요, YouTube 수집은 YouTube 연동도 필요
  const canRunSampleCollection = integrationKeys?.isLlmConfigured === true;
  const canRunYoutubeCollection =
    canRunSampleCollection && integrationKeys?.isYoutubeConfigured === true;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          isLoading={runningSource === "SAMPLE"}
          disabled={isRunning || !canRunSampleCollection}
          onClick={() => onCollectionRequested("SAMPLE")}
        >
          샘플 수집 실행
        </Button>
        <Button
          variant="dark"
          isLoading={runningSource === "YOUTUBE"}
          disabled={isRunning || !canRunYoutubeCollection}
          onClick={() => onCollectionRequested("YOUTUBE")}
        >
          YouTube 수집 실행
        </Button>
        {integrationKeys !== null && !integrationKeys.isLlmConfigured && (
          <span className="text-sm text-text-muted">
            Claude 연동 전 (수집 사용 불가)
          </span>
        )}
        {integrationKeys !== null &&
          integrationKeys.isLlmConfigured &&
          !integrationKeys.isYoutubeConfigured && (
            <span className="text-sm text-text-muted">
              YouTube 연동 전 (샘플 수집 사용 가능)
            </span>
          )}
      </div>

      {runningSource !== null && (
        <InlineStatus tone="info">
          {collectionNameBySource[runningSource]} 진행 중 · 몇 분 걸릴 수
          있으니 이 화면을 닫지 말아 주세요 · <ElapsedSecondsText />
        </InlineStatus>
      )}

      {lastResult !== null && (
        <InlineStatus
          tone={lastResult.result.failedVideoCount > 0 ? "warning" : "success"}
        >
          {collectionNameBySource[lastResult.source]} 완료 · 요청{" "}
          {lastResult.result.requestedVideoCount}건 중 분석{" "}
          {lastResult.result.analyzedVideoCount}건, 건너뜀{" "}
          {lastResult.result.skippedVideoCount}건, 실패{" "}
          {lastResult.result.failedVideoCount}건 ·{" "}
          {formatDuration(lastResult.result.elapsedMilliseconds)}
        </InlineStatus>
      )}

      {lastResult !== null && lastResult.result.isQuotaExceeded === true && (
        <InlineStatus tone="warning">
          YouTube 하루 사용 한도에 닿아 검색을 중간에 멈췄습니다. 그때까지 찾은
          영상만 처리했습니다.
        </InlineStatus>
      )}

      {lastResult !== null &&
        lastResult.result.foundVideoCountsByQuery !== undefined &&
        Object.keys(lastResult.result.foundVideoCountsByQuery).length > 0 && (
          <p className="text-sm text-text-muted">
            검색어별 찾은 영상 ·{" "}
            {Object.entries(lastResult.result.foundVideoCountsByQuery)
              .map(([searchQuery, videoCount]) => `${searchQuery} ${videoCount}건`)
              .join(" · ")}
          </p>
        )}

      {lastError !== null && (
        <InlineStatus tone="danger">
          수집을 끝내지 못했습니다 · {toDashboardErrorText(lastError)}
        </InlineStatus>
      )}
    </div>
  );
}
