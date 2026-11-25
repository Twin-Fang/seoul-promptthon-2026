/**
 * 실시간 단계 스트림 읽기: 응답 본문(SSE) > step 이벤트 전달 > result 반환 (DEV-SPEC 11.4)
 */
import { createServerSentEventParser } from "./parseServerSentEvents";
import { isMockApiEnabled, openAnalysisStream } from "./seoulitApiClient";
import { SeoulitApiError, toSeoulitApiError } from "./SeoulitApiError";
import type {
  AnalysisRequest,
  AnalysisResponse,
  PipelineStepEvent,
} from "./seoulitApiTypes";

// 화면 쪽 코드 2개: 스트림을 쓸 수 없음(없는 경로·본문 없음), 결과 없이 끊김
export const STREAM_UNAVAILABLE_CODE = "STREAM_UNAVAILABLE";
export const STREAM_INTERRUPTED_CODE = "STREAM_INTERRUPTED";

export interface AnalysisStreamOptions {
  onStepEvent: (stepEvent: PipelineStepEvent) => void;
  signal: AbortSignal;
  // 개발용: 스트림 실패 재현 경로
  streamPathOverride?: string | null;
}

/** 스트림 1건: 열기 > 이벤트 읽기(step 전달) > result 반환, error 이벤트·끊김은 예외 */
export async function streamAnalysis(
  analysisRequest: AnalysisRequest,
  options: AnalysisStreamOptions,
): Promise<AnalysisResponse> {
  // 모의 모드에는 스트림이 없음 > 일반 호출로 넘어가게 함
  if (isMockApiEnabled) {
    throw new SeoulitApiError(STREAM_UNAVAILABLE_CODE, "No stream in mock", null);
  }
  const response = await openAnalysisStream(
    analysisRequest,
    options.signal,
    options.streamPathOverride ?? null,
  );
  const isEventStream = (response.headers.get("Content-Type") ?? "").includes(
    "text/event-stream",
  );
  if (response.body === null || !isEventStream) {
    throw new SeoulitApiError(
      STREAM_UNAVAILABLE_CODE,
      "Stream body is not available",
      response.status,
    );
  }

  const bodyReader = response.body.getReader();
  const textDecoder = new TextDecoder();
  const eventParser = createServerSentEventParser();
  try {
    for (;;) {
      const { done: isFinished, value: byteChunk } = await bodyReader.read();
      if (isFinished) {
        break;
      }
      const events = eventParser.pushChunk(
        textDecoder.decode(byteChunk, { stream: true }),
      );
      for (const event of events) {
        const eventBody: unknown = JSON.parse(event.data);
        if (event.eventName === "step") {
          options.onStepEvent(eventBody as PipelineStepEvent);
        } else if (event.eventName === "result") {
          return eventBody as AnalysisResponse;
        } else if (event.eventName === "error") {
          const errorBody = eventBody as { code?: string; message?: string };
          throw new SeoulitApiError(
            errorBody.code ?? "INTERNAL_ERROR",
            errorBody.message ?? "Analysis failed",
            response.status,
          );
        }
      }
    }
  } catch (caughtError) {
    if (caughtError instanceof SeoulitApiError) {
      throw caughtError;
    }
    // 읽는 중 끊김·형식 오류
    throw new SeoulitApiError(
      STREAM_INTERRUPTED_CODE,
      toSeoulitApiError(caughtError).message,
      response.status,
    );
  } finally {
    bodyReader.cancel().catch(() => {});
  }
  throw new SeoulitApiError(
    STREAM_INTERRUPTED_CODE,
    "Stream ended without a result",
    response.status,
  );
}
