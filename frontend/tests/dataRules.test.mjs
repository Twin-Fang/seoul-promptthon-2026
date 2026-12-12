import assert from "node:assert/strict";
import { test } from "node:test";
import { createServerSentEventParser } from "../src/api/parseServerSentEvents.ts";
import { createRemoteResourceState, reduceRemoteResourceState } from "../src/core/remoteResourceState.ts";
import { readSessionSnapshot, writeSessionSnapshot } from "../src/core/sessionSnapshot.ts";
import { applyStepEvent, createInitialStepViews, toFinishingStepViews, toStepViewsFromPipelineSteps } from "../src/features/traveler/pipelineStepViews.ts";
import { runAnalysisWithFallback, toFallbackReason } from "../src/features/traveler/runAnalysisWithFallback.ts";
import { toSharedInput } from "../src/features/traveler/toSharedInput.ts";
import { toNowEvents } from "../src/features/traveler/toNowEvents.ts";
import { toNowModel } from "../src/features/traveler/toNowModel.ts";
import { toResultCards } from "../src/features/traveler/toResultCards.ts";
import { toSafetyCards } from "../src/features/traveler/toSafetyCards.ts";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// fallbackLogic
{
// 시연 대비 로직 검사: 스트림 > 일반 호출 넘어가기, SSE 조각 이어 붙이기, 단계 표시, 세션 보관, 공유 입력

const apiError = (code) => Object.assign(new Error(code), { code });

/** 가짜 타이머: fire() 로 멈춤 시간을 직접 흘림 */
function createFakeTimers() {
  let pendingCallback = null;
  return {
    setTimer: (onElapsed) => {
      pendingCallback = onElapsed;
      return onElapsed;
    },
    clearTimer: (timerHandle) => {
      if (pendingCallback === timerHandle) {
        pendingCallback = null;
      }
    },
    fire: () => pendingCallback?.(),
  };
}

test("stream success returns the stream result without a second call", async () => {
  let createCallCount = 0;
  const receivedSteps = [];
  const result = await runAnalysisWithFallback(
    { url: "u" },
    {
      streamAnalysis: async (_request, { onStepEvent }) => {
        onStepEvent({ step: "S1", status: "COMPLETED" });
        return "stream-result";
      },
      createAnalysis: async () => {
        createCallCount += 1;
        return "plain-result";
      },
      stallTimeoutMilliseconds: 20_000,
      ...createFakeTimers(),
    },
    { onStepEvent: (step) => receivedSteps.push(step), onFallbackStarted: () => assert.fail() },
  );
  assert.equal(result, "stream-result");
  assert.equal(createCallCount, 0);
  assert.equal(receivedSteps.length, 1);
});

for (const [code, reason] of [
  ["STREAM_UNAVAILABLE", "unavailable"],
  ["NOT_FOUND", "unavailable"],
  ["NETWORK_ERROR", "unavailable"],
  ["STREAM_INTERRUPTED", "interrupted"],
]) {
  test(`${code} falls back once to the plain endpoint (${reason})`, async () => {
    const fallbackReasons = [];
    let createCallCount = 0;
    const result = await runAnalysisWithFallback(
      {},
      {
        streamAnalysis: async () => {
          throw apiError(code);
        },
        createAnalysis: async () => {
          createCallCount += 1;
          return "plain-result";
        },
        stallTimeoutMilliseconds: 20_000,
        ...createFakeTimers(),
      },
      { onStepEvent: () => {}, onFallbackStarted: (r) => fallbackReasons.push(r) },
    );
    assert.equal(result, "plain-result");
    assert.equal(createCallCount, 1);
    assert.deepEqual(fallbackReasons, [reason]);
  });
}

for (const code of ["INVALID_INPUT", "RATE_LIMITED", "LLM_FAILED", "LLM_NOT_CONFIGURED"]) {
  test(`${code} from the server is not retried through the plain endpoint`, async () => {
    await assert.rejects(
      runAnalysisWithFallback(
        {},
        {
          streamAnalysis: async () => {
            throw apiError(code);
          },
          createAnalysis: async () => assert.fail("must not be called"),
          stallTimeoutMilliseconds: 20_000,
          ...createFakeTimers(),
        },
        { onStepEvent: () => {}, onFallbackStarted: () => assert.fail() },
      ),
      { code },
    );
    assert.equal(toFallbackReason(apiError(code)), null);
  });
}

test("a stalled stream is aborted and falls back with reason 'stalled'", async () => {
  const timers = createFakeTimers();
  const fallbackReasons = [];
  let wasAborted = false;
  const runPromise = runAnalysisWithFallback(
    {},
    {
      streamAnalysis: (_request, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            wasAborted = true;
            reject(apiError("NETWORK_ERROR"));
          });
        }),
      createAnalysis: async () => "plain-result",
      stallTimeoutMilliseconds: 20_000,
      ...timers,
    },
    { onStepEvent: () => {}, onFallbackStarted: (r) => fallbackReasons.push(r) },
  );
  timers.fire();
  assert.equal(await runPromise, "plain-result");
  assert.equal(wasAborted, true);
  assert.deepEqual(fallbackReasons, ["stalled"]);
});

test("a failing plain endpoint after fallback surfaces its own error", async () => {
  await assert.rejects(
    runAnalysisWithFallback(
      {},
      {
        streamAnalysis: async () => {
          throw apiError("STREAM_INTERRUPTED");
        },
        createAnalysis: async () => {
          throw apiError("INTERNAL_ERROR");
        },
        stallTimeoutMilliseconds: 20_000,
        ...createFakeTimers(),
      },
      { onStepEvent: () => {}, onFallbackStarted: () => {} },
    ),
    { code: "INTERNAL_ERROR" },
  );
});

test("SSE parser joins chunks split inside an event and skips comments", () => {
  const parser = createServerSentEventParser();
  assert.deepEqual(parser.pushChunk('event: step\ndata: {"step":"S1",'), []);
  assert.deepEqual(parser.pushChunk('"status":"STARTED"}\n\n: keep-alive\n\nevent: res'), [
    { eventName: "step", data: '{"step":"S1","status":"STARTED"}' },
  ]);
  assert.deepEqual(parser.pushChunk('ult\r\ndata: {"analysisId":1}\r\n\r\n'), [
    { eventName: "result", data: '{"analysisId":1}' },
  ]);
});

test("step events light up steps and keep detail after the final response", () => {
  let views = createInitialStepViews();
  assert.equal(views.length, 6);
  views = applyStepEvent(views, { step: "S1", status: "STARTED" });
  assert.equal(views[0].status, "active");
  views = applyStepEvent(views, {
    step: "S1",
    status: "COMPLETED",
    durationMilliseconds: 310,
    resultCount: 1,
    detail: "title + description",
  });
  assert.equal(views[0].status, "done");
  assert.equal(views[0].durationMilliseconds, 310);
  views = applyStepEvent(views, { step: "S2", status: "STARTED" });

  const finishing = toFinishingStepViews(views);
  assert.deepEqual(
    finishing.map((view) => view.status),
    ["done", "active", "pending", "pending", "pending", "pending"],
  );

  const finalViews = toStepViewsFromPipelineSteps(
    [{ step: "S1", label: "Collect", durationMilliseconds: 300, callCount: 1, resultCount: 1, inputTokens: null, outputTokens: null, isSuccess: true }],
    views,
  );
  assert.equal(finalViews[0].detail, "title + description");
  assert.equal(finalViews[0].status, "done");
});

test("unknown step status is ignored and unknown step is appended", () => {
  const views = createInitialStepViews();
  assert.equal(applyStepEvent(views, { step: "S1", status: "WHATEVER" }), views);
  assert.equal(applyStepEvent(views, { step: "S9", status: "STARTED" }).length, 7);
});

test("remote resource keeps the last good data while refetching and on failure", () => {
  let state = createRemoteResourceState({ week: 1 });
  assert.equal(state.isFromSnapshot, true);
  state = reduceRemoteResourceState(state, { type: "failed", error: "down" });
  assert.deepEqual(state.data, { week: 1 });
  assert.equal(state.error, "down");
  state = reduceRemoteResourceState(state, { type: "started" });
  assert.deepEqual(state.data, { week: 1 });
  state = reduceRemoteResourceState(state, { type: "succeeded", data: { week: 2 } });
  assert.deepEqual(state, { data: { week: 2 }, error: null, isFetching: false, isFromSnapshot: false });
});

test("session snapshot round-trips and tolerates broken or blocked storage", () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  assert.equal(writeSessionSnapshot(storage, "k", { id: 7 }, "2026-11-25T00:00:00Z"), true);
  assert.deepEqual(readSessionSnapshot(storage, "k"), { savedAt: "2026-11-25T00:00:00Z", value: { id: 7 } });
  memory.set("broken", "{not json");
  assert.equal(readSessionSnapshot(storage, "broken"), null);
  assert.equal(readSessionSnapshot(storage, "missing"), null);
  assert.equal(readSessionSnapshot(null, "k"), null);
  const fullStorage = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
  assert.equal(writeSessionSnapshot(fullStorage, "k", {}, "t"), false);
});

test("shared input: link from url or text, caption from the rest", () => {
  const isVideoLink = (text) => text.includes("youtube.com/");
  assert.deepEqual(
    toSharedInput({ url: "https://www.youtube.com/shorts/abc", text: null, title: "T" }, isVideoLink),
    { videoUrl: "https://www.youtube.com/shorts/abc", captionText: null },
  );
  assert.deepEqual(
    toSharedInput({ url: null, text: "Watch this https://youtube.com/shorts/abc", title: null }, isVideoLink),
    { videoUrl: "https://youtube.com/shorts/abc", captionText: "Watch this" },
  );
  assert.deepEqual(
    toSharedInput({ url: null, text: "Cafe in Seongsu https://www.instagram.com/reel/x", title: null }, isVideoLink),
    { videoUrl: null, captionText: "Cafe in Seongsu https://www.instagram.com/reel/x" },
  );
  assert.equal(toSharedInput({ url: null, text: " ", title: null }, isVideoLink), null);
});
}

// realValuesOnly
{
// 결과 화면은 실제 값만: 값이 없으면 빈 목록·null (예시로 채우지 않음)

const labels = { visit: "가볼 만한 곳", food: "맛집·카페", events: "행사·문화", programs: "프로그램", free: "무료", paid: "유료" };
const messages = { uiLanguage: "ko", waiting: { yearRoundText: "상시" }, formatWalkMinutes: (minutes) => `걸어서 ${minutes}분`, nearbyFacilityTypeText: {} };

const realtime = (dataSource) => ({
  areaName: "익선동",
  distanceMeters: 120,
  congestionLevel: "보통",
  congestionMessage: null,
  measuredAt: "2026-12-11T21:00:00+09:00",
  temperatureCelsius: 3.9,
  precipitationMessage: null,
  forecasts: [],
  dataSource,
});

test("nothing is shown when there is no real value", () => {
  assert.equal(toNowModel(null, null, null), null);
  assert.equal(toNowModel({ status: "unavailable" }, null, null), null);
  const cards = toResultCards(null, null, labels, messages, []);
  assert.deepEqual(Object.values(cards).flat(), []);
});

test("sample crowd values from an older saved result are ignored", () => {
  assert.equal(toNowModel(null, realtime("DEMO"), null), null);
  assert.equal(toNowModel(null, realtime("LIVE"), null).crowd.level, "보통");
});

test("nearby attractions and programs become cards, without the place being viewed", () => {
  const nearbyInfo = {
    facilities: [],
    restaurants: [],
    events: [],
    attractions: [
      { title: "경복궁", address: "종로구", venue: null, walkMinutes: 0 },
      { title: "창덕궁", address: "종로구", venue: null, walkMinutes: 5 },
    ],
    programs: [{ title: "한지 공예", address: "종로구", venue: "공예박물관", walkMinutes: 7 }],
  };
  const cards = toResultCards(nearbyInfo, null, labels, messages, ["경복궁"]);
  assert.deepEqual(cards.spots.map((card) => [card.title, card.description]), [["창덕궁", "걸어서 5분 · 종로구"]]);
  assert.equal(cards.programs[0].description, "걸어서 7분 · 공예박물관");
});

test("event chip shows the kind and free only when the data has them", () => {
  const event = (extra) => ({ title: "빛축제", address: null, venue: null, walkMinutes: 5, startsOn: "2026-12-10", endsOn: "2026-12-31", ...extra });
  const nearbyInfo = {
    facilities: [], restaurants: [], attractions: [], programs: [],
    events: [event({ subcategory: "축제-문화/예술", isFree: true }), event({ subcategory: null, isFree: null })],
  };
  const cards = toResultCards(nearbyInfo, null, labels, { ...messages, uiLanguage: "ko" }, [], new Date("2026-12-12T03:00:00Z"));
  assert.deepEqual(cards.events.map((card) => card.label), ["축제, 무료", "행사·문화"]);
});

test("events show their period, and finished or undated events are dropped (#459)", () => {
  const event = (title, startsOn, endsOn) => ({ title, address: null, venue: "종묘", walkMinutes: 9, startsOn, endsOn });
  const nearbyInfo = {
    facilities: [], restaurants: [], attractions: [],
    events: [
      event("종묘대제", null, null),
      event("끝난 전시", "2026-10-01", "2026-12-11"),
      event("오늘 끝나는 전시", "2026-12-01", "2026-12-12"),
      event("겨울 전시", "2026-12-09", "2027-01-30"),
      event("하루 행사", "2026-12-20", "2026-12-20"),
    ],
    programs: [
      { title: "끝난 강좌", address: null, venue: null, walkMinutes: 1, startsOn: "2026-11-01", endsOn: "2026-12-01" },
      { title: "날짜 없는 강좌", address: null, venue: null, walkMinutes: 1 },
    ],
  };
  // 서울 시간 2026-12-12 12:00
  const cards = toResultCards(nearbyInfo, null, labels, messages, [], new Date("2026-12-12T03:00:00Z"));
  assert.deepEqual(cards.events.map((card) => [card.title, card.description]), [
    ["오늘 끝나는 전시", "12.1 ~ 12.12 · 걸어서 9분 · 종묘"],
    ["겨울 전시", "12.9 ~ 1.30 · 걸어서 9분 · 종묘"],
    ["하루 행사", "12.20 · 걸어서 9분 · 종묘"],
  ]);
  assert.deepEqual(cards.programs.map((card) => card.title), ["날짜 없는 강좌"]);
  // 지금 상황 카드도 같은 기준
  assert.equal(toNowEvents(null, nearbyInfo.events, "오늘", new Date("2026-12-12T03:00:00Z")).count, 3);
});

test("safety cards come only from the toilets and tourist information the data server returned", () => {
  const facilities = [
    { type: "subway", name: "종로5가역", walkMinutes: 4, distanceMeters: 300 },
    { type: "toilet", name: "광장시장 공중화장실", walkMinutes: 1, distanceMeters: 60 },
  ];
  const safetyMessages = { ...messages, nearbyFacilityTypeText: { toilet: "공중화장실", touristInformation: "관광안내소" } };
  const sources = { toilet: "서울시 공중화장실", touristInformation: "카카오 지도" };
  const details = { formatDistance: (meters) => `${meters}m`, labels: {} };
  assert.deepEqual(toSafetyCards([], safetyMessages, sources, details), []);
  assert.deepEqual(toSafetyCards(facilities, safetyMessages, sources, details), [
    { facilityType: "toilet", kindLabel: "공중화장실", title: "광장시장 공중화장실", detailText: "걸어서 1분 · 60m", distanceMeters: 60, infoLines: [], sourceText: "서울시 공중화장실" },
  ]);
});
}

// sourceRules
{
// 소스 규칙 검사: 화면 코드(src/app, src/features)가 공통 지점을 우회하지 않는지 확인

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
// 검사 대상 폴더 3개 (화면, 기능, 화면 문구)
const scannedDirectories = ["src/app", "src/features", "src/i18n"];
const scannedExtensions = [".ts", ".tsx", ".css"];

// 금지 규칙 11개: 색 값 직접 쓰기(hex, rgb), HTML 직접 넣기, API 우회 호출, 임의 픽셀 값,
// 색 띠·색 바탕 안내 상자, 브라우저 기본 대화상자, 개발자용 문구, 그림자·큰 반경, 토큰에 없는 글자 크기, 예전 색 이름
const forbiddenPatterns = [
  {
    ruleName: "raw hex colour (use tokens in src/design/tokens.css)",
    pattern: /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/,
  },
  {
    ruleName: "raw rgb()/hsl() colour (use tokens)",
    pattern: /\b(?:rgba?|hsla?)\(/,
  },
  {
    ruleName: "dangerouslySetInnerHTML (render external text as React text)",
    pattern: /dangerouslySetInnerHTML/,
  },
  {
    ruleName: "fetch( outside src/api (use seoulitApiClient)",
    pattern: /\bfetch\(/,
  },
  {
    ruleName: "arbitrary pixel value (use spacing/size tokens)",
    pattern: /\[[^\]\s]*\d+px[^\]\s]*\]|\b\d+px\b/,
  },
  {
    ruleName:
      "boxed callout (NoticeBand or thick left accent bar; use InlineStatus)",
    pattern: /NoticeBand|\bborder-l-(?:2|4|8)\b|\bborder-s-(?:2|4|8)\b/,
  },
  {
    ruleName:
      "native alert/confirm/prompt (use Modal or ConfirmDialog from src/design)",
    pattern: /\b(?:window\.)?(?:alert|confirm|prompt)\(/,
  },
  {
    ruleName:
      "developer-facing copy in product UI (env var names, file paths, restart hints)",
    pattern:
      /\b(?:LLM_API_KEY|YOUTUBE_API_KEY|SEOUL_OPENAPI_KEY|DATABASE_[A-Z]+|EMBEDDING_[A-Z_]+|BACKEND_ORIGIN|NEXT_PUBLIC_[A-Z_]+)\b|\.env\b|application\.yml|restart the server|서버를 재시작|환경변수/,
  },
  {
    ruleName:
      "untokened shadow or Tailwind default radius (use shadow-float/bar/glow, rounded-field/panel/card/hero)",
    pattern: /\bshadow-(?!none\b|float\b|bar\b|glow\b)[a-z0-9]|\brounded(?:-[trbl]{1,2})?-(?:xs|md|lg|xl|2xl|3xl)\b/,
  },
  {
    ruleName:
      "Tailwind text size missing from tokens.css (use text-xs/sm/base/lg/lead/title/heading/display/feature/banner/hero/numeral/metric)",
    pattern: /\btext-(?:\d*xl)\b/,
  },
  {
    ruleName:
      "retired palette name (lavender, mint, hero gradient; use the Seoul Stamp tokens)",
    pattern: /lavender|\bmint\b|hero-gradient/i,
  },
];

// 예외 목록: 없음 (필요하면 경로와 이유를 함께 추가)
const exemptedFiles = new Set([]);

// 개발자용 문구 규칙의 줄 단위 예외: 주석, 환경값을 읽는 코드 (화면 문구가 아님)
const exemptedLinePattern = /^\s*(?:\/\/|\*|\/\*)|process\.env\./;

function listSourceFiles(directoryPath) {
  return readdirSync(directoryPath, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directoryPath, entry.name);
    if (entry.isDirectory()) {
      return listSourceFiles(entryPath);
    }
    return scannedExtensions.some((extension) => entry.name.endsWith(extension))
      ? [entryPath]
      : [];
  });
}

const sourceFiles = scannedDirectories
  .flatMap((directory) => listSourceFiles(join(projectRoot, directory)))
  .filter((filePath) => !exemptedFiles.has(relative(projectRoot, filePath)));

test("screen source files exist to be scanned", () => {
  assert.ok(sourceFiles.length > 0);
});

for (const { ruleName, pattern } of forbiddenPatterns) {
  test(`screen code has no ${ruleName}`, () => {
    const violations = [];
    for (const filePath of sourceFiles) {
      const lines = readFileSync(filePath, "utf8").split("\n");
      lines.forEach((line, lineIndex) => {
        const isDeveloperCopyRule = ruleName.startsWith("developer-facing");
        if (isDeveloperCopyRule && exemptedLinePattern.test(line)) {
          return;
        }
        if (pattern.test(line)) {
          violations.push(
            `${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`,
          );
        }
      });
    }
    assert.deepEqual(violations, []);
  });
}

// 디자인 컴포넌트도 색은 토큰만 (화면 밖 공통 지점의 우회 방지)
test("design components use colour tokens only", () => {
  const rawColourPattern =
    /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/;
  const violations = [];
  for (const filePath of listSourceFiles(
    join(projectRoot, "src/design/components"),
  )) {
    readFileSync(filePath, "utf8")
      .split("\n")
      .forEach((line, lineIndex) => {
        if (rawColourPattern.test(line)) {
          violations.push(
            `${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`,
          );
        }
      });
  }
  assert.deepEqual(violations, []);
});

// 디자인 컴포넌트·스타일도 그림자는 토큰 2개(float, glow)만, 반경은 토큰 이름만
test("design layer has no drop shadow, large radius or retired palette name", () => {
  const forbiddenShapePattern =
    /\bshadow-(?!none\b|float\b|bar\b|glow\b)[a-z0-9]|box-shadow:(?!\s*none)|\brounded(?:-[trbl]{1,2})?-(?:xs|md|lg|xl|2xl|3xl)\b|lavender|\bmint\b|hero-gradient/i;
  const violations = [];
  for (const filePath of listSourceFiles(join(projectRoot, "src/design"))) {
    readFileSync(filePath, "utf8")
      .split("\n")
      .forEach((line, lineIndex) => {
        if (forbiddenShapePattern.test(line)) {
          violations.push(
            `${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`,
          );
        }
      });
  }
  assert.deepEqual(violations, []);
});

// 파일 크기 한도: 300줄 (src 전체)
test("source files stay under 300 lines", () => {
  const MAXIMUM_LINE_COUNT = 300;
  const oversizedFiles = listSourceFiles(join(projectRoot, "src"))
    .map((filePath) => ({
      filePath: relative(projectRoot, filePath),
      lineCount: readFileSync(filePath, "utf8").split("\n").length,
    }))
    .filter(({ lineCount }) => lineCount > MAXIMUM_LINE_COUNT);
  assert.deepEqual(oversizedFiles, []);
});
}

// webhookRewrite
{
// 비짓서울 웹훅은 Next 서버가 데이터 서버로 그대로 전달 (받는 쪽 주소는 환경변수로만 줌)

test("the webhook rewrite comes before the general api rewrite", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  const webhook = source.indexOf('"/api/webhooks/visitseoul"');
  assert.ok(webhook > -1);
  assert.ok(webhook < source.indexOf('"/api/:path*"'));
});

test("the webhook is not forwarded to a default address", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /DATA_SERVER_ORIGIN\s*(\?\?|\|\|)/);
});

test("the webhook rewrite is added only when the data server origin is set", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.match(source, /process\.env\.DATA_SERVER_ORIGIN/);
  assert.match(source, /dataServerOrigin\s*\?/);
});
}
