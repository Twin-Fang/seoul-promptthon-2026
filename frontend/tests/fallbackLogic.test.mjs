// 시연 대비 로직 검사: 스트림 > 일반 호출 넘어가기, SSE 조각 이어 붙이기, 단계 표시, 세션 보관, 공유 입력
import assert from "node:assert/strict";
import { test } from "node:test";
import { createServerSentEventParser } from "../src/api/parseServerSentEvents.ts";
import {
  createRemoteResourceState,
  reduceRemoteResourceState,
} from "../src/core/remoteResourceState.ts";
import {
  readSessionSnapshot,
  writeSessionSnapshot,
} from "../src/core/sessionSnapshot.ts";
import {
  applyStepEvent,
  createInitialStepViews,
  toFinishingStepViews,
  toStepViewsFromPipelineSteps,
} from "../src/features/traveler/pipelineStepViews.ts";
import {
  runAnalysisWithFallback,
  toFallbackReason,
} from "../src/features/traveler/runAnalysisWithFallback.ts";
import { toSharedInput } from "../src/features/traveler/toSharedInput.ts";

const apiError = (code) => Object.assign(new Error(code), { code });

/** 가짜 타이머: fire() 로 멈춤 시간을 직접 흘림 */
function createFakeTimers() {
  let pendingCallback = null;
  return {
    setTimer: (onElapsed) => {
      pendingCallback = onElapsed;
      return onElapsed;
    },
    clearTimer: (timerHandle) => {
      if (pendingCallback === timerHandle) {
        pendingCallback = null;
      }
    },
    fire: () => pendingCallback?.(),
  };
}

test("stream success returns the stream result without a second call", async () => {
  let createCallCount = 0;
  const receivedSteps = [];
  const result = await runAnalysisWithFallback(
    { url: "u" },
    {
      streamAnalysis: async (_request, { onStepEvent }) => {
        onStepEvent({ step: "S1", status: "COMPLETED" });
        return "stream-result";
      },
      createAnalysis: async () => {
        createCallCount += 1;
        return "plain-result";
      },
      stallTimeoutMilliseconds: 20_000,
      ...createFakeTimers(),
    },
    { onStepEvent: (step) => receivedSteps.push(step), onFallbackStarted: () => assert.fail() },
  );
  assert.equal(result, "stream-result");
  assert.equal(createCallCount, 0);
  assert.equal(receivedSteps.length, 1);
});

for (const [code, reason] of [
  ["STREAM_UNAVAILABLE", "unavailable"],
  ["NOT_FOUND", "unavailable"],
  ["NETWORK_ERROR", "unavailable"],
  ["STREAM_INTERRUPTED", "interrupted"],
]) {
  test(`${code} falls back once to the plain endpoint (${reason})`, async () => {
    const fallbackReasons = [];
    let createCallCount = 0;
    const result = await runAnalysisWithFallback(
      {},
      {
        streamAnalysis: async () => {
          throw apiError(code);
        },
        createAnalysis: async () => {
          createCallCount += 1;
          return "plain-result";
        },
        stallTimeoutMilliseconds: 20_000,
        ...createFakeTimers(),
      },
      { onStepEvent: () => {}, onFallbackStarted: (r) => fallbackReasons.push(r) },
    );
    assert.equal(result, "plain-result");
    assert.equal(createCallCount, 1);
    assert.deepEqual(fallbackReasons, [reason]);
  });
}

for (const code of ["INVALID_INPUT", "RATE_LIMITED", "LLM_FAILED", "LLM_NOT_CONFIGURED"]) {
  test(`${code} from the server is not retried through the plain endpoint`, async () => {
    await assert.rejects(
      runAnalysisWithFallback(
        {},
        {
          streamAnalysis: async () => {
            throw apiError(code);
          },
          createAnalysis: async () => assert.fail("must not be called"),
          stallTimeoutMilliseconds: 20_000,
          ...createFakeTimers(),
        },
        { onStepEvent: () => {}, onFallbackStarted: () => assert.fail() },
      ),
      { code },
    );
    assert.equal(toFallbackReason(apiError(code)), null);
  });
}

test("a stalled stream is aborted and falls back with reason 'stalled'", async () => {
  const timers = createFakeTimers();
  const fallbackReasons = [];
  let wasAborted = false;
  const runPromise = runAnalysisWithFallback(
    {},
    {
      streamAnalysis: (_request, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            wasAborted = true;
            reject(apiError("NETWORK_ERROR"));
          });
        }),
      createAnalysis: async () => "plain-result",
      stallTimeoutMilliseconds: 20_000,
      ...timers,
    },
    { onStepEvent: () => {}, onFallbackStarted: (r) => fallbackReasons.push(r) },
  );
  timers.fire();
  assert.equal(await runPromise, "plain-result");
  assert.equal(wasAborted, true);
  assert.deepEqual(fallbackReasons, ["stalled"]);
});

test("a failing plain endpoint after fallback surfaces its own error", async () => {
  await assert.rejects(
    runAnalysisWithFallback(
      {},
      {
        streamAnalysis: async () => {
          throw apiError("STREAM_INTERRUPTED");
        },
        createAnalysis: async () => {
          throw apiError("INTERNAL_ERROR");
        },
        stallTimeoutMilliseconds: 20_000,
        ...createFakeTimers(),
      },
      { onStepEvent: () => {}, onFallbackStarted: () => {} },
    ),
    { code: "INTERNAL_ERROR" },
  );
});

test("SSE parser joins chunks split inside an event and skips comments", () => {
  const parser = createServerSentEventParser();
  assert.deepEqual(parser.pushChunk('event: step\ndata: {"step":"S1",'), []);
  assert.deepEqual(parser.pushChunk('"status":"STARTED"}\n\n: keep-alive\n\nevent: res'), [
    { eventName: "step", data: '{"step":"S1","status":"STARTED"}' },
  ]);
  assert.deepEqual(parser.pushChunk('ult\r\ndata: {"analysisId":1}\r\n\r\n'), [
    { eventName: "result", data: '{"analysisId":1}' },
  ]);
});

test("step events light up steps and keep detail after the final response", () => {
  let views = createInitialStepViews();
  assert.equal(views.length, 6);
  views = applyStepEvent(views, { step: "S1", status: "STARTED" });
  assert.equal(views[0].status, "active");
  views = applyStepEvent(views, {
    step: "S1",
    status: "COMPLETED",
    durationMilliseconds: 310,
    resultCount: 1,
    detail: "title + description",
  });
  assert.equal(views[0].status, "done");
  assert.equal(views[0].durationMilliseconds, 310);
  views = applyStepEvent(views, { step: "S2", status: "STARTED" });

  const finishing = toFinishingStepViews(views);
  assert.deepEqual(
    finishing.map((view) => view.status),
    ["done", "active", "pending", "pending", "pending", "pending"],
  );

  const finalViews = toStepViewsFromPipelineSteps(
    [{ step: "S1", label: "Collect", durationMilliseconds: 300, callCount: 1, resultCount: 1, inputTokens: null, outputTokens: null, isSuccess: true }],
    views,
  );
  assert.equal(finalViews[0].detail, "title + description");
  assert.equal(finalViews[0].status, "done");
});

test("unknown step status is ignored and unknown step is appended", () => {
  const views = createInitialStepViews();
  assert.equal(applyStepEvent(views, { step: "S1", status: "WHATEVER" }), views);
  assert.equal(applyStepEvent(views, { step: "S9", status: "STARTED" }).length, 7);
});

test("remote resource keeps the last good data while refetching and on failure", () => {
  let state = createRemoteResourceState({ week: 1 });
  assert.equal(state.isFromSnapshot, true);
  state = reduceRemoteResourceState(state, { type: "failed", error: "down" });
  assert.deepEqual(state.data, { week: 1 });
  assert.equal(state.error, "down");
  state = reduceRemoteResourceState(state, { type: "started" });
  assert.deepEqual(state.data, { week: 1 });
  state = reduceRemoteResourceState(state, { type: "succeeded", data: { week: 2 } });
  assert.deepEqual(state, { data: { week: 2 }, error: null, isFetching: false, isFromSnapshot: false });
});

test("session snapshot round-trips and tolerates broken or blocked storage", () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  assert.equal(writeSessionSnapshot(storage, "k", { id: 7 }, "2026-11-25T00:00:00Z"), true);
  assert.deepEqual(readSessionSnapshot(storage, "k"), { savedAt: "2026-11-25T00:00:00Z", value: { id: 7 } });
  memory.set("broken", "{not json");
  assert.equal(readSessionSnapshot(storage, "broken"), null);
  assert.equal(readSessionSnapshot(storage, "missing"), null);
  assert.equal(readSessionSnapshot(null, "k"), null);
  const fullStorage = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
  assert.equal(writeSessionSnapshot(fullStorage, "k", {}, "t"), false);
});

test("shared input: link from url or text, caption from the rest", () => {
  const isVideoLink = (text) => text.includes("youtube.com/");
  assert.deepEqual(
    toSharedInput({ url: "https://www.youtube.com/shorts/abc", text: null, title: "T" }, isVideoLink),
    { videoUrl: "https://www.youtube.com/shorts/abc", captionText: null },
  );
  assert.deepEqual(
    toSharedInput({ url: null, text: "Watch this https://youtube.com/shorts/abc", title: null }, isVideoLink),
    { videoUrl: "https://youtube.com/shorts/abc", captionText: "Watch this" },
  );
  assert.deepEqual(
    toSharedInput({ url: null, text: "Cafe in Seongsu https://www.instagram.com/reel/x", title: null }, isVideoLink),
    { videoUrl: null, captionText: "Cafe in Seongsu https://www.instagram.com/reel/x" },
  );
  assert.equal(toSharedInput({ url: null, text: " ", title: null }, isVideoLink), null);
});
