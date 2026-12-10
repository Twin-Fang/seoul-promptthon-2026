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
  { sourceId: "weather", iconName: "rain" },
  { sourceId: "airKorea", iconName: "wind" },
  { sourceId: "culturalEvents", iconName: "sparkles" },
  { sourceId: "publicReservation", iconName: "ticket" },
  { sourceId: "smallBusiness", iconName: "store" },
  { sourceId: "restaurantLicense", iconName: "cutlery" },
  { sourceId: "heritage", iconName: "landmark" },
  { sourceId: "barrierFree", iconName: "stroller" },
  { sourceId: "touristInformation", iconName: "info" },
];
