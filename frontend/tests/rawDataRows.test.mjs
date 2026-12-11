// "전체 데이터": 있는 값만 경로 라벨로
import assert from "node:assert/strict";
import { test } from "node:test";
import { toRawDataRows } from "../src/core/toRawDataRows.ts";

test("every present value becomes a labelled row and empty values are skipped", () => {
  const rows = toRawDataRows({ id: "a", score: 0, isFree: false, address: null, tags: [], lines: ["1", "2"], places: [{ title: "가" }] });
  assert.deepEqual(rows, [
    { label: "id", valueText: "a" },
    { label: "score", valueText: "0" },
    { label: "isFree", valueText: "false" },
    { label: "lines", valueText: "1, 2" },
    { label: "places[0].title", valueText: "가" },
  ]);
  assert.deepEqual(toRawDataRows({ cityNow: null, transit: undefined }), []);
});
