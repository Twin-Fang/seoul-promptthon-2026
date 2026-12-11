/**
 * 할 일 화면 숫자 표시 (순수 함수 파일)
 */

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
