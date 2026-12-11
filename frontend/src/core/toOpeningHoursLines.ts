// 문장 안 "[요일]" 머리글 앞 경계
const BRACKET_HEADING_BOUNDARY = /(?=\[)/;
// 항목 구분 "- ": 앞 글자에 붙고 뒤에 공백 (시간 범위 "11:00 - 23:00"·"11:00-23:00"은 나누지 않음)
const DASH_ITEM_BOUNDARY = /(?<=\S)-\s+/;
// 공백으로 감싼 " - " 구분 ("[평일] - 11:30~21:30 - 준비시간"): 앞뒤가 모두 숫자인 시간 범위는 제외
const SPACED_DASH_ITEM_BOUNDARY = /(?:(?<![\d\s])\s+-\s+|\s+-\s+(?![\d\s]))/;
const LINE_BREAK_BOUNDARY = /\r?\n|<br\s*\/?>/i;

/** 영업시간 원문 > 줄 배열: 줄바꿈, "[요일]" 머리글, "- "·" - " 항목 경계로 나눔 (원문 조각만 사용, 빈 값은 빈 배열) */
export function toOpeningHoursLines(openingHoursText: string | null | undefined): string[] {
  if (!openingHoursText) {
    return [];
  }
  return openingHoursText
    .split(LINE_BREAK_BOUNDARY)
    .flatMap((line) => line.split(BRACKET_HEADING_BOUNDARY))
    .flatMap((line) => line.split(SPACED_DASH_ITEM_BOUNDARY))
    .flatMap((line) => line.split(DASH_ITEM_BOUNDARY))
    .map((line) => line.trim().replace(/^-\s*/, ""))
    .filter((line) => line.length > 0);
}

/** 영업시간 한 줄 > 표시용: 요일 머리글 대괄호 제거 ("[평일] 11:00-21:00" > "평일 11:00-21:00") */
export function toOpeningHoursDisplayLine(openingHoursLine: string): string {
  return openingHoursLine.replace(/\[([^\]]+)\]\s*/g, "$1 ").trim();
}
