/** 주변 행사의 날짜 판단: 오늘(서울) 기준으로 끝난 행사와 날짜를 모르는 행사는 "지금 열리는 행사"에서 뺌 */
interface EventDates {
  startsOn?: string | null;
  endsOn?: string | null;
}

const SEOUL_TIME_ZONE = "Asia/Seoul";
// 서버가 주는 날짜 앞부분 (YYYY-MM-DD)
const DATE_LENGTH = 10;

/** 지금 > 서울 기준 오늘 "YYYY-MM-DD" */
export const toSeoulTodayKey = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: SEOUL_TIME_ZONE }).format(now);

/** 날짜를 아는 행사의 마지막 날 (끝 날짜가 없으면 시작 날짜, 둘 다 없으면 null) */
const toLastDayKey = ({ startsOn, endsOn }: EventDates): string | null => (endsOn ?? startsOn)?.slice(0, DATE_LENGTH) || null;

/** 오늘 이후까지 열리는 행사만 (끝났거나 날짜를 모르면 제외) */
export function isEventOpenFromToday(event: EventDates, now: Date = new Date()): boolean {
  const lastDayKey = toLastDayKey(event);
  return lastDayKey !== null && lastDayKey >= toSeoulTodayKey(now);
}

/** 끝났다고 확실한 것만 제외 (날짜를 모르는 프로그램은 유지) */
export function isNotFinished(event: EventDates, now: Date = new Date()): boolean {
  const lastDayKey = toLastDayKey(event);
  return lastDayKey === null || lastDayKey >= toSeoulTodayKey(now);
}
