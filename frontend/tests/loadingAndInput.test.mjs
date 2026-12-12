import assert from "node:assert/strict";
import { test } from "node:test";
import { hasScrolledPastThreshold } from "../src/core/useHasScrolledPastTop.ts";
import { floatingPillSurfaceClassName, toFloatingBarSurfaceClassName } from "../src/design/floatingBarSurface.ts";
import { toHeroSearchInput as parse } from "../src/features/home/toHeroSearchInput.ts";
import { isYouTubeLink } from "../src/features/traveler/isYouTubeLink.ts";
import { paceSteps } from "../src/core/loadingPace.ts";
import { isRepeatedText } from "../src/core/isRepeatedText.ts";
import { MAXIMUM_REVEAL_MILLISECONDS, shouldStartReveal, toRevealStepMilliseconds } from "../src/features/traveler/sceneReveal.ts";
import { toInspirationLabel } from "../src/features/home/toInspirationLabel.ts";
import { buildMockInspirations } from "../src/api/mock/mockInspirationFixture.ts";
import { landingMessagesKorean } from "../src/i18n/landingMessagesKorean.ts";
import { toSharedResultPath } from "../src/core/routes.ts";
import { readFileSync } from "node:fs";
import { toTypingFrame } from "../src/features/home/toTypingFrame.ts";
import { applyStepEvent, createInitialStepViews, toEstimatedStepViews, toFinishingStepViews } from "../src/features/traveler/pipelineStepViews.ts";
import { toWaitingChecklistRows } from "../src/features/traveler/toWaitingChecklistRows.ts";
import { toWaitingStages } from "../src/features/traveler/waitingStages.ts";
import { mergeTimelineResponse, toTimelineTrackData, withoutTimelineImages } from "../src/core/videoTimelineData.ts";
import { findActiveSegmentIndex, formatClockText, toPercentOfDuration } from "../src/core/timelineMath.ts";

// floatingBarSurface
{
// 스크롤 머리줄 전환 검사: 기준 판정, 면 클래스(알약 <-> 평면)

test("기준 이하로 내려가면 스크롤되지 않은 것으로 본다", () => {
  assert.equal(hasScrolledPastThreshold(0, 8), false);
  assert.equal(hasScrolledPastThreshold(8, 8), false);
  assert.equal(hasScrolledPastThreshold(9, 8), true);
});

test("스크롤 후에는 반투명 블러 알약 클래스를 쓴다", () => {
  const className = toFloatingBarSurfaceClassName(true);
  for (const token of floatingPillSurfaceClassName.split(" ")) {
    assert.ok(className.includes(token), token);
  }
});

test("맨 위에서는 투명·그림자 없음, 전환은 토큰만 쓴다", () => {
  const className = toFloatingBarSurfaceClassName(false);
  assert.ok(className.includes("bg-transparent") && className.includes("shadow-none"));
  assert.ok(className.includes("--seoulit-duration-base"));
});
}

// heroSearchInput
{
// 홈 검색창 한 칸 입력 해석 검사: 링크인지 설명 글인지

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
}

// loadingPace
{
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
}

// sceneReveal
{
// 장면 장소 하나씩 보여주는 연출: 간격 계산과 시작 조건

test("toRevealStepMilliseconds", () => {
  assert.equal(toRevealStepMilliseconds(0), 0);
  assert.equal(toRevealStepMilliseconds(1), 600);
  assert.equal(toRevealStepMilliseconds(2), 600);
  assert.equal(toRevealStepMilliseconds(5), 333);
  assert.equal(toRevealStepMilliseconds(10), 181);
  for (let placeCount = 1; placeCount <= 30; placeCount += 1) {
    assert.ok(
      (placeCount + 1) * toRevealStepMilliseconds(placeCount) <=
        MAXIMUM_REVEAL_MILLISECONDS,
    );
  }
});

test("shouldStartReveal", () => {
  const base = {
    wasReadingScenes: true,
    isReadingScenes: false,
    newPlaceCount: 2,
    isMotionReduced: false,
  };
  assert.equal(shouldStartReveal(base), true);
  assert.equal(shouldStartReveal({ ...base, wasReadingScenes: false }), false);
  assert.equal(shouldStartReveal({ ...base, newPlaceCount: 0 }), false);
  assert.equal(shouldStartReveal({ ...base, isMotionReduced: true }), false);
  assert.equal(shouldStartReveal({ ...base, isReadingScenes: true }), false);
});
}

// typingFrame
{
// 타이핑 반복 애니메이션 계산 검사: 몇 번째 문장의 몇 글자가 보이는지

// 문장당 틱 수 = 글자 수 + 머무는 틱 3
const texts = ["ab", "경복궁"];

test("characters appear one per tick", () => {
  assert.deepEqual(toTypingFrame(texts, 0, 3), { textIndex: 0, visibleText: "", isComplete: false });
  assert.deepEqual(toTypingFrame(texts, 1, 3), { textIndex: 0, visibleText: "a", isComplete: false });
  assert.deepEqual(toTypingFrame(texts, 2, 3), { textIndex: 0, visibleText: "ab", isComplete: true });
});

test("the full text is held, then the next text starts", () => {
  assert.equal(toTypingFrame(texts, 4, 3).visibleText, "ab");
  assert.deepEqual(toTypingFrame(texts, 5, 3), { textIndex: 1, visibleText: "", isComplete: false });
  assert.equal(toTypingFrame(texts, 7, 3).visibleText, "경복");
});

test("after the last text it starts over", () => {
  assert.deepEqual(toTypingFrame(texts, 11, 3), toTypingFrame(texts, 0, 3));
});
}

// waitingChecklistRows
{
// 분석 대기 체크리스트 7줄: S1~S6 단계 상태 + 장면 줄

const toStatuses = (rows) => rows.map((row) => row.status);
const stagesOf = (readingStatus, checkingStatus, scenesStatus) => [
  { key: "reading", status: readingStatus },
  { key: "checking", status: checkingStatus },
  ...(scenesStatus ? [{ key: "scenes", status: scenesStatus }] : []),
];

test("7줄: S1~S6 + 장면, 시작 직후는 첫 줄만 진행 중", () => {
  const rows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("active", "pending", "pending"),
  );
  assert.deepEqual(
    rows.map((row) => row.key),
    ["S1", "S2", "S3", "S4", "S5", "S6", "scenes"],
  );
  assert.deepEqual(toStatuses(rows), [
    "active", "pending", "pending", "pending", "pending", "pending", "pending",
  ]);
});

test("끝난 단계만 체크", () => {
  const stepViews = ["S1", "S2"].reduce(
    (views, step) => applyStepEvent(views, { step, status: "COMPLETED" }),
    createInitialStepViews(),
  );
  const rows = toWaitingChecklistRows(stepViews, stagesOf("done", "active", "pending"));
  assert.deepEqual(toStatuses(rows), [
    "done", "done", "active", "pending", "pending", "pending", "pending",
  ]);
});

test("글 분석이 끝나면 S1~S6 모두 체크, 장면은 장면 단계를 따름", () => {
  const rows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("done", "done", "active"),
  );
  assert.deepEqual(toStatuses(rows).slice(0, 6), Array(6).fill("done"));
  assert.equal(rows[6].status, "active");
});

test("진행 중인 줄은 항상 하나, 모두 끝나면 없음", () => {
  const countActive = (rows) => rows.filter((row) => row.status === "active").length;
  const runningRows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("active", "pending", "pending"),
  );
  assert.equal(countActive(runningRows), 1);
  const finishedRows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("done", "done", "done"),
  );
  assert.equal(countActive(finishedRows), 0);
});

test("캡션만 입력: 장면 단계 없이 글 분석과 함께 모두 체크", () => {
  const rows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("done", "done"),
  );
  assert.ok(toStatuses(rows).every((status) => status === "done"));
});
}

// waitingStages
{
// 분석 대기 화면의 단계·진행 막대: 글 분석 S1~S6 을 세 단계(보기·확인·장면)로 묶음

const completeSteps = (stepIds) =>
  stepIds.reduce(
    (views, step) => applyStepEvent(views, { step, status: "COMPLETED" }),
    createInitialStepViews(),
  );
const toStatuses = (stages) => stages.map((stage) => stage.status);
const runningInput = {
  isTextAnalysisRunning: true,
  hasSceneStage: true,
  isReadingScenes: false,
};

test("글 분석 시작 직후", () => {
  const stages = toWaitingStages({
    ...runningInput,
    stepViews: createInitialStepViews(),
  });
  assert.deepEqual(toStatuses(stages), ["active", "pending", "pending"]);
  assert.deepEqual(
    stages.map((stage) => stage.key),
    ["reading", "checking", "scenes"],
  );
});

test("S1·S2 가 끝나면 확인 단계", () => {
  const stages = toWaitingStages({
    ...runningInput,
    stepViews: completeSteps(["S1", "S2"]),
  });
  assert.deepEqual(toStatuses(stages), ["done", "active", "pending"]);
});

test("S6 까지 끝났어도 최종 응답 전이면 확인 단계가 진행 중", () => {
  const stepViews = completeSteps(["S1", "S2", "S3", "S4", "S5", "S6"]);
  assert.deepEqual(
    toStatuses(toWaitingStages({ ...runningInput, stepViews })),
    ["done", "active", "pending"],
  );
  const captionOnlyStages = toWaitingStages({
    ...runningInput,
    stepViews,
    hasSceneStage: false,
  });
  assert.deepEqual(toStatuses(captionOnlyStages), ["done", "active"]);
});

test("글 분석이 끝나면 장면 단계", () => {
  const stages = toWaitingStages({
    stepViews: completeSteps(["S1", "S2", "S3", "S4", "S5", "S6"]),
    isTextAnalysisRunning: false,
    hasSceneStage: true,
    isReadingScenes: true,
  });
  assert.deepEqual(toStatuses(stages), ["done", "done", "active"]);
});

test("장면 읽기 끝", () => {
  const stages = toWaitingStages({
    stepViews: createInitialStepViews(),
    isTextAnalysisRunning: false,
    hasSceneStage: true,
    isReadingScenes: false,
  });
  assert.deepEqual(toStatuses(stages), ["done", "done", "done"]);
});

test("캡션만 입력", () => {
  const stages = toWaitingStages({
    stepViews: createInitialStepViews(),
    isTextAnalysisRunning: false,
    hasSceneStage: false,
    isReadingScenes: false,
  });
  assert.equal(stages.length, 2);
  assert.deepEqual(toStatuses(stages), ["done", "done"]);
});

test("일반 호출로 넘어간 경우", () => {
  const estimatedViews = toEstimatedStepViews(0);
  const finishingViews = toFinishingStepViews(completeSteps(["S1", "S2"]));
  for (const stepViews of [estimatedViews, finishingViews]) {
    const stages = toWaitingStages({ ...runningInput, stepViews });
    assert.ok(
      stages[0].status === "active" || stages[1].status === "active",
    );
  }
});
}

// videoTimelineData
{
// 분석 결과에 타임라인 합치기: 기존 카드 유지, 새 카드 추가, 보관용 이미지 제거

const card = (placeMentionId, extra) => ({
  placeMentionId,
  displayName: `place ${placeMentionId}`,
  matchStatus: "UNVERIFIED",
  ...extra,
});
const timeline = {
  durationSeconds: 10,
  segments: [{ startSeconds: 0, endSeconds: 10, placeMentionIds: [2], thumbnailBase64: "image" }],
  places: [{ placeMentionId: 2, appearances: [{ startSeconds: 0, endSeconds: 10 }], isFoundInVideo: true }],
};

test("keeps existing cards as they are and appends only new ones", () => {
  const merged = mergeTimelineResponse(
    { status: "NO_PLACE", places: [card(1, { locatedPlace: { name: "kept" } })] },
    { status: "SUCCEEDED", places: [card(1), card(2)], timeline },
  );
  assert.equal(merged.status, "SUCCEEDED");
  assert.deepEqual(merged.places.map((place) => place.placeMentionId), [1, 2]);
  assert.deepEqual(merged.places[0].locatedPlace, { name: "kept" });
});

test("track data links scenes to cards and storage copy drops images", () => {
  const analysis = { places: [card(1), card(2)], timeline };
  const trackData = toTimelineTrackData(analysis);
  assert.deepEqual(trackData.segments[0].placeKeys, ["mention-2"]);
  assert.deepEqual(trackData.places.map((place) => place.displayName), ["place 2"]);
  assert.equal(withoutTimelineImages(analysis).timeline.segments[0].thumbnailBase64, null);
  assert.equal(toTimelineTrackData({ places: [] }), null);
});
}

// timelineMath
{
// 타임라인 화면 계산 검사: 위치 비율, 지금 구간 찾기, 시각 표기

const segments = [
  { startSeconds: 0, endSeconds: 1 },
  { startSeconds: 1, endSeconds: 4.5 },
  { startSeconds: 4.5, endSeconds: 6 },
];

test("position is a percent of the video length, kept inside 0 to 100", () => {
  assert.equal(toPercentOfDuration(3, 12), 25);
  assert.equal(toPercentOfDuration(-1, 12), 0);
  assert.equal(toPercentOfDuration(99, 12), 100);
  assert.equal(toPercentOfDuration(5, 0), 0);
});

test("the active segment is the one that contains the current time", () => {
  assert.equal(findActiveSegmentIndex(segments, 0), 0);
  assert.equal(findActiveSegmentIndex(segments, 1), 1);
  assert.equal(findActiveSegmentIndex(segments, 4.49), 1);
  assert.equal(findActiveSegmentIndex(segments, 5.9), 2);
});

test("past the end keeps the last segment, no segments means none", () => {
  assert.equal(findActiveSegmentIndex(segments, 60), 2);
  assert.equal(findActiveSegmentIndex([], 3), -1);
});

test("clock text is m:ss", () => {
  assert.equal(formatClockText(0), "0:00");
  assert.equal(formatClockText(65.9), "1:05");
});
}

// 홈 추천 버튼: 라벨, 결과 주소, 고정 문구 제거
{
test("추천 라벨은 대표 장소 이름 앞 2개를 점으로 잇는다", () => {
  assert.equal(
    toInspirationLabel({ shareId: "a", placeNames: ["창덕궁", "광장시장", "카페"], thumbnailUrl: null, placeCount: 3 }),
    "창덕궁 · 광장시장",
  );
  assert.equal(toInspirationLabel({ shareId: "a", placeNames: ["창덕궁"], thumbnailUrl: null, placeCount: 1 }), "창덕궁");
});

test("모의 추천은 3건이고 누르면 /r/{shareId} 로 이동한다", () => {
  const mockInspirations = buildMockInspirations("ko");
  assert.equal(mockInspirations.length, 3);
  assert.equal(mockInspirations[0].placeNames[0], "창덕궁");
  assert.equal(toSharedResultPath(mockInspirations[0].shareId), `/r/${mockInspirations[0].shareId}`);
});

test("고정 추천 문구와 예시 글 제출 경로는 홈에 남지 않는다", () => {
  assert.equal("inspirations" in landingMessagesKorean, false);
  const homeLandingSource = readFileSync(new URL("../src/features/home/HomeLanding.tsx", import.meta.url), "utf8");
  assert.equal(homeLandingSource.includes("exampleCaptions"), false);
});
}
