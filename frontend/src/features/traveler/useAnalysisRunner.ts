"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { streamAnalysis } from "@/api/analysisStreamClient";
import { createAnalysis } from "@/api/seoulitApiClient";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import type {
  AnalysisRequest,
  AnalysisResponse,
  PipelineStepEvent,
  UiLanguage,
} from "@/api/seoulitApiTypes";
import { readShareIdFromPath } from "@/core/routes";
import {
  getBrowserSessionStorage,
  readSessionSnapshot,
  writeSessionSnapshot,
} from "@/core/sessionSnapshot";
import { LAST_ANALYSIS_STORAGE_KEY } from "@/core/storageKeys";
import {
  mergeTimelineResponse,
  withoutTimelineImages,
} from "@/core/videoTimelineData";
import {
  applyStepEvent,
  createInitialStepViews,
  PIPELINE_STEP_IDS,
  toEstimatedStepViews,
  toFinishingStepViews,
  toStepViewsFromPipelineSteps,
  type PipelineStepView,
} from "./pipelineStepViews";
import { runAnalysisWithFallback } from "./runAnalysisWithFallback";

// 스트림 이벤트가 이만큼 없으면 일반 호출로 넘어감 (20초)
const STREAM_STALL_TIMEOUT_MILLISECONDS = 20_000;
// 예상 진행 한 단계 간격 (밀리초): 스트림이 없을 때의 추정 표시
const ESTIMATED_STEP_INTERVAL_MILLISECONDS = 1600;

export interface SubmittedInput {
  videoUrl: string | null;
  captionText: string | null;
  uiLanguage: UiLanguage;
}

export interface CompletedAnalysis {
  analysis: AnalysisResponse;
  // 이 결과를 만든 입력과 언어 (다른 언어로 다시 찾기·다시 시도용)
  submittedInput: SubmittedInput;
  stepViews: PipelineStepView[];
}

// live 실제 이벤트, estimated 추정 진행, finishing 스트림이 끊겨 일반 호출로 마무리 중
export type ProgressMode = "live" | "estimated" | "finishing";

export interface AnalysisRunnerState {
  isRunning: boolean;
  progressMode: ProgressMode;
  runningStepViews: PipelineStepView[];
  // 마지막으로 성공한 결과 (새 요청이 실패해도 유지)
  completed: CompletedAnalysis | null;
  // 이 탭에서 저장해 둔 결과를 복원한 것이면 true
  isRestoredFromSession: boolean;
  lastError: SeoulitApiError | null;
  // 실패한 요청의 입력 (다시 시도용)
  failedInput: SubmittedInput | null;
}

/** 이 탭에 보관한 결과 중 shareId 가 같은 것 (없으면 null) */
export function readStoredAnalysis(shareId: string): CompletedAnalysis | null {
  const storedSnapshot = readSessionSnapshot<CompletedAnalysis>(
    getBrowserSessionStorage(),
    LAST_ANALYSIS_STORAGE_KEY,
  );
  return storedSnapshot?.value.analysis.shareId === shareId
    ? storedSnapshot.value
    : null;
}

/** 결과 주소(/r/{shareId})면 보관 결과 복원, 첫 화면(/)이면 빈 상태 */
function readInitialState(): AnalysisRunnerState {
  const shareId = readShareIdFromPath(window.location.pathname);
  const storedAnalysis = shareId === null ? null : readStoredAnalysis(shareId);
  return {
    isRunning: false,
    progressMode: "live",
    runningStepViews: createInitialStepViews(),
    completed: storedAnalysis,
    isRestoredFromSession: storedAnalysis !== null,
    lastError: null,
    failedInput: null,
  };
}

/** 개발용 스트림 실패 재현: ?debugStreamPath=/api/없는경로 (운영 빌드에서는 무시) */
function readDebugStreamPath(): string | null {
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return new URLSearchParams(window.location.search).get("debugStreamPath");
}

/** 분석 실행 관리: 스트림 단계 반영 > 끊기면 일반 호출 > 결과 보관(세션 저장), 실패해도 이전 결과 유지 */
export function useAnalysisRunner() {
  // 브라우저에서만 쓰는 훅 (호출하는 쪽이 마운트 뒤에 그림) > 저장소를 바로 읽음
  const [state, setState] = useState<AnalysisRunnerState>(readInitialState);
  const latestRunIdRef = useRef(0);

  // 화면을 떠나면(첫 화면으로 되돌리기 포함) 진행 중인 요청의 결과를 버림
  useEffect(() => {
    const runIdRef = latestRunIdRef;
    return () => {
      runIdRef.current += 1;
    };
  }, []);

  // 추정 진행: 일정 간격으로 다음 단계 (마지막 단계에서 응답 대기)
  useEffect(() => {
    if (!state.isRunning || state.progressMode !== "estimated") {
      return;
    }
    let activeStepIndex = 0;
    const timerId = window.setInterval(() => {
      activeStepIndex = Math.min(
        activeStepIndex + 1,
        PIPELINE_STEP_IDS.length - 1,
      );
      setState((previousState) => ({
        ...previousState,
        runningStepViews: toEstimatedStepViews(activeStepIndex),
      }));
    }, ESTIMATED_STEP_INTERVAL_MILLISECONDS);
    return () => window.clearInterval(timerId);
  }, [state.isRunning, state.progressMode]);

  const startAnalysis = useCallback(async (submittedInput: SubmittedInput) => {
    const runId = latestRunIdRef.current + 1;
    latestRunIdRef.current = runId;
    // 늦게 끝난 이전 요청이 화면을 덮지 않게
    const updateState = (
      toNextState: (previousState: AnalysisRunnerState) => AnalysisRunnerState,
    ) => {
      if (latestRunIdRef.current === runId) {
        setState(toNextState);
      }
    };

    updateState((previousState) => ({
      ...previousState,
      isRunning: true,
      progressMode: "live",
      runningStepViews: createInitialStepViews(),
      lastError: null,
      failedInput: null,
    }));

    const analysisRequest: AnalysisRequest = {
      url: submittedInput.videoUrl,
      captionText: submittedInput.captionText,
      uiLanguage: submittedInput.uiLanguage,
    };
    const debugStreamPath = readDebugStreamPath();
    let hasReceivedStepEvent = false;
    let latestStepViews = createInitialStepViews();

    try {
      const analysis = await runAnalysisWithFallback<
        AnalysisRequest,
        AnalysisResponse,
        PipelineStepEvent
      >(
        analysisRequest,
        {
          streamAnalysis: (request, options) =>
            streamAnalysis(request, {
              ...options,
              streamPathOverride: debugStreamPath,
            }),
          createAnalysis,
          stallTimeoutMilliseconds: STREAM_STALL_TIMEOUT_MILLISECONDS,
        },
        {
          onStepEvent: (stepEvent) => {
            hasReceivedStepEvent = true;
            latestStepViews = applyStepEvent(latestStepViews, stepEvent);
            const stepViews = latestStepViews;
            updateState((previousState) => ({
              ...previousState,
              runningStepViews: stepViews,
            }));
          },
          onFallbackStarted: () => {
            // 받은 단계가 있으면 마무리 표시, 없으면 처음부터 추정 진행
            const stepViews = hasReceivedStepEvent
              ? toFinishingStepViews(latestStepViews)
              : toEstimatedStepViews(0);
            updateState((previousState) => ({
              ...previousState,
              progressMode: hasReceivedStepEvent ? "finishing" : "estimated",
              runningStepViews: stepViews,
            }));
          },
        },
      );
      const completed: CompletedAnalysis = {
        analysis,
        submittedInput,
        stepViews: toStepViewsFromPipelineSteps(
          analysis.pipelineSteps,
          latestStepViews,
        ),
      };
      // 그사이 새 요청·되돌리기가 있었으면 보관하지 않음
      if (latestRunIdRef.current === runId) {
        writeSessionSnapshot(
          getBrowserSessionStorage(),
          LAST_ANALYSIS_STORAGE_KEY,
          completed,
          new Date().toISOString(),
        );
      }
      updateState((previousState) => ({
        ...previousState,
        isRunning: false,
        completed,
        isRestoredFromSession: false,
      }));
    } catch (caughtError) {
      updateState((previousState) => ({
        ...previousState,
        isRunning: false,
        lastError: toSeoulitApiError(caughtError),
        failedInput: submittedInput,
      }));
    }
  }, []);

  // 늦게 도착한 타임라인은 같은 공유 ID 의 결과에만 합침
  const mergeTimeline = useCallback(
    (shareId: string, timelineResponse: AnalysisResponse) => {
      setState((previousState) => {
        if (previousState.completed?.analysis.shareId !== shareId) {
          return previousState;
        }
        const completed: CompletedAnalysis = {
          ...previousState.completed,
          analysis: mergeTimelineResponse(
            previousState.completed.analysis,
            timelineResponse,
          ),
        };
        writeSessionSnapshot(
          getBrowserSessionStorage(),
          LAST_ANALYSIS_STORAGE_KEY,
          { ...completed, analysis: withoutTimelineImages(completed.analysis) },
          new Date().toISOString(),
        );
        return { ...previousState, completed };
      });
    },
    [],
  );

  return { state, startAnalysis, mergeTimeline };
}
