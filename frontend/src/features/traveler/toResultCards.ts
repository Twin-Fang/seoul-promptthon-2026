import type { NearbyInfo, NearbyPlace } from "@/api/seoulitApiTypes";
import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";
import type { IconName } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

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

// 분류 칩에 넣을 수 있는 길이 (넘으면 구역 이름)
const MAXIMUM_CHIP_LENGTH = 12;

/** 칩 문구: 분류[, 무료] (분류명은 한국어 원문이라 한국어 화면만, 값이 없으면 구역 이름) */
function toChipText(place: NearbyPlace, fallbackLabel: string, freeText: string, messages: TravelerMessages) {
  // "축제-문화/예술" > "축제"
  const kindName = messages.uiLanguage === "ko" ? place.subcategory?.split("-")[0].trim() : undefined;
  // 한글 분류명만 (VE, FD 같은 분류 코드는 구역 이름)
  const hasKindName = kindName !== undefined && kindName.length <= MAXIMUM_CHIP_LENGTH && /[가-힣]/.test(kindName);
  const label = hasKindName ? kindName : fallbackLabel;
  return place.isFree === true ? `${label}, ${freeText}` : label;
}

// 설명 줄: 도보 시간 · 열리는 곳 이름(없으면 주소)
const toPlaceCard =
  (iconName: IconName, label: string, freeText: string, messages: TravelerMessages) =>
  (place: NearbyPlace): ResultCard => ({
  iconName,
  label: toChipText(place, label, freeText, messages),
  title: place.title,
  imageUrl: place.imageUrl,
  place,
  description: [toWalkText(place.walkMinutes, messages), place.venue ?? place.address].filter(Boolean).join(" · "),
});

/** 실제 응답 > 가볼 만한 곳, 맛집, 행사, 프로그램 카드 (없으면 빈 목록 > 구역 숨김) */
export function toResultCards(
  nearbyInfo: NearbyInfo | null,
  cityNow: CityNow | null,
  labels: { visit: string; food: string; events: string; programs: string; free: string; paid: string },
  messages: TravelerMessages,
  // 지금 보고 있는 장소의 이름들 (가볼 만한 곳에서 제외)
  currentPlaceNames: string[],
) {
  const spots = (nearbyInfo?.attractions ?? [])
    .filter((attraction) => !currentPlaceNames.includes(attraction.title))
    .map(toPlaceCard("landmark", labels.visit, labels.free, messages));
  const restaurants = (nearbyInfo?.restaurants ?? []).map(toPlaceCard("cutlery", labels.food, labels.free, messages));
  const events: ResultCard[] = [
    ...(nearbyInfo?.events ?? []).map(toPlaceCard("ticket", labels.events, labels.free, messages)),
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
  const programs = (nearbyInfo?.programs ?? []).map(toPlaceCard("sparkles", labels.programs, labels.free, messages));
  return { spots, restaurants, events, programs };
}
