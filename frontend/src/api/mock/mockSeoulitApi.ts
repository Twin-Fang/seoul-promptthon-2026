/**
 * 모의 API (개발 도구): 경로별 고정 응답, NEXT_PUBLIC_USE_MOCK_API=1 일 때만 불러옴
 * 실제 모드에서는 이 파일을 불러오지 않음
 */
import { SeoulitApiError } from "../SeoulitApiError";
import type { AnalysisRequest } from "../seoulitApiTypes";
import {
  buildMockAnalysisResponse,
  mockRouteResponse,
} from "./mockAnalysisFixture";
import { mockEngineStatus, mockWeeklyReport } from "./mockDashboardFixture";

// 분석 호출 대기 흉내 (진행 표시 확인용)
const MOCK_ANALYSIS_DELAY_MILLISECONDS = 4000;
const MOCK_DEFAULT_DELAY_MILLISECONDS = 400;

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
    return buildMockAnalysisResponse(
      /ignore previous instructions/i.test(captionText),
      analysisRequest.url !== null,
    ) as ResponseBody;
  }
  await waitMilliseconds(MOCK_DEFAULT_DELAY_MILLISECONDS);
  return resolveMockDashboardJson(pathWithoutQuery) as ResponseBody;
}

function resolveMockDashboardJson(pathWithoutQuery: string): unknown {
  if (pathWithoutQuery === "/api/routes") {
    return mockRouteResponse;
  }
  if (pathWithoutQuery === "/api/places/official-info") {
    return { status: "notFound", info: null };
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
