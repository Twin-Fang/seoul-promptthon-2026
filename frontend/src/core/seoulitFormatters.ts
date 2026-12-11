/**
 * 표시용 포맷 단일 지점: 시간, 거리, 숫자, 비율 (계산 규칙 없음, 모양만)
 */

// 모든 시각은 서울 시간대로 표시
const SEOUL_TIME_ZONE = "Asia/Seoul";
const MILLISECONDS_PER_SECOND = 1000;
const METERS_PER_KILOMETER = 1000;

/** 밀리초 > "310 ms" 또는 "9.1 s" */
export function formatDuration(durationMilliseconds: number): string {
  if (durationMilliseconds < MILLISECONDS_PER_SECOND) {
    return `${Math.round(durationMilliseconds)} ms`;
  }
  return `${(durationMilliseconds / MILLISECONDS_PER_SECOND).toFixed(1)} s`;
}

/** 미터 > "420 m" 또는 "1.8 km" */
export function formatDistance(distanceMeters: number): string {
  if (distanceMeters < METERS_PER_KILOMETER) {
    return `${Math.round(distanceMeters)} m`;
  }
  return `${(distanceMeters / METERS_PER_KILOMETER).toFixed(1)} km`;
}

/** 정수 > 천 단위 구분 ("22,168", 로캘을 주면 그 언어 표기), null 이면 "-" */
export function formatCount(count: number | null, intlLocale = "en-US"): string {
  return count === null ? "-" : count.toLocaleString(intlLocale);
}

/**
 * 글 속 큰 숫자에 쉼표 넣기 ("조회수 701442회" > "조회수 701,442회")
 * 4자리 이상 정수만, 연도("2026년")·날짜(2026-12-12, 2026.12.12)·소수·이미 쉼표가 있는 숫자는 그대로
 */
export function addThousandsSeparatorsToText(text: string): string {
  return text.replace(/(?<![\d,.\-])(\d{4,})(?![\d,]|[-.]\d|년)/g, (digits) =>
    Number(digits).toLocaleString("en-US"),
  );
}

/** 0~1 비율 > "67%" */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/** ISO 시각 > "15:10" (서울 시간) */
export function formatSeoulClockTime(isoDateTime: string): string {
  const parsedDate = new Date(isoDateTime);
  if (Number.isNaN(parsedDate.getTime())) {
    return isoDateTime;
  }
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: SEOUL_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsedDate);
}

/** 날짜·ISO 시각 > "2026-11-23" (서울 시간, 읽지 못하면 빈 문자열) */
export function formatSeoulDate(dateOrIsoDateTime: Date | string): string {
  const parsedDate =
    typeof dateOrIsoDateTime === "string"
      ? new Date(dateOrIsoDateTime)
      : dateOrIsoDateTime;
  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsedDate);
}

/** ISO 시각 > "2026-11-23 10:02" (서울 시간) */
export function formatSeoulDateTime(isoDateTime: string): string {
  const parsedDate = new Date(isoDateTime);
  if (Number.isNaN(parsedDate.getTime())) {
    return isoDateTime;
  }
  return `${formatSeoulDate(parsedDate)} ${formatSeoulClockTime(isoDateTime)}`;
}

/** 달러 금액 > "$0.43" (1달러 미만은 소수 3자리까지) */
export function formatUsd(amountUsd: number): string {
  const fractionDigits = Math.abs(amountUsd) < 1 ? 3 : 2;
  return `$${amountUsd.toFixed(fractionDigits)}`;
}

/** 분 > "54분" 또는 "1시간 30분" (한국어, 대시보드용) */
export function formatKoreanMinutes(totalMinutes: number): string {
  const roundedMinutes = Math.round(totalMinutes);
  const MINUTES_PER_HOUR = 60;
  if (roundedMinutes < MINUTES_PER_HOUR) {
    return `${roundedMinutes}분`;
  }
  const hours = Math.floor(roundedMinutes / MINUTES_PER_HOUR);
  const minutes = roundedMinutes % MINUTES_PER_HOUR;
  return minutes === 0 ? `${hours}시간` : `${hours}시간 ${minutes}분`;
}
