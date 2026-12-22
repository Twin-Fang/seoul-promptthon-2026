/**
 * 모의 API (개발 도구): 경로별 고정 응답, NEXT_PUBLIC_USE_MOCK_API=1 일 때만 불러옴
 * 실제 모드에서는 이 파일을 불러오지 않음
 */
import { resolveMockNearbyDetail } from "./mockNearbyDetailFixture";
import { mockCityNow, mockFoundationInfoWithImages, mockNearbyInfo, mockTransit } from "./mockPlaceInfoFixture";
import { SeoulitApiError } from "../SeoulitApiError";
import type { AnalysisRequest, AnalysisResponse } from "../seoulitApiTypes";
import {
  buildMockAnalysisResponse,
  mockRouteResponse,
} from "./mockAnalysisFixture";
import { buildMockInspirations } from "./mockInspirationFixture";
import { mockSeoulCards } from "./mockSeoulCardFixture";
import { mockEngineStatus, mockSavedPlaceStatistics, mockWeeklyReport } from "./mockDashboardFixture";
import {
  mockOperatorAreas,
  mockOperatorBriefing,
  resolveMockRelatedContent,
} from "./mockOperatorFixture";
import { buildMockOperatorTodos, MOCK_TODO_RESOLUTIONS_PATH, resolveMockTodoResolution } from "./mockTodoResolutionFixture";
import { buildMockLikedAnalysis, buildMockTimelineResponse } from "./mockTimelineFixture";

// 분석 호출 대기 흉내 (진행 표시 확인용)
const MOCK_ANALYSIS_DELAY_MILLISECONDS = 4000;
const MOCK_DEFAULT_DELAY_MILLISECONDS = 400;
const MOCK_TIMELINE_DELAY_MILLISECONDS = 30_000;

// 좋아요 화면 확인용 공유 결과 (mockGone 으로 시작하는 공유 ID 는 지워진 결과)
const MOCK_LIKED_SHARE_ID = "mockLikesVideo";
// 타임라인·공유 조회가 이어 쓰는 마지막 분석
let latestAnalysis: AnalysisResponse | null = null;
// 링크에 timeline-fail 이 있으면 타임라인 실패 화면 확인
let shouldFailTimeline = false;

function waitMilliseconds(delayMilliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMilliseconds));
}

/** 경로 > 고정 JSON 응답 */
export async function resolveMockJson<ResponseBody>(
  path: string,
  requestBody: unknown,
): Promise<ResponseBody> {
  const pathWithoutQuery = path.split("?")[0];
  if (pathWithoutQuery === "/api/analyses") {
    await waitMilliseconds(MOCK_ANALYSIS_DELAY_MILLISECONDS);
    const analysisRequest = requestBody as AnalysisRequest;
    const captionText = analysisRequest.captionText ?? "";
    shouldFailTimeline = analysisRequest.url?.includes("timeline-fail") ?? false;
    latestAnalysis = {
      ...buildMockAnalysisResponse(
        /ignore previous instructions/i.test(captionText),
        analysisRequest.url !== null,
      ),
      uiLanguage: analysisRequest.uiLanguage,
    };
    return latestAnalysis as ResponseBody;
  }
  if (pathWithoutQuery === "/api/inspirations") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return buildMockInspirations(new URLSearchParams(path.split("?")[1] ?? "").get("language") ?? "en") as ResponseBody;
  }
  if (pathWithoutQuery === "/api/places/shorts-counts") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    // 모의 모드: 첫 키는 많은 수, 둘째 키는 1건, 나머지는 0건 (숨김 확인용)
    return Object.fromEntries(
      new URLSearchParams(path.split("?")[1] ?? "").getAll("placeKeys").map((placeKey, keyIndex) => [placeKey, [54, 1][keyIndex] ?? 0]),
    ) as ResponseBody;
  }
  if (/^\/api\/places\/[^/]+\/shorts$/.test(pathWithoutQuery)) {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return [] as ResponseBody;
  }
  if (pathWithoutQuery === "/api/places/nearby") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return mockNearbyInfo as ResponseBody;
  }
  if (pathWithoutQuery === "/api/places/nearby-detail") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return resolveMockNearbyDetail(new URLSearchParams(path.split("?")[1] ?? "").get("placeId") ?? "") as ResponseBody;
  }
  if (pathWithoutQuery === "/api/seoul-cards") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return mockSeoulCards as ResponseBody;
  }
  if (pathWithoutQuery === "/api/places/city-now") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return mockCityNow as ResponseBody;
  }
  if (pathWithoutQuery === "/api/places/city-now-guide") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    // 목 모드는 모델을 쓰지 않음: 안내 없음 > 서울시 원문 문구 표시
    return { crowd: null, weather: null, air: null } as ResponseBody;
  }
  if (pathWithoutQuery === "/api/places/transit") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return mockTransit as ResponseBody;
  }
  if (pathWithoutQuery.endsWith("/feedback")) {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return undefined as ResponseBody;
  }
  if (pathWithoutQuery === "/api/saved-places/origins") {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    // 예전에 누른 하트의 출처 (좋아요 화면 채우기 확인용)
    return [{ placeName: "Gwangjang Market", shareId: MOCK_LIKED_SHARE_ID }] as ResponseBody;
  }
  if (pathWithoutQuery === `/api/analyses/shared/${MOCK_LIKED_SHARE_ID}`) {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return buildMockLikedAnalysis(buildMockAnalysisResponse(false, true)) as ResponseBody;
  }
  if (pathWithoutQuery.startsWith("/api/analyses/shared/mockGone")) {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    throw new SeoulitApiError("NOT_FOUND", "mock shared analysis removed", 404);
  }
  if (pathWithoutQuery.startsWith("/api/analyses/shared/")) {
    const analysis = latestAnalysis ?? buildMockAnalysisResponse(false, true);
    if (!pathWithoutQuery.endsWith("/timeline")) {
      await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
      return analysis as ResponseBody;
    }
    await waitMilliseconds(MOCK_TIMELINE_DELAY_MILLISECONDS);
    if (shouldFailTimeline) {
      throw new SeoulitApiError("LLM_FAILED", "mock timeline failure", 502);
    }
    latestAnalysis = buildMockTimelineResponse(analysis);
    return latestAnalysis as ResponseBody;
  }
  if (pathWithoutQuery.startsWith(MOCK_TODO_RESOLUTIONS_PATH)) {
    await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
    return resolveMockTodoResolution(pathWithoutQuery, requestBody) as ResponseBody;
  }
  await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
  return resolveMockDashboardJson(pathWithoutQuery, path) as ResponseBody;
}

function resolveMockDashboardJson(pathWithoutQuery: string, path: string): unknown {
  if (pathWithoutQuery === "/api/routes") {
    return mockRouteResponse;
  }
  if (pathWithoutQuery === "/api/places/official-info") {
    // 감꽃당만 재단 사진 3장 (운영의 비짓서울 사진 403 재현용), 나머지는 정보 없음
    const isGamkkotdang = new URLSearchParams(path.split("?")[1] ?? "").get("contentId") === "ENP031927";
    return isGamkkotdang ? { status: "ok", info: mockFoundationInfoWithImages } : { status: "notFound", info: null };
  }
  // 재단 운영자 화면 (할 일, 뜨는 지역, AI 브리핑, 관련 비짓서울 콘텐츠)
  if (pathWithoutQuery === "/api/admin/operator/todos") {
    return buildMockOperatorTodos();
  }
  if (pathWithoutQuery === "/api/admin/operator/areas") {
    return mockOperatorAreas;
  }
  if (pathWithoutQuery === "/api/admin/operator/briefing") {
    return mockOperatorBriefing;
  }
  if (pathWithoutQuery === "/api/admin/operator/related") {
    return resolveMockRelatedContent(new URLSearchParams(path.split("?")[1] ?? "").get("name") ?? "");
  }
  if (pathWithoutQuery === "/api/admin/saved-places/statistics") {
    return mockSavedPlaceStatistics;
  }
  if (pathWithoutQuery === "/api/admin/login") {
    return { token: "mock-session-token", expiresAtEpochSeconds: 4102444800 };
  }
  if (pathWithoutQuery === "/api/admin/weekly-report") {
    return mockWeeklyReport;
  }
  if (pathWithoutQuery === "/api/admin/weekly-report/summary") {
    return {
      summaryLines: [
        "이번 주 영상 14건에서 장소 30곳이 추출되었습니다.",
        "관심점수 1위는 감꽃당(27.4점)이며 말레이어판이 비어 있습니다.",
      ],
    };
  }
  if (pathWithoutQuery === "/api/admin/collections") {
    return {
      requestedVideoCount: 12,
      analyzedVideoCount: 12,
      skippedVideoCount: 0,
      failedVideoCount: 0,
      elapsedMilliseconds: 84000,
    };
  }
  if (pathWithoutQuery === "/api/admin/profile-statistics") {
    return {
      totalCount: 83,
      minimumGroupSize: 5,
      groups: [
        { dimension: "gender", value: "female", count: 48 },
        { dimension: "gender", value: "male", count: 30 },
        { dimension: "gender", value: "undisclosed", count: 5 },
        { dimension: "ageGroup", value: "teens", count: 8 },
        { dimension: "ageGroup", value: "twenties", count: 35 },
        { dimension: "ageGroup", value: "thirties", count: 24 },
        { dimension: "ageGroup", value: "forties", count: 11 },
        { dimension: "ageGroup", value: "fifties", count: 5 },
        { dimension: "countryCode", value: "JP", count: 26 },
        { dimension: "countryCode", value: "US", count: 18 },
        { dimension: "countryCode", value: "TW", count: 13 },
        { dimension: "countryCode", value: "MY", count: 7 },
        { dimension: "interest", value: "cafe", count: 29 },
        { dimension: "interest", value: "food", count: 24 },
        { dimension: "interest", value: "kCulture", count: 15 },
        { dimension: "interest", value: "shopping", count: 9 },
      ],
    };
  }
  if (pathWithoutQuery === "/api/admin/engine-status") {
    return mockEngineStatus;
  }
  if (pathWithoutQuery === "/api/admin/place-index/status") {
    return {
      isEnabled: true,
      isRunning: false,
      indexedCount: 7800,
      expectedCount: 7800,
      lastIndexedAt: "2026-11-25T10:00:00+09:00",
      embeddingModel: "embeddinggemma:latest",
      vectorDimensions: 768,
      lastErrorMessage: null,
    };
  }
  if (pathWithoutQuery === "/api/admin/place-index/rebuild") {
    return { isStarted: true };
  }
  // 엔진 MCP 서버 tools/list (외부 에이전트 안내 화면): 백엔드 두 도구와 같은 이름·설명
  if (pathWithoutQuery === "/mcp") {
    return {
      jsonrpc: "2.0",
      id: 1,
      result: {
        tools: [
          {
            name: "extract_places_from_video",
            description: "Extract real Seoul places from a short-form video (YouTube link and/or pasted caption), verify each against the Seoul Tourism Organization official data, and attach crowd information. Provide url or caption_text (at least one).",
            inputSchema: {
              type: "object",
              properties: {
                url: { type: "string", description: "YouTube video or Shorts link" },
                caption_text: { type: "string", description: "Caption text pasted from the video" },
                language: { type: "string", enum: ["en", "ko"], description: "Language of the place cards (default en)" },
              },
              additionalProperties: false,
            },
          },
          {
            name: "weekly_trend_report",
            description: "Weekly report of Seoul places that foreign-language short-form videos are talking about: ranking by interest score, places not found in the official data by auto-matching, and popular places with missing language versions.",
            inputSchema: {
              type: "object",
              properties: {
                week_start: { type: "string", description: "Any date in the target week, YYYY-MM-DD (default: this week, Asia/Seoul)" },
              },
              additionalProperties: false,
            },
          },
        ],
      },
    };
  }
  if (pathWithoutQuery === "/api/admin/mcp-info") {
    return {
      endpointPath: "/mcp",
      tools: [
        {
          name: "extract_places_from_video",
          description: "Extract Seoul places from a video link or caption.",
          inputSchema: { type: "object", properties: { url: { type: "string" } } },
        },
      ],
    };
  }
  if (pathWithoutQuery === "/api/admin/evaluation") {
    return {
      isRunning: false,
      runningKind: null,
      completedCaseCount: 0,
      totalCaseCount: 0,
      lastErrorMessage: null,
      accuracy: null,
      injection: null,
    };
  }
  if (pathWithoutQuery.startsWith("/api/admin/evaluation/")) {
    return { isStarted: false };
  }
  if (pathWithoutQuery.endsWith("/mismatch")) {
    return {};
  }
  throw new SeoulitApiError("NOT_FOUND", `No mock for ${pathWithoutQuery}`, 404);
}

/** 내려받기 경로 > 고정 파일 내용 */
export async function resolveMockBlob(path: string): Promise<Blob> {
  await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
  const isCsv = path.includes(".csv");
  return new Blob([isCsv ? "rank,place\n1,감꽃당\n" : "# 주간 리포트 (모의)\n"], {
    type: isCsv ? "text/csv" : "text/markdown",
  });
}
