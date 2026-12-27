import type { NearbyPlace } from "@/api/seoulitApiTypes";
import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";
import { isEventOpenFromToday } from "./nearbyEventSchedule.ts";

/** 카드에 그릴 대표 행사 1건 (제목은 기관 접두어 제거, 원문은 행사·문화 구역에 그대로) */
export interface NowEvent {
  title: string;
  // 정리한 기간 ("12.01 ~ 12.31", 하루짜리가 오늘이면 "오늘"), 모르면 null
  period: string | null;
  isFree: boolean;
}

// 카드에 보이는 대표 행사 수
export const MAXIMUM_NOW_EVENT_COUNT = 2;
// 제목 앞 대괄호 기관·분류 접두어: "[서울시] ", "【문화】"
const TITLE_PREFIX_PATTERN = /^(?:\s*[[［【][^\]］】]{1,20}[\]］】]\s*)+/;
const DATE_PATTERN = /(\d{4})[-./](\d{1,2})[-./](\d{1,2})/g;

/** 행사 제목 정리: 앞쪽 [기관] 접두어 제거 (남는 글자가 없으면 원문) */
export function toCleanEventTitle(rawTitle: string): string {
  const title = rawTitle.replace(TITLE_PREFIX_PATTERN, "").trim();
  return title === "" ? rawTitle.trim() : title;
}

const pad = (value: number | string) => String(value).padStart(2, "0");

/** 기간 원문 > "12.01 ~ 12.31" (올해가 아니면 연도 포함), 하루짜리가 오늘이면 todayText, 날짜가 없으면 원문 */
export function toEventPeriodText(rawPeriod: string | null | undefined, todayText: string, today: Date = new Date()): string | null {
  const period = rawPeriod?.trim();
  if (!period) return null;
  const dates = [...period.matchAll(DATE_PATTERN)].map(([, year, month, day]) => ({ year: Number(year), month: pad(month), day: pad(day) }));
  if (dates.length === 0) return period;
  const toDateText = ({ year, month, day }: (typeof dates)[number]) => (year === today.getFullYear() ? `${month}.${day}` : `${year}.${month}.${day}`);
  const [start, end = start] = [dates[0], dates[dates.length - 1]];
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const isSingleDay = `${start.year}-${start.month}-${start.day}` === `${end.year}-${end.month}-${end.day}`;
  if (isSingleDay) {
    return `${start.year}-${start.month}-${start.day}` === todayKey ? todayText : toDateText(start);
  }
  return `${toDateText(start)} ~ ${toDateText(end)}`;
}

/** 지금 상황 카드의 대표 행사: 실시간 행사가 있으면 그것, 없으면 분석 때 받은 주변 행사 (끝났거나 날짜를 모르면, 제목이 비면 제외) */
export function toNowEvents(
  liveEvents: CityNow["events"] | null | undefined,
  nearbyEvents: NearbyPlace[] | null | undefined,
  todayText: string,
  now: Date = new Date(),
): { count: number; events: NowEvent[] } {
  const all: NowEvent[] =
    liveEvents && liveEvents.length > 0
      ? liveEvents.map((event) => ({ title: event.name, period: toEventPeriodText(event.period, todayText, now), isFree: event.isPaid === "N" }))
      : (nearbyEvents ?? []).filter((event) => isEventOpenFromToday(event, now)).map((event) => ({
          title: event.title,
          period: toEventPeriodText(event.startsOn && event.endsOn ? `${event.startsOn}~${event.endsOn}` : (event.startsOn ?? event.endsOn), todayText, now),
          isFree: event.isFree === true,
        }));
  const named = all.filter((event) => event.title.trim() !== "").map((event) => ({ ...event, title: toCleanEventTitle(event.title) }));
  return { count: named.length, events: named.slice(0, MAXIMUM_NOW_EVENT_COUNT) };
}
