import test from "node:test";
import assert from "node:assert/strict";
import { paceSteps } from "../src/core/loadingPace.ts";
import { isRepeatedText } from "../src/core/isRepeatedText.ts";

const allDone = [{ status: "done" }, { status: "done" }];

test("reveals finished steps over the minimum loading time", () => {
  assert.deepEqual(paceSteps(allDone, 0).map((step) => step.status), ["active", "pending"]);
  assert.deepEqual(paceSteps(allDone, 5_000).map((step) => step.status), ["done", "active"]);
  assert.deepEqual(paceSteps(allDone, 10_000).map((step) => step.status), ["done", "done"]);
});

test("treats the same words with different marks as repeated", () => {
  assert.equal(isRepeatedText("1. STARFiELD LiBRARY 별마당도서관", ["1. STARFiELD LiBRARY", "별마당도서관"]), true);
  assert.equal(isRepeatedText("책 구경", ["별마당도서관"]), false);
});
