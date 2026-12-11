// 결과 화면 표시 로직 검사: 단계 요약 문장(언어 중립 값 > 화면 언어), 영상 제목 정리, 건너뛴 단계, 보관 결과 지우기
import assert from "node:assert/strict";
import { test } from "node:test";
import { removeSessionSnapshot } from "../src/core/sessionSnapshot.ts";
import { toStepViewsFromPipelineSteps } from "../src/features/traveler/pipelineStepViews.ts";
import { toCleanVideoTitle } from "../src/features/traveler/toCleanVideoTitle.ts";
import { toStepDetailText } from "../src/features/traveler/toStepDetailText.ts";
import { stepDetailMessagesEnglish } from "../src/i18n/stepDetailMessagesEnglish.ts";
import { stepDetailMessagesKorean } from "../src/i18n/stepDetailMessagesKorean.ts";

const pipelineStep = (overrides) => ({
  step: "S1",
  label: "Collect video text",
  durationMilliseconds: 120,
  callCount: 1,
  resultCount: 1,
  inputTokens: null,
  outputTokens: null,
  isSuccess: true,
  detail: "46 characters of video text",
  ...overrides,
});

test("step detail is written in the screen language from language-neutral facts", () => {
  assert.equal(
    toStepDetailText({ characterCount: 46, hasThumbnail: true }, "46 characters of video text, thumbnail", stepDetailMessagesKorean),
    "영상 글 46자 읽음 · 썸네일 포함",
  );
  assert.equal(
    toStepDetailText({ placeNames: ["감꽃당", "경복궁", "광장시장"], placeCount: 3 }, null, stepDetailMessagesEnglish),
    "3 places: 감꽃당, 경복궁, 광장시장",
  );
  assert.equal(
    toStepDetailText({ candidateCount: 15, retrievalMode: "HYBRID" }, "15 candidates (HYBRID)", stepDetailMessagesEnglish),
    "15 official candidates · meaning + keyword search",
  );
  assert.equal(
    toStepDetailText({ matchedCount: 3, placeCount: 3 }, null, stepDetailMessagesEnglish),
    "3 of 3 matched",
  );
  assert.equal(
    toStepDetailText({ liveCount: 2, sampleCount: 0 }, "2 live, 0 demo", stepDetailMessagesEnglish),
    "crowd: 2 live",
  );
});

test("sample crowd counts from an older saved result are never shown", () => {
  assert.equal(
    toStepDetailText({ liveCount: 0, sampleCount: 3, fallbacks: ["DEMO_CROWD"] }, "0 live, 3 demo; fallback: sample crowd data", stepDetailMessagesKorean),
    undefined,
  );
});

test("step detail names fallbacks once and falls back to server text without facts", () => {
  assert.equal(
    toStepDetailText(
      { candidateCount: 4, retrievalMode: "KEYWORD_ONLY", fallbacks: ["KEYWORD_ONLY_RETRIEVAL"], isTimeLimited: true },
      null,
      stepDetailMessagesKorean,
    ),
    "공식 후보 4건 · 키워드 검색만 · 시간 한도에 맞춰 줄여서 처리",
  );
  assert.equal(
    toStepDetailText({ matchedCount: 1, placeCount: 2, fallbacks: ["RULE_BASED_JUDGE"] }, null, stepDetailMessagesKorean),
    "2곳 중 1곳 일치 · AI 대신 규칙으로 판정",
  );
  assert.equal(toStepDetailText(null, "saved detail", stepDetailMessagesKorean), "saved detail");
  assert.equal(toStepDetailText(undefined, null, stepDetailMessagesKorean), undefined);
  assert.equal(
    toStepDetailText({ placeNames: [], placeCount: 0 }, "no place found", stepDetailMessagesKorean),
    "서울 장소를 찾지 못함",
  );
});

test("video title drops hashtags and is shortened with an ellipsis", () => {
  assert.equal(toCleanVideoTitle("Seoul day 2 #seoul #seoultravel #koreatrip"), "Seoul day 2");
  assert.equal(toCleanVideoTitle("#서울여행 #shorts"), null);
  assert.equal(toCleanVideoTitle(null), null);
  const longTitle = toCleanVideoTitle("가".repeat(120));
  assert.equal(Array.from(longTitle).length, 71);
  assert.ok(longTitle.endsWith("…"));
});

test("steps that never ran are shown as skipped, not completed", () => {
  const stepViews = toStepViewsFromPipelineSteps([
    pipelineStep({ step: "S1" }),
    pipelineStep({ step: "S2", detail: "no place found", resultCount: 0 }),
    pipelineStep({ step: "S3", durationMilliseconds: 0, callCount: 0, resultCount: 0, detail: null }),
  ]);
  assert.deepEqual(
    stepViews.map((view) => view.status),
    ["done", "done", "skipped"],
  );
  assert.equal(stepViews[2].durationMilliseconds, null);
  assert.equal(stepViews[2].resultCount, null);
});

test("stored result can be removed and a storage without removeItem is ignored", () => {
  const storedTextByKey = new Map([["seoulit.lastAnalysis", "{}"]]);
  const storage = {
    getItem: (key) => storedTextByKey.get(key) ?? null,
    setItem: (key, value) => storedTextByKey.set(key, value),
    removeItem: (key) => storedTextByKey.delete(key),
  };
  removeSessionSnapshot(storage, "seoulit.lastAnalysis");
  assert.equal(storage.getItem("seoulit.lastAnalysis"), null);
  assert.doesNotThrow(() => removeSessionSnapshot(null, "seoulit.lastAnalysis"));
  assert.doesNotThrow(() =>
    removeSessionSnapshot({ getItem: () => null, setItem: () => {} }, "seoulit.lastAnalysis"),
  );
});
