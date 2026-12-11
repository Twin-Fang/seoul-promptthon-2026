/**
 * 서버(Next) 쪽 Spring 호출: 공유 결과 페이지의 제목·미리보기용 (브라우저 호출은 seoulitApiClient)
 */
import type { AnalysisResponse, NearbyDetail } from "./seoulitApiTypes";

// next.config.ts 의 rewrites 와 같은 백엔드 주소
const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN ?? "http://localhost:8080";
// 제목용 조회가 페이지를 붙잡지 않도록 두는 한도 (3초)
const SHARED_ANALYSIS_TIMEOUT_MILLISECONDS = 3000;

const HTTP_STATUS_NOT_FOUND = 404;

/** 공유 결과가 없는지 확인 (서버에서): 백엔드가 404 로 답했을 때만 true (연결 실패·시간 초과는 false: 화면이 다시 시도 안내) */
export async function isSharedAnalysisMissingOnServer(
  shareId: string,
): Promise<boolean> {
  try {
    const response = await fetch(
      `${BACKEND_ORIGIN}/api/analyses/shared/${encodeURIComponent(shareId)}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(SHARED_ANALYSIS_TIMEOUT_MILLISECONDS),
      },
    );
    return response.status === HTTP_STATUS_NOT_FOUND;
  } catch {
    return false;
  }
}

/** 공유 결과 조회 (서버에서), 실패·없음이면 null */
export async function fetchSharedAnalysisOnServer(
  shareId: string,
): Promise<AnalysisResponse | null> {
  try {
    const response = await fetch(
      `${BACKEND_ORIGIN}/api/analyses/shared/${encodeURIComponent(shareId)}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(SHARED_ANALYSIS_TIMEOUT_MILLISECONDS),
      },
    );
    return response.ok ? ((await response.json()) as AnalysisResponse) : null;
  } catch {
    return null;
  }
}

/** 주변 장소 상세 조회 (서버에서, 탭 제목·미리보기용): 실패·없음이면 null */
export async function fetchNearbyDetailOnServer(
  placeId: string,
  language: string,
): Promise<NearbyDetail | null> {
  try {
    const query = new URLSearchParams({ placeId, language });
    const response = await fetch(
      `${BACKEND_ORIGIN}/api/places/nearby-detail?${query.toString()}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(SHARED_ANALYSIS_TIMEOUT_MILLISECONDS),
      },
    );
    return response.ok ? ((await response.json()) as NearbyDetail) : null;
  } catch {
    return null;
  }
}
