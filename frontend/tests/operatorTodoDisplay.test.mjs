// 운영자 할 일 화면 표시용 순수 함수 검사: 조회수 줄여 쓰기, 관련 콘텐츠 차례 고르기·다시 묻기 한도
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCompactViewCount } from "../src/features/operator/todo/todoFormatters.ts";
import {
  applyRelatedContentAnswer,
  applyRelatedContentFailure,
  MAXIMUM_PENDING_ANSWER_COUNT,
  PENDING_RETRY_MILLISECONDS,
  pickNextRelatedContentRequest,
  toRelatedContentView,
} from "../src/features/operator/todo/relatedContentQueue.ts";

test("view counts use 만 units with one decimal below 100만", () => {
  assert.equal(formatCompactViewCount(1_240_000), "124만");
  assert.equal(formatCompactViewCount(980_000), "98만");
  assert.equal(formatCompactViewCount(612_000), "61.2만");
  assert.equal(formatCompactViewCount(455_000), "45.5만");
  assert.equal(formatCompactViewCount(388_000), "38.8만");
  assert.equal(formatCompactViewCount(10_000), "1만");
  assert.equal(formatCompactViewCount(1_235_000), "124만");
  assert.equal(formatCompactViewCount(999_960), "100만");
  assert.equal(formatCompactViewCount(123_456_789), "12,346만");
});

test("view counts under 10,000 keep the plain number", () => {
  assert.equal(formatCompactViewCount(9_999), "9,999");
  assert.equal(formatCompactViewCount(512), "512");
  assert.equal(formatCompactViewCount(0), "0");
});

const okAnswer = (items) => ({ status: "ok", items });
const sameItem = {
  id: "1",
  title: "익선동 한옥거리",
  relation: "same",
  reason: "같은 곳",
  url: null,
};

test("names without an answer are asked in page order", () => {
  assert.deepEqual(pickNextRelatedContentRequest(["가", "나", "다"], {}, 0), {
    name: "가",
    waitMilliseconds: 0,
  });
  const entries = {
    가: applyRelatedContentAnswer(undefined, okAnswer([sameItem]), 0),
  };
  assert.equal(pickNextRelatedContentRequest(["가", "나", "다"], entries, 0).name, "나");
});

test("a pending answer waits and is asked again after the others", () => {
  const pendingEntry = applyRelatedContentAnswer(
    undefined,
    { status: "pending", items: [] },
    1_000,
  );
  assert.deepEqual(toRelatedContentView(pendingEntry), { phase: "loading" });
  const entries = { 가: pendingEntry };
  // 아직 묻지 않은 이름이 먼저
  assert.equal(pickNextRelatedContentRequest(["가", "나"], entries, 1_000).name, "나");
  const allAsked = {
    ...entries,
    나: applyRelatedContentAnswer(undefined, { status: "notFound", items: [] }, 1_000),
  };
  assert.deepEqual(pickNextRelatedContentRequest(["가", "나"], allAsked, 3_000), {
    name: "가",
    waitMilliseconds: 1_000 + PENDING_RETRY_MILLISECONDS - 3_000,
  });
});

test("pending answers stop after the cap and the cell is hidden", () => {
  let entry;
  for (let count = 0; count < MAXIMUM_PENDING_ANSWER_COUNT; count += 1) {
    entry = applyRelatedContentAnswer(entry, { status: "pending", items: [] }, 0);
    assert.equal(toRelatedContentView(entry).phase, "loading");
  }
  entry = applyRelatedContentAnswer(entry, { status: "pending", items: [] }, 0);
  assert.deepEqual(toRelatedContentView(entry), { phase: "hidden" });
  assert.equal(pickNextRelatedContentRequest(["가"], { 가: entry }, 0), null);
});

test("answers map to ready, empty or hidden and finish the queue", () => {
  assert.deepEqual(
    toRelatedContentView(applyRelatedContentAnswer(undefined, okAnswer([sameItem]), 0)),
    { phase: "ready", items: [sameItem] },
  );
  assert.deepEqual(
    toRelatedContentView(applyRelatedContentAnswer(undefined, okAnswer([]), 0)),
    { phase: "empty" },
  );
  assert.deepEqual(
    toRelatedContentView(
      applyRelatedContentAnswer(undefined, { status: "notFound", items: [] }, 0),
    ),
    { phase: "empty" },
  );
  assert.deepEqual(
    toRelatedContentView(
      applyRelatedContentAnswer(undefined, { status: "unavailable", items: [] }, 0),
    ),
    { phase: "hidden" },
  );
  assert.deepEqual(toRelatedContentView(applyRelatedContentFailure()), {
    phase: "hidden",
  });
  assert.deepEqual(toRelatedContentView(undefined), { phase: "loading" });
  const done = { 가: applyRelatedContentFailure() };
  assert.equal(pickNextRelatedContentRequest(["가"], done, 0), null);
});

test("sidebar legacy links point at sections of the legacy dashboard", async () => {
  const { legacySectionLinks } = await import(
    "../src/features/operator/operatorNavigation.ts"
  );
  const { sectionLinks } = await import(
    "../src/features/dashboard/dashboardNavigation.ts"
  );
  const legacySectionIds = new Set(sectionLinks.map((link) => link.sectionId));
  assert.deepEqual(
    legacySectionLinks.map((link) => link.sectionId),
    ["places", "themes", "cost", "saved", "evaluation", "engine"],
  );
  assert.ok(legacySectionLinks.every((link) => legacySectionIds.has(link.sectionId)));
});
