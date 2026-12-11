/**
 * 할 일 화면 숫자 표시 (순수 함수 파일)
 */
import type { TodoItem } from "../../../api/seoulitOperatorApiTypes";

const TEN_THOUSAND = 10_000;
// 이 값(만 단위) 아래에서만 소수 한 자리를 씀
const DECIMAL_LIMIT_IN_TEN_THOUSANDS = 100;

const thousandsFormatter = new Intl.NumberFormat("ko-KR");

/** 조회수 줄여 쓰기: 1만 이상은 만 단위(100만 아래는 소수 한 자리, .0 은 뺌), 1만 아래는 천 단위 쉼표 */
export function formatCompactViewCount(viewCount: number): string {
  if (viewCount < TEN_THOUSAND) {
    return thousandsFormatter.format(viewCount);
  }
  const tenThousands = viewCount / TEN_THOUSAND;
  const roundedToOneDecimal = Math.round(tenThousands * 10) / 10;
  if (roundedToOneDecimal < DECIMAL_LIMIT_IN_TEN_THOUSANDS) {
    return `${roundedToOneDecimal}만`;
  }
  return `${thousandsFormatter.format(Math.round(tenThousands))}만`;
}

/** 날짜 yyyy-MM-dd > yyyy.MM.dd */
export function toDottedDate(dateText: string): string {
  return dateText.replaceAll("-", ".");
}

// 조회수를 알 수 없을 때 보이는 글자
export const UNKNOWN_VIEW_COUNT_TEXT = "-";

/** 영상 조회수를 하나도 받지 못했나 (모든 영상의 viewCount 가 null 이고 합이 0, 실제 0과 구분) */
export function hasNoViewCountData(item: Pick<TodoItem, "videos" | "viewCount">): boolean {
  return item.viewCount === 0 && item.videos.every((video) => video.viewCount === null);
}

/** 항목 조회수 > 줄여 쓴 글자, 못 받았으면 - */
export function toTodoViewCountText(item: Pick<TodoItem, "videos" | "viewCount">): string {
  return hasNoViewCountData(item)
    ? UNKNOWN_VIEW_COUNT_TEXT
    : formatCompactViewCount(item.viewCount);
}
