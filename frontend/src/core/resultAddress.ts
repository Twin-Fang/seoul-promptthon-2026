/**
 * 주소창 정리: 화면은 그대로 두고 주소만 바꾸기, 구역 이동 때 해시를 남기지 않기
 */
import type { MouseEvent } from "react";
import { parseSelectedPlaceMentionId, SELECTED_PLACE_QUERY_NAME } from "./routes";

// history.state 표시: 화면 이동 없이 주소만 바꾼 기록
export const REWRITTEN_ADDRESS_STATE_KEY = "seoulitRewrittenAddress";
// 예전 결과 화면 구역 해시의 앞부분 (예: #result-now)
const LEGACY_SECTION_HASH_PREFIX = "#result-";

/** 지금 화면의 주소를 path 로 교체 (쿼리 유지, 방문 기록은 늘리지 않음) */
export function rewriteAddressPath(path: string): void {
  if (window.location.pathname !== path) {
    window.history.replaceState(
      { [REWRITTEN_ADDRESS_STATE_KEY]: true },
      "",
      `${path}${window.location.search}`,
    );
  }
}

/** 예전 주소로 들어온 경우 구역 해시 제거 */
export function removeLegacySectionHash(): void {
  const { hash, pathname, search } = window.location;
  if (hash.startsWith(LEGACY_SECTION_HASH_PREFIX)) {
    window.history.replaceState(window.history.state, "", `${pathname}${search}`);
  }
}

/** 구역 링크 클릭: 그 구역으로 스크롤만 (새 탭 열기 조합키는 브라우저 기본 동작) */
export function scrollToSectionWithoutHash(
  event: MouseEvent<HTMLAnchorElement>,
  elementId: string,
): void {
  const section = document.getElementById(elementId);
  if (section === null || event.metaKey || event.ctrlKey || event.shiftKey) {
    return;
  }
  event.preventDefault();
  section.scrollIntoView({ block: "start" });
}

/** 주소의 ?place= 번호 (결과 안 장소를 가리키는 링크, 없거나 숫자가 아니면 null, 브라우저에서만) */
export function readLinkedPlaceMentionId(): number | null {
  return parseSelectedPlaceMentionId(new URLSearchParams(window.location.search).get(SELECTED_PLACE_QUERY_NAME));
}
