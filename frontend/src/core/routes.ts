/** 화면 경로: 첫 화면 `/`, 분석 결과 `/r/{shareId}` */

export const HOME_PATH = "/";

// 좋아요한 장소 화면
export const LIKES_PATH = "/likes";

// 분석 결과 주소 앞부분 (app/r/[shareId], proxy.ts 의 matcher 와 같은 값)
export const SHARED_RESULT_PATH_PREFIX = "/r/";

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
