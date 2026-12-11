import type { IconName } from "@/design/components/Icon";
import type { PublicDataSourceId } from "@/i18n/LandingMessages";

/** 공공데이터 카드 순서와 아이콘: 추가할 때 여기 한 줄 + 문구(en, ko) */
export const publicDataSources: Array<{
  sourceId: PublicDataSourceId;
  iconName: IconName;
}> = [
  { sourceId: "seoulTransit", iconName: "seoul" },
  { sourceId: "tourApi", iconName: "signpost" },
  { sourceId: "cityData", iconName: "map" },
  { sourceId: "culturalEvents", iconName: "sparkles" },
  { sourceId: "publicReservation", iconName: "ticket" },
  { sourceId: "restaurantLicense", iconName: "cutlery" },
  { sourceId: "visitSeoul", iconName: "landmark" },
  { sourceId: "publicToilets", iconName: "info" },
];
