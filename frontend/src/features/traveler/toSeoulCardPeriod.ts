/** 서울 소식 카드의 기간 문구: 날짜는 YYYY-MM-DD 를 UTC 로 읽어 월·일만 씀 (시간대에 따라 하루 밀리지 않게) */
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { toIntlLocale } from "../../core/uiLanguages.ts";

function parseUtcDate(dateText: string): Date {
  return new Date(`${dateText}T00:00:00Z`);
}

function toMonthDayText(date: Date, uiLanguage: UiLanguage): string {
  return uiLanguage === "ko"
    ? `${date.getUTCMonth() + 1}.${date.getUTCDate()}`
    : new Intl.DateTimeFormat(toIntlLocale(uiLanguage), {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(date);
}

// 끝 날짜가 시작일로부터 1년을 넘으면 기간이 아니라 상시로 봄
function isYearRound(startDate: Date, endDate: Date): boolean {
  const oneYearAfterStart = new Date(startDate);
  oneYearAfterStart.setUTCFullYear(startDate.getUTCFullYear() + 1);
  return endDate.getTime() > oneYearAfterStart.getTime();
}

/** 시작·끝 날짜 > 기간 문구 (둘 중 하나라도 없거나 읽을 수 없거나 시작이 끝보다 늦으면 null, 하루면 날짜 하나, 1년 넘으면 상시 문구) */
export function toSeoulCardPeriod(
  startsOn: string | null,
  endsOn: string | null,
  uiLanguage: UiLanguage,
  yearRoundText: string,
): string | null {
  if (startsOn === null || endsOn === null) {
    return null;
  }
  const startDate = parseUtcDate(startsOn);
  const endDate = parseUtcDate(endsOn);
  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    startDate.getTime() > endDate.getTime()
  ) {
    return null;
  }
  if (isYearRound(startDate, endDate)) {
    return yearRoundText;
  }
  const startText = toMonthDayText(startDate, uiLanguage);
  if (startsOn === endsOn) {
    return startText;
  }
  const separator = uiLanguage === "ko" ? " ~ " : uiLanguage === "ja" ? "〜" : " – ";
  return `${startText}${separator}${toMonthDayText(endDate, uiLanguage)}`;
}
