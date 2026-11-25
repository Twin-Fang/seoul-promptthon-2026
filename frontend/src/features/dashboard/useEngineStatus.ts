"use client";

import { useEffect, useState } from "react";
import { fetchEngineStatus } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type { EngineStatus } from "@/api/seoulitApiTypes";

export type EngineStatusViewState =
  | { phase: "loading" }
  | { phase: "loaded"; engineStatus: EngineStatus }
  | { phase: "failed"; apiError: SeoulitApiError };

/** 엔진 상태 불러오기 (refreshCount 가 바뀌면 다시: 수집·오매칭 뒤) */
export function useEngineStatus(refreshCount: number): EngineStatusViewState {
  const [viewState, setViewState] = useState<EngineStatusViewState>({
    phase: "loading",
  });

  useEffect(() => {
    let isCancelled = false;
    fetchEngineStatus()
      .then((engineStatus) => {
        if (!isCancelled) {
          setViewState({ phase: "loaded", engineStatus });
        }
      })
      .catch((caughtError) => {
        if (!isCancelled) {
          setViewState({
            phase: "failed",
            apiError: toSeoulitApiError(caughtError),
          });
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [refreshCount]);

  return viewState;
}
