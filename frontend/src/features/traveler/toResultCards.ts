import type { NearbyInfo, NearbyPlace } from "@/api/seoulitApiTypes";
import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";
import type { IconName } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { isEventOpenFromToday, isNotFinished } from "./nearbyEventSchedule.ts";
import { toSeoulCardPeriod } from "./toSeoulCardPeriod.ts";

export interface ResultCard {
  iconName: IconName;
  label: string;
  title: string;
  description: string;
  // 장소 사진 (없으면 색 판 + 아이콘)
  imageUrl?: string | null;
  // 상세 창에 보일 주변 장소 원본 값 (없으면 상세 창 없음)
  place?: NearbyPlace;
  // 주변 장소가 아닌 카드(도시데이터 행사)의 홈페이지와 원본
  linkUrl?: string | null;
  rawData?: unknown;
}

const toWalkText = (walkMinutes: number | null, messages: TravelerMessages) =>
  walkMinutes === null ? "" : messages.formatWalkMinutes(walkMinutes);

// 분류 칩에 넣을 수 있는 길이 (넘으면 숨김)
const MAXIMUM_CATEGORY_NAME_LENGTH = 12;
// 영문 대문자 2~3자 분류 코드 (FD, EV, VE 등)
const CATEGORY_CODE_PATTERN = /^[A-Z]{2,3}$/;

/** 분류 > 표시 이름: "축제-문화/예술" > "축제", 코드·빈 값·긴 값은 undefined (변환의 원본은 백엔드, 여기는 방어용) */
export function toDisplayCategoryName(subcategory: string | null | undefined) {
  const name = subcategory?.split("-")[0].trim();
  if (!name || name.length > MAXIMUM_CATEGORY_NAME_LENGTH || CATEGORY_CODE_PATTERN.test(name)) {
    return undefined;
  }
  return name;
}

/** 칩 문구: 분류[, 무료] (분류명이 없거나 코드가 새면 구역 이름) */
function toChipText(place: NearbyPlace, fallbackLabel: string, freeText: string) {
  const label = toDisplayCategoryName(place.subcategory) ?? fallbackLabel;
  return place.isFree === true ? `${label}, ${freeText}` : label;
}

// 제목 앞 상점 유형 대괄호 접두사 ("[사후면세점] ")
const SHOP_TYPE_PREFIX_PATTERN = /^\[[^\]]+\]\s*/;

/** 카드 제목 > 앞 대괄호 접두사 제거 (제거하면 빈 값이 되면 원문 유지) */
export function toCardTitle(rawTitle: string): string {
  return rawTitle.replace(SHOP_TYPE_PREFIX_PATTERN, "").trim() || rawTitle;
}

// 설명 줄: 기간(행사·프로그램) · 도보 시간 · 열리는 곳 이름(없으면 주소)
const toPlaceCard =
  (iconName: IconName, label: string, freeText: string, messages: TravelerMessages) =>
  (place: NearbyPlace): ResultCard => ({
  iconName,
  label: toChipText(place, label, freeText),
  title: toCardTitle(place.title),
  imageUrl: place.imageUrl,
  place,
  description: [
    toSeoulCardPeriod(place.startsOn ?? place.endsOn ?? null, place.endsOn ?? place.startsOn ?? null, messages.uiLanguage, messages.waiting.yearRoundText),
    toWalkText(place.walkMinutes, messages),
    place.venue ?? place.address,
  ].filter(Boolean).join(" · "),
});

/** 실제 응답 > 가볼 만한 곳, 맛집, 행사, 프로그램 카드 (없으면 빈 목록 > 구역 숨김) */
export function toResultCards(
  nearbyInfo: NearbyInfo | null,
  cityNow: CityNow | null,
  labels: { visit: string; food: string; events: string; programs: string; free: string; paid: string },
  messages: TravelerMessages,
  // 지금 보고 있는 장소의 이름들 (가볼 만한 곳에서 제외)
  currentPlaceNames: string[],
  now: Date = new Date(),
) {
  const spots = (nearbyInfo?.attractions ?? [])
    .filter((attraction) => !currentPlaceNames.includes(attraction.title))
    .map(toPlaceCard("landmark", labels.visit, labels.free, messages));
  const restaurants = (nearbyInfo?.restaurants ?? []).map(toPlaceCard("cutlery", labels.food, labels.free, messages));
  const events: ResultCard[] = [
    // 끝난 행사와 날짜를 모르는 행사(관광공사 행사 중 기간 없는 것)는 뺌
    ...(nearbyInfo?.events ?? []).filter((event) => isEventOpenFromToday(event, now)).map(toPlaceCard("ticket", labels.events, labels.free, messages)),
    ...(cityNow?.events ?? []).map((event) => ({
      iconName: "ticket" as const,
      label: [
        labels.events,
        event.isPaid === "N" && labels.free,
        event.isPaid === "Y" && labels.paid,
      ].filter(Boolean).join(", "),
      title: event.name,
      // https 화면에서 http 사진은 차단됨
      imageUrl: event.thumbnailUrl?.replace(/^http:/, "https:"),
      linkUrl: event.url,
      rawData: event,
      description: [event.period, event.place].filter(Boolean).join(" · "),
    })),
  ];
  const programs = (nearbyInfo?.programs ?? []).filter((program) => isNotFinished(program, now)).map(toPlaceCard("sparkles", labels.programs, labels.free, messages));
  return { spots, restaurants, events, programs };
}
