/**
 * 분석 1건 실행: 스트림 시도 > (없음·끊김·멈춤이면) 일반 호출로 1회 넘어감
 * 서버가 분명히 거절한 오류(입력 오류, 횟수 제한, 모델 실패)는 넘어가지 않고 그대로 실패
 */

// 일반 호출로 넘어간 이유: 스트림 없음, 중간에 끊김, 이벤트 없이 멈춤
export type AnalysisFallbackReason = "unavailable" | "interrupted" | "stalled";

// 넘어가도 되는 오류 코드 > 이유 (그 밖의 코드는 넘어가지 않음)
const fallbackReasonByErrorCode: Record<string, AnalysisFallbackReason> = {
  STREAM_UNAVAILABLE: "unavailable",
  NOT_FOUND: "unavailable",
  NETWORK_ERROR: "unavailable",
  UNEXPECTED_RESPONSE: "unavailable",
  STREAM_INTERRUPTED: "interrupted",
};

/** 오류 > 넘어갈 이유, 넘어가면 안 되는 오류면 null */
export function toFallbackReason(
  caughtError: unknown,
): AnalysisFallbackReason | null {
  const errorCode =
    typeof caughtError === "object" && caughtError !== null
      ? (caughtError as { code?: unknown }).code
      : undefined;
  return typeof errorCode === "string"
    ? (fallbackReasonByErrorCode[errorCode] ?? null)
    : null;
}

export interface AnalysisRunDependencies<AnalysisRequest, AnalysisResult, StepEvent> {
  streamAnalysis: (
    analysisRequest: AnalysisRequest,
    options: {
      onStepEvent: (stepEvent: StepEvent) => void;
      signal: AbortSignal;
    },
  ) => Promise<AnalysisResult>;
  createAnalysis: (analysisRequest: AnalysisRequest) => Promise<AnalysisResult>;
  // 이벤트 없이 이만큼 지나면 멈춘 것으로 봄 (밀리초)
  stallTimeoutMilliseconds: number;
  // 테스트에서 가짜 타이머로 대체
  setTimer?: (onElapsed: () => void, delayMilliseconds: number) => unknown;
  clearTimer?: (timerHandle: unknown) => void;
}

export interface AnalysisRunCallbacks<StepEvent> {
  onStepEvent: (stepEvent: StepEvent) => void;
  // 일반 호출로 넘어가기 직전 1회
  onFallbackStarted: (reason: AnalysisFallbackReason) => void;
}

/** 실행: 스트림(멈춤 감시) > 실패 이유 판단 > 일반 호출 1회 */
export async function runAnalysisWithFallback<AnalysisRequest, AnalysisResult, StepEvent>(
  analysisRequest: AnalysisRequest,
  dependencies: AnalysisRunDependencies<AnalysisRequest, AnalysisResult, StepEvent>,
  callbacks: AnalysisRunCallbacks<StepEvent>,
): Promise<AnalysisResult> {
  const setTimer =
    dependencies.setTimer ??
    ((onElapsed, delayMilliseconds) => setTimeout(onElapsed, delayMilliseconds));
  const clearTimer =
    dependencies.clearTimer ??
    ((timerHandle) => clearTimeout(timerHandle as ReturnType<typeof setTimeout>));

  const abortController = new AbortController();
  let isStalled = false;
  let stallTimer: unknown = null;
  // 이벤트가 올 때마다 멈춤 감시를 다시 시작
  const restartStallTimer = () => {
    if (stallTimer !== null) {
      clearTimer(stallTimer);
    }
    stallTimer = setTimer(() => {
      isStalled = true;
      abortController.abort();
    }, dependencies.stallTimeoutMilliseconds);
  };

  let fallbackReason: AnalysisFallbackReason;
  restartStallTimer();
  try {
    return await dependencies.streamAnalysis(analysisRequest, {
      onStepEvent: (stepEvent) => {
        restartStallTimer();
        callbacks.onStepEvent(stepEvent);
      },
      signal: abortController.signal,
    });
  } catch (caughtError) {
    const reason: AnalysisFallbackReason | null = isStalled
      ? "stalled"
      : toFallbackReason(caughtError);
    if (reason === null) {
      throw caughtError;
    }
    fallbackReason = reason;
  } finally {
    // 감시 해제 (성공·실패 공통)
    if (stallTimer !== null) {
      clearTimer(stallTimer);
    }
  }

  callbacks.onFallbackStarted(fallbackReason);
  return dependencies.createAnalysis(analysisRequest);
}
