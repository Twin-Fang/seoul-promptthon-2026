// 주소 속 자치구: 로마자("Jongno-gu"), 한글("종로구")
const ROMANIZED_DISTRICT_PATTERN = /\b([A-Z][A-Za-z]+-gu)\b/;
const KOREAN_DISTRICT_PATTERN = /([가-힣]{1,4}구)(?=[\s,]|$)/;

/** 도장 위 줄: 공식 주소의 자치구 > 분류 이름 > 기본 글자 (표시용, 못 찾으면 다음 것으로) */
export function toStampTopLabel(
  officialAddress: string | null,
  categoryName: string | null,
  fallbackLabel: string,
): string {
  const districtMatch =
    officialAddress?.match(ROMANIZED_DISTRICT_PATTERN) ??
    officialAddress?.match(KOREAN_DISTRICT_PATTERN);
  return districtMatch?.[1] ?? categoryName ?? fallbackLabel;
}
