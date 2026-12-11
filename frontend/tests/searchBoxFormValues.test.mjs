// 결과 화면 머리줄 칸에는 검색한 링크(없으면 입력한 설명)가 그대로 떠 있어야 함 (#182)
import assert from "node:assert/strict";
import { test } from "node:test";
import { toSearchBoxFormValues } from "../src/features/traveler/toSearchBoxFormValues.ts";

test("shows the submitted link", () => {
  assert.deepEqual(toSearchBoxFormValues({ videoUrl: "https://youtube.com/shorts/abc", captionText: null }), {
    videoUrl: "https://youtube.com/shorts/abc",
    captionText: "",
  });
});

test("link wins over caption when both were submitted", () => {
  assert.equal(toSearchBoxFormValues({ videoUrl: "https://youtu.be/abc", captionText: "성수 카페" }).videoUrl, "https://youtu.be/abc");
});

test("shows the typed description when there is no link", () => {
  assert.equal(toSearchBoxFormValues({ videoUrl: null, captionText: "성수 카페" }).videoUrl, "성수 카페");
  assert.equal(toSearchBoxFormValues({ videoUrl: "", captionText: "성수 카페" }).videoUrl, "성수 카페");
});

test("stays empty before any search", () => {
  assert.deepEqual(toSearchBoxFormValues(null), { videoUrl: "", captionText: "" });
  assert.deepEqual(toSearchBoxFormValues(undefined), { videoUrl: "", captionText: "" });
});
