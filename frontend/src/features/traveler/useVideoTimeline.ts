"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createAnalysisTimeline } from "@/api/seoulitApiClient";
import {
  NETWORK_ERROR_CODE,
  SeoulitApiError,
  toSeoulitApiError,
  UNEXPECTED_RESPONSE_CODE,
} from "@/api/SeoulitApiError";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";

// 긴 요청이 중간에 끊긴 경우 (서버는 계속 분석 중이라 다시 부르면 이어 받음)
const DROPPED_CONNECTION_CODES = new Set([
  NETWORK_ERROR_CODE,
  UNEXPECTED_RESPONSE_CODE,
]);

// 결과를 숨기고 기다리는 한도 (6분: 분석 서버 대기 3분 + 구간 읽기)
const TIMELINE_WAIT_LIMIT_MILLISECONDS = 360_000;

export interface VideoTimelineStatus {
  isPending: boolean;
  // 실패한 오류 코드 (없으면 null)
  errorCode: string | null;
  retry: () => void;
}

/** 타임라인이 필요한 결과의 공유 ID: YouTube 영상이고 타임라인이 아직 없을 때 */
function findShareIdNeedingTimeline(
  analysis: AnalysisResponse | null,
): string | null {
  const isYouTubeVideo =
    analysis?.video.platform === "YOUTUBE" &&
    analysis.video.externalVideoId !== null;
  return isYouTubeVideo && !analysis.timeline
    ? (analysis.shareId ?? null)
    : null;
}

async function requestTimelineWithOneReconnect(
  shareId: string,
): Promise<AnalysisResponse> {
  try {
    return await createAnalysisTimeline(shareId);
  } catch (caughtError) {
    if (!DROPPED_CONNECTION_CODES.has(toSeoulitApiError(caughtError).code)) {
      throw caughtError;
    }
    return createAnalysisTimeline(shareId);
  }
}

/** 한도를 넘으면 실패 처리 (대기 화면에 갇히지 않게) */
async function requestTimelineWithinLimit(shareId: string): Promise<AnalysisResponse> {
  let limitTimerId: ReturnType<typeof setTimeout> | undefined;
  const limitExceeded = new Promise<never>((_, reject) => {
    limitTimerId = setTimeout(
      () => reject(new SeoulitApiError(NETWORK_ERROR_CODE, "Timeline wait limit exceeded", null)),
      TIMELINE_WAIT_LIMIT_MILLISECONDS,
    );
  });
  try {
    return await Promise.race([requestTimelineWithOneReconnect(shareId), limitExceeded]);
  } finally {
    clearTimeout(limitTimerId);
  }
}

/** 결과가 나오면 타임라인 분석을 이어서 1회 실행 (대상이 아니면 null) */
export function useVideoTimeline(
  analysis: AnalysisResponse | null,
  onTimelineArrived: (shareId: string, response: AnalysisResponse) => void,
): VideoTimelineStatus | null {
  const shareId = findShareIdNeedingTimeline(analysis);
  const [failure, setFailure] = useState<{
    shareId: string;
    errorCode: string;
  } | null>(null);
  const requestedShareIdRef = useRef<string | null>(null);

  const requestTimeline = useCallback(
    async (targetShareId: string) => {
      requestedShareIdRef.current = targetShareId;
      try {
        const response = await requestTimelineWithinLimit(targetShareId);
        onTimelineArrived(targetShareId, response);
      } catch (caughtError) {
        setFailure({
          shareId: targetShareId,
          errorCode: toSeoulitApiError(caughtError).code,
        });
      }
    },
    [onTimelineArrived],
  );

  useEffect(() => {
    if (shareId !== null && requestedShareIdRef.current !== shareId) {
      void requestTimeline(shareId);
    }
  }, [shareId, requestTimeline]);

  if (shareId === null) {
    return null;
  }
  const errorCode = failure?.shareId === shareId ? failure.errorCode : null;
  return {
    isPending: errorCode === null,
    errorCode,
    retry: () => {
      setFailure(null);
      void requestTimeline(shareId);
    },
  };
}
