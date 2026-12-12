import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isNewlyAppearedForRanking } from "../src/features/operator/areas/areaDisplay.ts";
import { toMostFeaturedAreas, toTrendingAreas } from "../src/features/operator/trend/trendSummary.ts";

const area = (name, videoCount, previousVideoCount = 0, recentVideoCount = videoCount, isRising = false) => ({
  name, videoCount, previousVideoCount, recentVideoCount, isRising, multiple: 1,
});

test("most featured areas are sorted by video count, skip empty areas and respect the limit", () => {
  const areas = { isAvailable: true, areas: [area("b", 2), area("a", 5), area("empty", 0), area("c", 5), area("d", 1)] };
  assert.deepEqual(toMostFeaturedAreas(areas).map((entry) => entry.name), ["a", "c", "b", "d"]);
  assert.deepEqual(toMostFeaturedAreas(areas, 2).map((entry) => entry.name), ["a", "c"]);
});

test("most featured areas are empty when the area data is not available", () => {
  assert.deepEqual(toMostFeaturedAreas(null), []);
  assert.deepEqual(toMostFeaturedAreas({ isAvailable: false, areas: [] }), []);
});

test("an area seen once is not trending but still appears in the most featured list", () => {
  const areas = { isAvailable: true, areas: [area("명동", 1)] };
  assert.deepEqual(toTrendingAreas(areas), []);
  assert.deepEqual(toMostFeaturedAreas(areas).map((entry) => entry.name), ["명동"]);
});

test("newly appeared minimum matches the briefing digest of the backend", () => {
  const javaSource = readFileSync(
    new URL("../../backend/src/main/java/kr/twinfang/seoulit/operator/OperatorBriefingDigestBuilder.java", import.meta.url),
    "utf8",
  );
  const backendMinimum = Number(/NEWLY_APPEARED_MINIMUM_RECENT_VIDEO_COUNT = (\d+);/.exec(javaSource)?.[1]);
  assert.ok(backendMinimum >= 1);
  assert.equal(isNewlyAppearedForRanking(area("x", backendMinimum - 1)), false);
  assert.equal(isNewlyAppearedForRanking(area("x", backendMinimum)), true);
});
