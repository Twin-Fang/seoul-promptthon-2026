// 홈 검색창 한 칸 입력 해석 검사: 링크인지 설명 글인지
import assert from "node:assert/strict";
import { test } from "node:test";
import { toHeroSearchInput as parse } from "../src/features/home/toHeroSearchInput.ts";
import { isYouTubeLink } from "../src/features/traveler/isYouTubeLink.ts";

const toHeroSearchInput = (text) => parse(text, isYouTubeLink);

test("blank input is rejected as empty", () => {
  assert.deepEqual(toHeroSearchInput("   "), { problem: "empty" });
});

test("a YouTube link becomes a video url, with or without the scheme", () => {
  assert.deepEqual(toHeroSearchInput(" https://youtube.com/shorts/abc123 "), {
    videoUrl: "https://youtube.com/shorts/abc123",
    captionText: null,
  });
  assert.deepEqual(toHeroSearchInput("youtube.com/shorts/abc123"), {
    videoUrl: "https://youtube.com/shorts/abc123",
    captionText: null,
  });
});

test("a link to another site is rejected", () => {
  assert.deepEqual(toHeroSearchInput("https://example.com/video"), {
    problem: "unsupportedLink",
  });
});

test("any other text is searched as a description", () => {
  assert.deepEqual(toHeroSearchInput("안국역 근처 한옥 카페"), {
    videoUrl: null,
    captionText: "안국역 근처 한옥 카페",
  });
});

test("a caption that contains a link stays a caption", () => {
  const caption = "광장시장 최고 https://example.com";
  assert.deepEqual(toHeroSearchInput(caption), {
    videoUrl: null,
    captionText: caption,
  });
});
