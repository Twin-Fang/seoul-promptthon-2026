/** 화면 경로: 첫 화면 `/`, 분석 결과 `/r/{shareId}` */

export const HOME_PATH = "/";

// 좋아요한 장소 화면
export const LIKES_PATH = "/likes";

// 분석 결과 주소 앞부분 (app/r/[shareId], proxy.ts 의 matcher 와 같은 값)
export const SHARED_RESULT_PATH_PREFIX = "/r/";

// 주변 장소 페이지 주소 앞부분 (app/place/[placeId])
export const PLACE_PAGE_PATH_PREFIX = "/place/";

// 결과 주소에서 처음 보여 줄 장소 번호를 싣는 쿼리 이름 (/r/{shareId}?place=3)
export const SELECTED_PLACE_QUERY_NAME = "place";

/** 주변 장소 ID > 장소 페이지 주소 */
export const toPlacePagePath = (placeId: string) => `${PLACE_PAGE_PATH_PREFIX}${encodeURIComponent(placeId)}`;

/** 결과 ID + 장소 번호 > 그 장소를 고른 결과 주소 (번호가 없으면 보통 결과 주소) */
export const toSharedResultPlacePath = (shareId: string, placeMentionId: number | null) =>
  placeMentionId === null
    ? toSharedResultPath(shareId)
    : `${toSharedResultPath(shareId)}?${SELECTED_PLACE_QUERY_NAME}=${placeMentionId}`;

/** 쿼리 값 > 장소 번호 (숫자가 아니거나 없으면 null) */
export function parseSelectedPlaceMentionId(queryValue: string | null | undefined): number | null {
  return queryValue !== null && queryValue !== undefined && /^\d{1,9}$/.test(queryValue) ? Number(queryValue) : null;
}

/** 결과 ID > 결과 주소 */
export const toSharedResultPath = (shareId: string) =>
  `${SHARED_RESULT_PATH_PREFIX}${encodeURIComponent(shareId)}`;

/** 결과 주소 > 결과 ID (결과 주소가 아니면 null) */
export function readShareIdFromPath(pathname: string): string | null {
  const encodedShareId = pathname.startsWith(SHARED_RESULT_PATH_PREFIX)
    ? pathname.slice(SHARED_RESULT_PATH_PREFIX.length)
    : "";
  return encodedShareId === "" ? null : decodeURIComponent(encodedShareId);
}

// 개인정보처리방침
export const PRIVACY_POLICY_PATH = "/terms/privacy";

// 외부 AI 에이전트용 MCP 안내 화면 (/mcp 는 MCP 서버 주소라 따로 둠)
export const MCP_GUIDE_PATH = "/mcp-guide";
