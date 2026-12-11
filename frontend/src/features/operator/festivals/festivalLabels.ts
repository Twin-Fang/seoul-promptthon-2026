/**
 * 축제·행사 표시 문구: 출처 이름, 기간 글, 거리 글
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type { Festival, FestivalSource } from "@/api/seoulitOperatorApiTypes";

export const festivalSources: readonly FestivalSource[] = [
  "visitSeoul",
  "seoulCulturalEvent",
];

const sourceLabelBySource: Record<FestivalSource, string> = {
  visitSeoul: "비짓서울",
  seoulCulturalEvent: "서울시 문화행사",
};

/** 출처 코드 > 이름 (모르는 값은 그대로) */
export function toFestivalSourceLabel(source: string): string {
  return sourceLabelBySource[source as FestivalSource] ?? source;
}

/** yyyy-MM-dd > yyyy.MM.dd */
function toDottedDate(dateText: string): string {
  return dateText.replaceAll("-", ".");
}

/** 기간 글: 하루면 한 날짜, 아니면 "시작 ~ 끝" */
export function toFestivalPeriodText(festival: Pick<Festival, "startsOn" | "endsOn">): string {
  const startsOn = toDottedDate(festival.startsOn);
  const endsOn = toDottedDate(festival.endsOn);
  return startsOn === endsOn ? startsOn : `${startsOn} ~ ${endsOn}`;
}

/** 거리 글: 1km 아래는 미터, 이상은 소수 한 자리 km (거리를 모르면 빈 글) */
export function toFestivalDistanceText(distanceMeters: number | null): string {
  if (distanceMeters === null) return "";
  return distanceMeters < 1000
    ? `${Math.round(distanceMeters)}m`
    : `${(distanceMeters / 1000).toFixed(1)}km`;
}
