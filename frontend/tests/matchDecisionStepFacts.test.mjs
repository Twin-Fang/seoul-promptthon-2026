// 판정 과정 4단계 줄 값 검사: 후보 수와 선택 수
import assert from "node:assert/strict";
import { test } from "node:test";
import { toMatchDecisionStepFacts } from "../src/features/traveler/toMatchDecisionStepFacts.ts";

const candidate = (isChosen) => ({
  contentId: "c",
  title: "t",
  address: null,
  source: "VECTOR",
  similarity: 0.5,
  isChosen,
});

test("counts candidates and chosen ones", () => {
  assert.deepEqual(
    toMatchDecisionStepFacts([candidate(true), candidate(false), candidate(false)]),
    { candidateCount: 3, chosenCount: 1, hasChosen: true },
  );
});

test("no chosen candidate is reported as such", () => {
  assert.deepEqual(toMatchDecisionStepFacts([candidate(false)]), {
    candidateCount: 1,
    chosenCount: 0,
    hasChosen: false,
  });
});
