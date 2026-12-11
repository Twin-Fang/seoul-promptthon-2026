"use client";

import { useCallback, useState } from "react";
import { runVideoCollection } from "@/api/seoulitAdminApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type {
  CollectionResult,
  CollectionSource,
} from "@/api/seoulitApiTypes";

export interface VideoCollectionState {
  // 실행 중인 수집 종류, 없으면 null
  runningSource: CollectionSource | null;
  // 마지막으로 끝난 수집의 결과와 종류
  lastResult: { source: CollectionSource; result: CollectionResult } | null;
  lastError: SeoulitApiError | null;
}

interface VideoCollection {
  collectionState: VideoCollectionState;
  // 확인을 기다리는 수집 종류 (확인 대화상자용)
  sourceToConfirm: CollectionSource | null;
  // 실행 요청 > 확인 대화상자 > confirmCollection 에서 실제 실행
  requestCollection: (source: CollectionSource) => void;
  confirmCollection: () => void;
  cancelCollection: () => void;
}

/** 수집 실행 관리: 실행 전 확인 > 실행 중 표시 > 결과 또는 오류 보관 > 끝나면 알림 */
export function useVideoCollection(
  onCollectionFinished: () => void,
): VideoCollection {
  const [collectionState, setCollectionState] = useState<VideoCollectionState>({
    runningSource: null,
    lastResult: null,
    lastError: null,
  });

  const startCollection = useCallback(
    async (source: CollectionSource) => {
      setCollectionState({
        runningSource: source,
        lastResult: null,
        lastError: null,
      });
      try {
        const result = await runVideoCollection(source);
        setCollectionState({
          runningSource: null,
          lastResult: { source, result },
          lastError: null,
        });
        onCollectionFinished();
      } catch (caughtError) {
        setCollectionState({
          runningSource: null,
          lastResult: null,
          lastError: toSeoulitApiError(caughtError),
        });
      }
    },
    [onCollectionFinished],
  );

  const [sourceToConfirm, setSourceToConfirm] =
    useState<CollectionSource | null>(null);
  const confirmCollection = () => {
    if (sourceToConfirm !== null) {
      void startCollection(sourceToConfirm);
    }
    setSourceToConfirm(null);
  };

  return {
    collectionState,
    sourceToConfirm,
    requestCollection: setSourceToConfirm,
    confirmCollection,
    cancelCollection: () => setSourceToConfirm(null),
  };
}
