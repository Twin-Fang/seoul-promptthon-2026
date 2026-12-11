import type { NearbyInfo, NearbyPlace } from "@/api/seoulitApiTypes";
import type { CityNow } from "@/api/seoulitLiveInfoApiTypes";
import type { IconName } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { ExampleCard } from "./resultExamples";

const toWalkText = (walkMinutes: number | null, messages: TravelerMessages) =>
  walkMinutes === null ? "" : messages.formatWalkMinutes(walkMinutes);

const toPlaceCard = (iconName: IconName, label: string, messages: TravelerMessages) => (place: NearbyPlace) => ({
  iconName,
  label,
  title: place.title,
  description: [toWalkText(place.walkMinutes, messages), place.address].filter(Boolean).join(" · "),
});

/** 실제 응답 > 맛집, 행사, 편의 카드 (없으면 빈 목록 > 호출부에서 예시) */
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
  const safety: ExampleCard[] = (nearbyInfo?.facilities ?? [])
    .filter((facility) => facility.type === "toilet")
    .map((facility) => ({
      iconName: "info",
      label: messages.nearbyFacilityTypeText[facility.type],
      title: facility.name,
      description: toWalkText(facility.walkMinutes, messages),
    }));
  return { restaurants, events, safety };
}
