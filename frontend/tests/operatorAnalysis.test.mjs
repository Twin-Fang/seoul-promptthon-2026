// 콘텐츠 분석 순수 함수 검사: 100 환산, 거르기·정렬, 조회수 합, 언어 상위, 언어판 비교, 채널 집계
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findHighestInterestScore,
  formatViewCount,
  selectTopPlaceRows,
  sumTotalViewCount,
  toInterestIndex,
  toLanguageGapRows,
  toTopChannels,
  toTopLanguageCodes,
  toVisitSeoulStatus,
} from "../src/features/operator/analysis/analysisData.ts";

function place(placeKey, overrides = {}) {
  return {
    rank: 1,
    placeKey,
    displayName: placeKey,
    category: "cafe",
    interestScore: 10,
    videoCount: 1,
    submittedCount: 0,
    languageShare: { en: 1 },
    isInVisitSeoul: true,
    missingLanguages: [],
    evidenceVideos: [],
    ...overrides,
  };
}

function video(id, channelTitle, viewCount, extra = {}) {
  return { placeMentionId: id, videoTitle: null, videoUrl: null, channelTitle, evidence: null, source: "SAMPLE", viewCount, isMarkedMismatch: false, analyzedAt: null, ...extra };
}

const allFilter = { category: "all", language: "all", visitSeoul: "all" };

test("관심 지수는 최고 점수를 100 으로 환산한다", () => {
  assert.equal(toInterestIndex(27.4, 27.4), 100);
  assert.equal(toInterestIndex(13.7, 27.4), 50);
  assert.equal(toInterestIndex(5, 0), 0);
  assert.equal(findHighestInterestScore([place("a", { interestScore: 3 }), place("b", { interestScore: 9 })]), 9);
  assert.equal(findHighestInterestScore([]), 0);
});

test("조회수는 만 단위로 줄이고 오매칭 영상은 합에서 뺀다", () => {
  assert.equal(formatViewCount(9500), "9,500");
  assert.equal(formatViewCount(810000), "81만");
  assert.equal(formatViewCount(10530000), "1,053만");
  const withVideos = place("a", {
    evidenceVideos: [video(1, "c", 100000), video(2, "c", 50000, { isMarkedMismatch: true }), video(3, "c", null)],
  });
  assert.equal(sumTotalViewCount([withVideos, place("b", { evidenceVideos: [video(4, "d", 20000)] })]), 120000);
});

test("언어 상위는 비중 큰 순으로 자른다", () => {
  assert.deepEqual(toTopLanguageCodes({ en: 0.2, ja: 0.5, zh: 0.2, ru: 0.1 }), ["ja", "en", "zh"]);
  assert.deepEqual(toTopLanguageCodes({ en: 1, ja: 0 }), ["en"]);
});

test("비짓서울 상태는 없음, 번역 필요, 등록됨 순으로 가른다", () => {
  assert.equal(toVisitSeoulStatus(place("a", { isInVisitSeoul: false })), "missing");
  assert.equal(toVisitSeoulStatus(place("a", { missingLanguages: ["ja"] })), "needsTranslation");
  assert.equal(toVisitSeoulStatus(place("a")), "registered");
});

test("거르기와 정렬과 개수 제한", () => {
  const places = [
    place("low", { interestScore: 1, category: "cafe" }),
    place("high", { interestScore: 9, category: "street", languageShare: { ja: 1 }, isInVisitSeoul: false }),
    place("mid", { interestScore: 5, category: "cafe" }),
  ];
  assert.deepEqual(selectTopPlaceRows(places, allFilter).map((row) => row.placeKey), ["high", "mid", "low"]);
  assert.deepEqual(selectTopPlaceRows(places, { ...allFilter, category: "cafe" }).map((row) => row.placeKey), ["mid", "low"]);
  assert.deepEqual(selectTopPlaceRows(places, { ...allFilter, language: "ja" }).map((row) => row.placeKey), ["high"]);
  assert.deepEqual(selectTopPlaceRows(places, { ...allFilter, visitSeoul: "missingOnly" }).map((row) => row.placeKey), ["high"]);
  assert.equal(selectTopPlaceRows(places, allFilter, 2).length, 2);
});

test("언어판 비교는 영상 비중과 갖춘 비율의 차이를 구한다", () => {
  const report = {
    videoCounts: { total: 100, byLanguage: { en: 60, ja: 30, ms: 10 } },
    topPlaces: [
      place("a", { missingLanguages: ["ja"] }),
      place("b", { missingLanguages: ["zh-CN"] }),
      place("c", { isInVisitSeoul: false }),
    ],
  };
  const [english, japanese, malay] = toLanguageGapRows(report);
  assert.equal(english.editionShareRatio, 1);
  assert.equal(english.isHighlighted, false);
  assert.equal(japanese.editionShareRatio, 0.5);
  assert.equal(japanese.gapPoints, -20);
  // 언어판이 없는 언어는 0
  assert.equal(malay.editionShareRatio, 0);
  assert.equal(malay.gapPoints, 10);
  assert.equal(malay.isHighlighted, true);
  assert.deepEqual(toLanguageGapRows({ videoCounts: { total: 0, byLanguage: {} }, topPlaces: [] }), []);
});

test("채널은 영상 수와 조회수 합으로 모으고 같은 영상은 한 번만 센다", () => {
  const sharedVideo = video(1, "A", 100, { videoUrl: "https://example.com/v1" });
  const places = [
    place("x", { evidenceVideos: [sharedVideo, video(2, "B", 500)] }),
    place("y", { evidenceVideos: [{ ...sharedVideo, placeMentionId: 3 }, video(4, null, 900), video(5, "A", 50)] }),
  ];
  assert.deepEqual(toTopChannels(places), [
    { channelTitle: "B", videoCount: 1, viewCount: 500 },
    { channelTitle: "A", videoCount: 2, viewCount: 150 },
  ]);
  assert.equal(toTopChannels(places, 1).length, 1);
});
