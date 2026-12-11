// 화면 경로 검사: 결과 ID <> 결과 주소
import assert from "node:assert/strict";
import { test } from "node:test";
import { readShareIdFromPath, toSharedResultPath } from "../src/core/routes.ts";

test("a result has one address built from its share id", () => {
  assert.equal(toSharedResultPath("mockShare0000001"), "/r/mockShare0000001");
  assert.equal(readShareIdFromPath("/r/mockShare0000001"), "mockShare0000001");
  assert.equal(readShareIdFromPath(toSharedResultPath("a b/c")), "a b/c");
});

test("other addresses are not result addresses", () => {
  assert.equal(readShareIdFromPath("/"), null);
  assert.equal(readShareIdFromPath("/r/"), null);
  assert.equal(readShareIdFromPath("/admin"), null);
});
