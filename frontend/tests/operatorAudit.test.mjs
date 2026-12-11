import assert from "node:assert/strict";
import { test } from "node:test";
import { isNewlyAppeared, isSmallSample, toGrowthText, toMultipleLabel } from "../src/features/operator/areas/areaGrowth.ts";
import { toGrowthIndicator, toNewlyAppearedRanking, toRisingRanking } from "../src/features/operator/areas/areaDisplay.ts";
import { mergeAreaPlacesByName, mergeTopPlacesByName, normalizePlaceName } from "../src/features/operator/placeNameMerge.ts";
import { toKoreanNeighborhoodName } from "../src/features/operator/todo/neighborhoodLabel.ts";
import { toWeekRelativeLabel } from "../src/features/dashboard/weekRelativeLabel.ts";

const area = (name, previousVideoCount, recentVideoCount, isRising = false) => ({
  name, previousVideoCount, recentVideoCount, isRising, videoCount: previousVideoCount + recentVideoCount,
  multiple: Math.round((recentVideoCount / Math.max(previousVideoCount, 1)) * 10) / 10,
});

test("새로 등장은 이전 4주가 0인 지역, 표본 적음은 최근 4주 1~2개", () => {
  assert.equal(isNewlyAppeared(area("a", 0, 5)), true);
  assert.equal(isNewlyAppeared(area("a", 1, 5)), false);
  assert.equal(isNewlyAppeared(area("a", 0, 0)), false);
  assert.equal(isSmallSample(area("a", 4, 2)), true);
  assert.equal(isSmallSample(area("a", 4, 3)), false);
  assert.equal(isSmallSample(area("a", 4, 0)), false);
});

test("배수 자리: 표본 적음 > 새로 등장 > 배수", () => {
  assert.equal(toMultipleLabel(area("a", 4, 2)), "표본 적음");
  assert.equal(toMultipleLabel(area("a", 0, 1)), "표본 적음");
  assert.equal(toMultipleLabel(area("a", 0, 9)), "새로 등장");
  assert.equal(toMultipleLabel(area("a", 3, 6)), "×2.0");
  assert.equal(toGrowthText(area("a", 4, 2)), "표본 적음 (-2)");
});

test("표의 ▲는 급상승에만, 영상이 충분히 줄면 ▼", () => {
  assert.equal(toGrowthIndicator(area("a", 3, 6, true)), "up");
  assert.equal(toGrowthIndicator(area("a", 3, 4, false)), "none");
  assert.equal(toGrowthIndicator(area("a", 9, 4, false)), "down");
  assert.equal(toGrowthIndicator(area("a", 9, 2, false)), "none");
});

test("새로 등장 순위는 이전 0, 최근 3개 이상만 최근 영상 많은 순, 급상승 순위와 겹치지 않음", () => {
  const areas = [area("x", 0, 9), area("y", 0, 2), area("z", 0, 12), area("r", 3, 8, true), area("n", 5, 5)];
  assert.deepEqual(toNewlyAppearedRanking(areas).map((a) => a.name), ["z", "x"]);
  assert.deepEqual(toRisingRanking(areas).map((a) => a.name), ["r"]);
});

test("장소 이름 정규화는 공백·기호·대소문자를 무시한다", () => {
  assert.equal(normalizePlaceName("별마당 도서관"), normalizePlaceName("별마당도서관"));
  assert.equal(normalizePlaceName("Gwangjang Market"), normalizePlaceName("gwangjang-market"));
  assert.notEqual(normalizePlaceName("북촌한옥마을"), normalizePlaceName("북촌"));
});

test("지역 대표 장소: 같은 이름은 영상·조회수를 합치고 키를 모은다", () => {
  const merged = mergeAreaPlacesByName([
    { placeKey: "a", displayName: "광장시장", category: "시장", videoCount: 11, viewCount: 100 },
    { placeKey: "b", displayName: "경복궁", category: null, videoCount: 7, viewCount: 50 },
    { placeKey: "c", displayName: "광장 시장", category: "시장", videoCount: 6, viewCount: 40 },
  ]);
  assert.deepEqual(merged.map((p) => [p.displayName, p.videoCount, p.viewCount, p.placeKeys]), [
    ["광장시장", 17, 140, ["a", "c"]],
    ["경복궁", 7, 50, ["b"]],
  ]);
});

test("TOP 장소: 같은 이름은 점수·영상·제출을 합치고 근거 영상은 중복 없이", () => {
  const evidence = (id) => ({ placeMentionId: id });
  const place = (placeKey, displayName, interestScore, videoCount, evidenceVideos, languageShare) => ({
    rank: 1, placeKey, displayName, category: "cafe", interestScore, videoCount, submittedCount: 1,
    languageShare, isInVisitSeoul: true, missingLanguages: [], evidenceVideos,
  });
  const [merged, other] = mergeTopPlacesByName([
    place("a", "별마당 도서관", 30, 3, [evidence(1), evidence(2)], { en: 1 }),
    place("b", "별마당도서관", 50, 1, [evidence(2), evidence(3)], { ja: 1 }),
    place("c", "코엑스", 10, 1, [], { en: 1 }),
  ]);
  assert.equal(merged.placeKey, "b");
  assert.equal(merged.interestScore, 80);
  // 합 4 - 겹친 영상 1 (근거 2번이 두 곳에 있음)
  assert.equal(merged.videoCount, 3);
  assert.equal(merged.submittedCount, 2);
  assert.deepEqual(merged.evidenceVideos.map((v) => v.placeMentionId), [1, 2, 3]);
  assert.deepEqual(merged.languageShare, { en: 0.75, ja: 0.25 });
  assert.equal(other.placeKey, "c");
});

test("TOP 장소: 비짓서울 상태는 등록이 확인된 쪽 기준, 같은 영상 주소는 한 번만 센다", () => {
  const evidence = (id, videoUrl, source = "COLLECTED", viewCount = null) => ({ placeMentionId: id, videoUrl, source, viewCount, isMarkedMismatch: false });
  const place = (placeKey, interestScore, videoCount, isInVisitSeoul, missingLanguages, evidenceVideos) => ({
    rank: 1, placeKey, displayName: "북촌한옥마을", category: "attraction", interestScore, videoCount, submittedCount: 0,
    languageShare: { en: 1 }, isInVisitSeoul, missingLanguages, evidenceVideos,
  });
  const [merged] = mergeTopPlacesByName([
    place("a", 50, 3, false, [], [evidence(1, "https://y/1"), evidence(2, "https://y/2", "SUBMITTED", 10)]),
    place("b", 20, 2, true, ["ja"], [evidence(3, "https://y/2", "SUBMITTED", 10), evidence(4, "https://y/4")]),
  ]);
  assert.equal(merged.placeKey, "a"); // 점수 높은 쪽이 대표
  assert.equal(merged.isInVisitSeoul, true); // 등록 확인된 쪽 기준
  assert.deepEqual(merged.missingLanguages, ["ja"]);
  assert.equal(merged.videoCount, 4); // 3 + 2 - 겹친 영상 1
  assert.equal(merged.submittedCount, 0);
  assert.deepEqual(merged.evidenceVideos.map((video) => video.placeMentionId), [1, 2, 4]);
  // 어느 쪽도 등록 확인이 없으면 비짓서울에 없음 그대로
  const [unregistered] = mergeTopPlacesByName([place("c", 5, 1, false, [], []), place("d", 4, 1, false, [], [])]);
  assert.equal(unregistered.isInVisitSeoul, false);
  // 이름이 다른 장소는 합치지 않음
  assert.equal(mergeTopPlacesByName([place("e", 5, 1, true, [], []), { ...place("f", 4, 1, true, [], []), displayName: "북촌 한옥 카페" }]).length, 2);
});

test("동네 이름은 한국어로, 모르면 그대로", () => {
  assert.equal(toKoreanNeighborhoodName("Myeongdong"), "명동");
  assert.equal(toKoreanNeighborhoodName("Anguk"), "안국");
  assert.equal(toKoreanNeighborhoodName("Ikseon-dong"), "익선동");
  assert.equal(toKoreanNeighborhoodName("성수"), "성수");
  assert.equal(toKoreanNeighborhoodName("Unknownville"), "Unknownville");
});

test("지난주는 끝난 주만, 오늘이 든 주는 이번 주", () => {
  assert.equal(toWeekRelativeLabel("2026-12-07", "2026-12-13", "2026-12-12"), "이번 주");
  assert.equal(toWeekRelativeLabel("2026-12-07", "2026-12-13", "2026-12-13"), "이번 주");
  assert.equal(toWeekRelativeLabel("2026-12-07", "2026-12-13", "2026-12-14"), "지난주");
  assert.equal(toWeekRelativeLabel("2026-11-30", "2026-12-06", "2026-12-12"), "지난주");
  assert.equal(toWeekRelativeLabel("2026-11-23", "2026-11-29", "2026-12-12"), null);
});
