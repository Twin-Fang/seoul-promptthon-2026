import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { ResultSectionId } from "@/features/traveler/resultSectionIds";
import { toIntlLocale } from "@/core/uiLanguages";
import { resultMessagesOtherLanguages } from "./resultMessagesOtherLanguages";

/** 결과 화면 문구: 머리글, 장소 카드 줄, 상세, 교차 확인 목록 */
export interface ResultMessages {
  formatFoundTitle: (placeCount: number, isFromVideo: boolean) => string;
  placeRowLabel: string;
  previousPlacesLabel: string;
  nextPlacesLabel: string;
  momentReasonTitle: string;
  // 카드의 확인 출처 라벨
  officialSourceText: string;
  publicDataSourceText: string;
  mapDataSourceText: string;
  missingSourceText: string;
  officialMatchText: string;
  officialPanelTitle: string;
  nearestStationLabel: string;
  locatedPanelTitle: string;
  openMapButton: string;
  officialPageButton: string;
  operatingInfoLabel: string;
  officialLanguagesLabel: string;
  moreInfoTitle: string;
  formatAsOf: (timeText: string) => string;
  formatExit: (exitNumber: string) => string;
  // 실시간 교통 카드의 출처
  transitSourceText: Record<"subway" | "bus" | "bike" | "parking", string>;
  // 실시간 값이 없는 교통 카드의 출처 (재단 공식 정보)
  officialTransitSourceText: string;
  nearbyEventLabel: string;
  // 지금 상황 카드: 모델이 정리한 안내 표시, 오늘, 행사 구역으로 가는 문구
  aiGuideLabel: string;
  todayText: string;
  viewAllEventsText: string;
  freeText: string;
  noMapText: string;
  checkListTitle: string;
  visitSeoulCheck: string;
  visitSeoulMissing: string;
  languageCheckTitle: string;
  formatLanguageCheck: (languageNames: string) => string;
  realtimeCheckTitle: string;
  formatRealtimeCheck: (areaName: string) => string;
  publicDataCheckTitle: string;
  publicDataCheck: string;
  mapDataCheckTitle: string;
  mapDataCheck: string;
  profileRowLabel: string;
  editProfileButton: string;
  summarySectionTitle: string;
  menuLabel: string;
  nearbySpotsTitle: string;
  nearbyFoodTitle: string;
  otherShortsTitle: string;
  formatShortStartLabel: (timeText: string) => string;
  formatViewCount: (viewCount: number) => string;
  nearbyCultureTitle: string;
  viewDetailLabel: string;
  sourceNameBySource: Record<string, string>;
  detailLabels: Record<"period" | "venue" | "address" | "walk" | "price" | "hours" | "free" | "homepage" | "close" | "closedDays" | "audience" | "reservation" | "phone" | "subway" | "accessibility"
    | "wheelchair" | "elevator" | "restroom" | "parking" | "route" | "stroller" | "lactationRoom", string>;
  viewOnMapLabel: string;
  savePlaceLabel: string;
  sectionNames: Record<ResultSectionId, string>;
  feedbackQuestion: string;
  feedbackYes: string;
  feedbackNo: string;
  feedbackThanks: string;
  feedbackFailed: string;
  nowTitle: string;
  congestionLabel: string;
  weatherLabel: string;
  formatEventCount: (eventCount: number) => string;
  formatCalmestTime: (hourText: string) => string;
  airLabel: string;
  forecastHint: string;
  formatHourTick: (hourText: string) => string;
  formatFineDust: (pm25Text: string) => string;
  // 대기질·예보 원문(한국어) > 표시 문구
  airGradeText: Record<string, string>;
  chooseForTransitText: string;
  // 접힌 나머지 교통 카드 머리 줄
  formatMoreTransit: (count: number) => string;
  // 접힌 나머지 편의·안전 카드 머리 줄
  formatMoreFacilities: (count: number) => string;
  parkingTitle: string;
  // 편의와 안전 구역: 제목 줄 오른쪽 안내, 시설 종류별 출처
  safetyDisclaimerText: string;
  facilitySourceText: Record<"toilet" | "touristInformation", string>;
  formatParkingCount: (count: number) => string;
  formatBikeCount: (count: number) => string;
  openStateText: Record<"open" | "break" | "closed", string>;
  formatClosesAt: (timeText: string) => string;
  formatOpensAt: (timeText: string) => string;
  formatSunset: (timeText: string) => string;
  verifiedSourceChecks: Record<"tourApi" | "businessLicense" | "mapSearch", { title: string; description: string }>;
}

const resultMessagesByLanguage: Record<UiLanguage, ResultMessages> = {
  ko: {
    formatFoundTitle: (placeCount, isFromVideo) =>
      `${isFromVideo ? "영상" : "글"}에서 장소 ${placeCount}곳을 찾았어요`,
    placeRowLabel: "찾은 장소",
    previousPlacesLabel: "이전 장소 보기",
    nextPlacesLabel: "다음 장소 보기",
    momentReasonTitle: "AI가 영상에서 찾았어요",
    officialSourceText: "공식정보 일치",
    publicDataSourceText: "공공데이터로 확인",
    mapDataSourceText: "지도에서 위치 확인",
    missingSourceText: "공식 데이터에 없음",
    officialMatchText: "서울관광재단 공식 정보와 일치해요",
    officialPanelTitle: "Visit Seoul 공식 정보",
    nearestStationLabel: "가까운 역",
    locatedPanelTitle: "위치 확인 정보",
    openMapButton: "지도에서 열기",
    officialPageButton: "공식 안내 페이지",
    operatingInfoLabel: "운영 정보",
    officialLanguagesLabel: "공식 외국어",
    moreInfoTitle: "자세한 정보",
    formatAsOf: (timeText) => `오늘 ${timeText} 기준`,
    formatExit: (exitNumber) => `${exitNumber}번 출구`,
    transitSourceText: { subway: "서울시 지하철 실시간 도착정보", bus: "서울시 버스 도착정보", bike: "서울시 따릉이 실시간 정보", parking: "서울시 실시간 주차 정보" },
    officialTransitSourceText: "서울관광재단 공식 정보",
    nearbyEventLabel: "주변 행사",
    aiGuideLabel: "AI 요약",
    todayText: "오늘",
    viewAllEventsText: "행사·문화 모두 보기",
    freeText: "무료",
    noMapText: "이 장소는 위 지도 링크에서 확인해 주세요",
    checkListTitle: "공공데이터 교차 확인",
    visitSeoulCheck: "공식 관광 정보에 등록돼 있어요",
    visitSeoulMissing: "공식 관광 정보에서 찾지 못했어요",
    languageCheckTitle: "다국어 소개",
    formatLanguageCheck: (languageNames) => `${languageNames} 소개가 있어요`,
    realtimeCheckTitle: "서울 실시간 도시데이터",
    formatRealtimeCheck: (areaName) => `${areaName} 측정값이 있어요`,
    publicDataCheckTitle: "음식점·카페 인허가 데이터",
    publicDataCheck: "영업 신고 정보로 위치를 확인했어요",
    mapDataCheckTitle: "카카오 지도",
    mapDataCheck: "지도 검색으로 위치를 확인했어요",
    profileRowLabel: "내 정보",
    editProfileButton: "수정",
    summarySectionTitle: "영상 요약과 공유",
    menuLabel: "결과 구역",
    nearbySpotsTitle: "근처 가볼 만한 곳",
    nearbyFoodTitle: "근처 맛집과 카페",
    otherShortsTitle: "이 장소가 나온 다른 쇼츠",
    formatShortStartLabel: (timeText) => `${timeText}부터 보기`,
    formatViewCount: (viewCount) => `조회수 ${viewCount.toLocaleString(toIntlLocale("ko"))}회`,
    nearbyCultureTitle: "근처 행사와 문화",
    viewDetailLabel: "상세 정보",
    sourceNameBySource: {
      tourApi: "공공데이터 · 한국관광공사",
      seoulCulturalEvent: "공공데이터 · 서울 문화행사",
      seoulReservation: "공공데이터 · 서울 공공서비스예약",
      visitSeoul: "비짓서울 · 서울관광재단",
    },
    detailLabels: { period: "기간", venue: "장소", address: "주소", walk: "거리", price: "요금", hours: "시간", free: "무료", homepage: "웹사이트 열기", close: "닫기", closedDays: "휴무", audience: "관람 대상", reservation: "예약", phone: "전화", subway: "지하철", accessibility: "편의시설", wheelchair: "휠체어", elevator: "엘리베이터", restroom: "화장실", parking: "주차", route: "접근로", stroller: "유모차", lactationRoom: "수유실" },
    viewOnMapLabel: "지도에서 보기",
    savePlaceLabel: "장소 저장",
    sectionNames: { now: "지금 이 곳", visit: "가볼 만한 곳", food: "맛집·카페", events: "행사·문화", directions: "가는 방법", safety: "편의와 안전", programs: "프로그램" },
    feedbackQuestion: "이 결과가 맞나요?",
    feedbackYes: "맞아요",
    feedbackNo: "달라요",
    feedbackThanks: "의견을 받았어요",
    feedbackFailed: "보내지 못했어요. 다시 눌러 주세요",
    nowTitle: "지금 가도 괜찮을까요?",
    congestionLabel: "혼잡도",
    weatherLabel: "날씨",
    formatEventCount: (eventCount) => `${eventCount}개`,
    formatCalmestTime: (hourText) => `덜 붐비는 시간: ${hourText}시`,
    airLabel: "대기질",
    forecastHint: "시간대별 예상 혼잡도예요.",
    formatHourTick: (hourText) => `${hourText}시`,
    formatFineDust: (pm25Text) => `초미세먼지 ${pm25Text}µg/m³`,
    airGradeText: {},
    chooseForTransitText: "위에서 장소를 누르면 지금 교통 정보를 보여드려요.",
    formatMoreTransit: (count) => `주변 교통 ${count}곳 더 보기`,
    formatMoreFacilities: (count) => `주변 시설 ${count}곳 더 보기`,
    parkingTitle: "주차장",
    safetyDisclaimerText: "안전•의료 위치 정보는 참고용이에요",
    facilitySourceText: { toilet: "서울시 공중화장실", touristInformation: "카카오 지도" },
    formatParkingCount: (count) => `${count}면`,
    formatBikeCount: (count) => `${count}대`,
    openStateText: { open: "영업 중", break: "브레이크타임", closed: "영업 종료" },
    formatClosesAt: (timeText) => `${timeText}까지`,
    formatOpensAt: (timeText) => `${timeText}에 열어요`,
    formatSunset: (timeText) => `일몰 ${timeText}`,
    verifiedSourceChecks: {
      tourApi: { title: "한국관광공사", description: "관광정보에 등록돼 있어요" },
      businessLicense: { title: "음식점·카페 인허가 데이터", description: "영업 신고 정보가 있어요" },
      mapSearch: { title: "카카오 지도", description: "지도 검색에서도 확인했어요" },
    },
  },
  en: {
    formatFoundTitle: (placeCount, isFromVideo) =>
      `We found ${placeCount} ${placeCount === 1 ? "place" : "places"} in this ${isFromVideo ? "video" : "text"}`,
    placeRowLabel: "Places found",
    previousPlacesLabel: "Previous places",
    nextPlacesLabel: "More places",
    momentReasonTitle: "Found by AI in the video",
    officialSourceText: "Matches official info",
    publicDataSourceText: "Confirmed by public data",
    mapDataSourceText: "Located on a map",
    missingSourceText: "Not in official data",
    officialMatchText: "Matches Seoul Tourism Organization information",
    officialPanelTitle: "Visit Seoul official info",
    nearestStationLabel: "Nearest station",
    locatedPanelTitle: "Location details",
    openMapButton: "Open in maps",
    officialPageButton: "Official page",
    operatingInfoLabel: "Hours",
    officialLanguagesLabel: "Official languages",
    moreInfoTitle: "More details",
    formatAsOf: (timeText) => `As of ${timeText} today`,
    formatExit: (exitNumber) => `Exit ${exitNumber}`,
    transitSourceText: { subway: "Seoul Real-time City Data (subway)", bus: "Seoul real-time bus arrivals", bike: "Seoul public bike live data", parking: "Seoul live parking data" },
    officialTransitSourceText: "Seoul Tourism Organization official data",
    nearbyEventLabel: "Nearby events",
    aiGuideLabel: "AI summary",
    todayText: "Today",
    viewAllEventsText: "See all events",
    freeText: "Free",
    noMapText: "Check this place with the map links",
    checkListTitle: "Cross-checked with public data",
    visitSeoulCheck: "Listed in the official tourism information",
    visitSeoulMissing: "Not found in the official tourism information",
    languageCheckTitle: "Multilingual guides",
    formatLanguageCheck: (languageNames) => `Available in ${languageNames}`,
    realtimeCheckTitle: "Seoul real-time city data",
    formatRealtimeCheck: (areaName) => `Live readings for ${areaName}`,
    publicDataCheckTitle: "Restaurant and cafe licence data",
    publicDataCheck: "Location confirmed from the business registration",
    mapDataCheckTitle: "Kakao Map",
    mapDataCheck: "Location confirmed by map search",
    profileRowLabel: "About you",
    editProfileButton: "Edit",
    summarySectionTitle: "Video summary and sharing",
    menuLabel: "Result sections",
    nearbySpotsTitle: "Nearby places to visit",
    nearbyFoodTitle: "Nearby food and cafes",
    otherShortsTitle: "Other Shorts featuring this place",
    formatShortStartLabel: (timeText) => `Watch from ${timeText}`,
    formatViewCount: (viewCount) => `${viewCount.toLocaleString(toIntlLocale("en"))} views`,
    nearbyCultureTitle: "Nearby events and culture",
    viewDetailLabel: "Details",
    sourceNameBySource: {
      tourApi: "Public data · Korea Tourism Organization",
      seoulCulturalEvent: "Public data · Seoul cultural events",
      seoulReservation: "Public data · Seoul reservations",
      visitSeoul: "Visit Seoul · Seoul Tourism Organization",
    },
    detailLabels: { period: "Dates", venue: "Venue", address: "Address", walk: "Walk", price: "Price", hours: "Hours", free: "Free", homepage: "Open website", close: "Close", closedDays: "Closed", audience: "Audience", reservation: "Booking", phone: "Phone", subway: "Subway", accessibility: "Accessibility", wheelchair: "Wheelchair", elevator: "Elevator", restroom: "Restroom", parking: "Parking", route: "Route", stroller: "Stroller", lactationRoom: "Nursing room" },
    viewOnMapLabel: "View on map",
    savePlaceLabel: "Save place",
    sectionNames: { now: "Right now", visit: "Places to visit", food: "Food and cafes", events: "Events and culture", directions: "Getting there", safety: "Comfort and safety", programs: "Programs" },
    feedbackQuestion: "Is this result right?",
    feedbackYes: "Yes",
    feedbackNo: "No",
    feedbackThanks: "Thanks for telling us",
    feedbackFailed: "Could not send. Please try again",
    nowTitle: "Is now a good time to go?",
    congestionLabel: "Crowds",
    weatherLabel: "Weather",
    formatEventCount: (eventCount) => `${eventCount}`,
    formatCalmestTime: (hourText) => `Least crowded around ${hourText}:00`,
    airLabel: "Air quality",
    forecastHint: "Expected crowding by hour",
    formatHourTick: (hourText) => hourText,
    formatFineDust: (pm25Text) => `PM2.5 ${pm25Text}µg/m³`,
    airGradeText: { 좋음: "Good", 보통: "Moderate", 나쁨: "Bad", "매우나쁨": "Very bad", "매우 나쁨": "Very bad" },
    chooseForTransitText: "Tap a place above to see live transit.",
    formatMoreTransit: (count) => `Show ${count} more nearby`,
    formatMoreFacilities: (count) => `Show ${count} more facilities`,
    parkingTitle: "Parking",
    safetyDisclaimerText: "Safety and medical locations are for reference only",
    facilitySourceText: { toilet: "Seoul public toilets", touristInformation: "Kakao Map" },
    formatParkingCount: (count) => `${count} ${count === 1 ? "space" : "spaces"}`,
    formatBikeCount: (count) => `${count} ${count === 1 ? "bike" : "bikes"}`,
    openStateText: { open: "Open now", break: "On break", closed: "Closed" },
    formatClosesAt: (timeText) => `until ${timeText}`,
    formatOpensAt: (timeText) => `opens at ${timeText}`,
    formatSunset: (timeText) => `Sunset ${timeText}`,
    verifiedSourceChecks: {
      tourApi: { title: "Korea Tourism Organization", description: "Listed in its tourism data" },
      businessLicense: { title: "Restaurant and cafe licence data", description: "A business registration exists" },
      mapSearch: { title: "Kakao Map", description: "Also found by map search" },
    },
  },
  ...resultMessagesOtherLanguages,
};

export function getResultMessages(uiLanguage: UiLanguage): ResultMessages {
  return resultMessagesByLanguage[uiLanguage];
}
