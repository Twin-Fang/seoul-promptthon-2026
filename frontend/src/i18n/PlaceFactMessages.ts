import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 응답 값 표시용 라벨: 공식 정보, 시설, 교통, 지금 상황 */
export type PlaceFactMessages = Record<
  | "allDataTitle"
  | "descriptionLabel"
  | "categoryLabel"
  | "businessDaysLabel"
  | "tagsLabel"
  | "localNamesLabel"
  | "licensedOnLabel"
  | "stopNumberLabel"
  | "accessibleLabel"
  | "indoorLabel"
  | "outdoorLabel"
  | "placementLabel"
  | "levelLabel"
  | "freeLabel"
  | "paidLabel"
  | "stationLabel",
  string
> & {
  formatToward: (directionText: string) => string;
  formatPopulation: (minimum: string, maximum: string) => string;
  formatTemperatureRange: (minimum: string, maximum: string) => string;
  formatSunrise: (timeText: string) => string;
  formatCoarseDust: (pm10Text: string) => string;
};

const placeFactMessagesByLanguage: Record<UiLanguage, PlaceFactMessages> = {
  ko: {
    allDataTitle: "전체 데이터",
    descriptionLabel: "상세 소개",
    categoryLabel: "분류",
    businessDaysLabel: "영업일",
    tagsLabel: "키워드",
    localNamesLabel: "다른 언어 이름",
    licensedOnLabel: "영업 신고일",
    stopNumberLabel: "정류장 번호",
    accessibleLabel: "장애인 이용 가능",
    indoorLabel: "실내",
    outdoorLabel: "실외",
    placementLabel: "설치 위치",
    levelLabel: "층",
    freeLabel: "무료",
    paidLabel: "유료",
    stationLabel: "측정소",
    formatToward: (directionText) => `${directionText} 방면`,
    formatPopulation: (minimum, maximum) => `현재 인구 ${Number(minimum).toLocaleString("ko-KR")}~${Number(maximum).toLocaleString("ko-KR")}명`,
    formatTemperatureRange: (minimum, maximum) => `최저 ${Number(minimum)}° · 최고 ${Number(maximum)}°`,
    formatSunrise: (timeText) => `일출 ${timeText}`,
    formatCoarseDust: (pm10Text) => `미세먼지 ${pm10Text}µg/m³`,
  },
  en: {
    allDataTitle: "All data",
    descriptionLabel: "Description",
    categoryLabel: "Category",
    businessDaysLabel: "Business days",
    tagsLabel: "Tags",
    localNamesLabel: "Names in other languages",
    licensedOnLabel: "Registered on",
    stopNumberLabel: "Stop no.",
    accessibleLabel: "Accessible",
    indoorLabel: "Indoor",
    outdoorLabel: "Outdoor",
    placementLabel: "Placement",
    levelLabel: "Floor",
    freeLabel: "Free",
    paidLabel: "Paid",
    stationLabel: "Station",
    formatToward: (directionText) => `to ${directionText}`,
    formatPopulation: (minimum, maximum) => `${Number(minimum).toLocaleString("en-US")}–${Number(maximum).toLocaleString("en-US")} people now`,
    formatTemperatureRange: (minimum, maximum) => `Low ${Number(minimum)}° · High ${Number(maximum)}°`,
    formatSunrise: (timeText) => `Sunrise ${timeText}`,
    formatCoarseDust: (pm10Text) => `PM10 ${pm10Text}µg/m³`,
  },
};

export function getPlaceFactMessages(uiLanguage: UiLanguage): PlaceFactMessages {
  return placeFactMessagesByLanguage[uiLanguage];
}
