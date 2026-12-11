import type { NearbyInfo, NearbyPlace } from "@/api/seoulitApiTypes";
import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";
import type { IconName } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { ExampleCard } from "./resultExamples";

// 편의 구역에 두는 시설 (나머지는 이동 수단)
const COMFORT_FACILITY_TYPES = ["toilet", "touristInformation"];

const toWalkText = (walkMinutes: number | null, messages: TravelerMessages) =>
  walkMinutes === null ? "" : messages.formatWalkMinutes(walkMinutes);

const toPlaceCard = (iconName: IconName, label: string, messages: TravelerMessages) => (place: NearbyPlace) => ({
  iconName,
  label,
  title: place.title,
  description: [toWalkText(place.walkMinutes, messages), place.address].filter(Boolean).join(" · "),
});

/** 실제 응답 > 맛집, 행사, 편의, 이동 시설 카드 (없으면 빈 목록 > 호출부에서 예시) */
export function toResultCards(
  nearbyInfo: NearbyInfo | null,
  cityNow: CityNow | null,
  labels: { food: string; events: string },
  messages: TravelerMessages,
) {
  const restaurants: ExampleCard[] = (nearbyInfo?.restaurants ?? []).map(toPlaceCard("cutlery", labels.food, messages));
  const events: ExampleCard[] = [
    ...(nearbyInfo?.events ?? []).map(toPlaceCard("ticket", labels.events, messages)),
    ...(cityNow?.events ?? []).map((event) => ({
      iconName: "ticket" as const,
      label: labels.events,
      title: event.name,
      description: [event.period, event.place].filter(Boolean).join(" · "),
    })),
  ];
  const toFacilityCard = (facility: NearbyInfo["facilities"][number]): ExampleCard => ({
    iconName: COMFORT_FACILITY_TYPES.includes(facility.type) ? "info" : "signpost",
    label: messages.nearbyFacilityTypeText[facility.type],
    title: facility.name,
    description: toWalkText(facility.walkMinutes, messages),
  });
  const facilities = nearbyInfo?.facilities ?? [];
  // 편의 구역(화장실·관광안내소)과 이동 수단(지하철·버스·자전거)으로 나눔
  const safety = facilities.filter((facility) => COMFORT_FACILITY_TYPES.includes(facility.type)).map(toFacilityCard);
  const moves = facilities.filter((facility) => !COMFORT_FACILITY_TYPES.includes(facility.type)).map(toFacilityCard);
  return { restaurants, events, safety, moves };
}
