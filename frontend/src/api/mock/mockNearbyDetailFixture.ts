/** 모의 모드 전용: 주변 장소 상세 예시 (장소 ID별 고정 응답, 모르는 ID는 없는 장소) */
import { SeoulitApiError } from "../SeoulitApiError";
import type { NearbyBasicPlace, NearbyDetail } from "../seoulitApiTypes";

const emptyDetail: Omit<NearbyDetail, "place"> = {
  summary: null,
  closedDays: null,
  phone: null,
  audience: null,
  reservationStatus: null,
  subway: [],
  accessibility: null,
};

const emptyPlace: NearbyBasicPlace = {
  title: "",
  imageUrl: null,
  address: null,
  venue: null,
  categoryCode: null,
  categoryName: null,
  isFree: null,
  source: null,
  homepage: null,
  startsOn: null,
  endsOn: null,
  priceText: null,
  openingHours: null,
  latitude: null,
  longitude: null,
  openStatus: null,
};

// 정보가 많은 장소 (사진·좌표·영업 상태·편의시설 모두 있음)
const fullPlaceDetail: NearbyDetail = {
  summary: "조선 후기 흥선대원군의 사저로, 고종이 왕위에 오르기 전까지 자란 곳입니다. 한옥 구조와 전통 혼례 재현 행사를 볼 수 있어요.",
  closedDays: "매주 월요일",
  phone: "02-3701-7754",
  audience: "누구나",
  reservationStatus: "현장 접수",
  subway: [{ name: "안국역", lines: ["3호선"], distanceMeters: 280, walkMinutes: 4 }],
  accessibility: { wheelchair: "대여 가능", elevator: "없음", restroom: "장애인 화장실 있음", parking: "주차 불가", route: "정문 경사로 있음", stroller: "대여 가능", lactationRoom: "없음" },
  place: {
    ...emptyPlace,
    title: "운현궁",
    imageUrl: "/home/hero-palace.jpg",
    address: "서울 종로구 삼일대로 464",
    categoryCode: "attraction",
    categoryName: "역사 관광지",
    isFree: false,
    source: "tourApi",
    // 스킴 없는 홈페이지 (https:// 가 붙어 "웹사이트 열기" 버튼이 나옴)
    homepage: "www.unhyeongung.or.kr",
    priceText: "성인 1,000원",
    openingHours: "09:00-18:00 (동절기 17:00까지)",
    latitude: 37.5742,
    longitude: 126.9867,
    openStatus: { state: "open", opensAt: null, closesAt: "18:00" },
  },
  // 번역한 값이 있는 장소 (AI 번역 표시)
  isTranslated: true,
};

// 행사: 기간·열리는 곳이 있고 영업시간은 없음
const eventDetail: NearbyDetail = {
  ...emptyDetail,
  summary: "한옥 마당에서 열리는 겨울 야간 산책 행사입니다.",
  place: {
    ...emptyPlace,
    title: "운현궁 야간 산책",
    imageUrl: "/home/hero-deoksugung.jpg",
    address: "종로구",
    venue: "운현궁 양관",
    categoryCode: "event",
    categoryName: "축제",
    isFree: true,
    source: "seoulCulturalEvent",
    startsOn: "2026-12-01",
    endsOn: "2026-12-31",
    latitude: 37.5742,
    longitude: 126.9867,
  },
};

// 사진 없는 식당 (좌표는 있어 지도가 오른쪽 칸을 채움)
const noPhotoDetail: NearbyDetail = {
  ...emptyDetail,
  place: {
    ...emptyPlace,
    title: "익선동 만두집",
    address: "서울 종로구 수표로28길 17",
    categoryCode: "restaurant",
    categoryName: "식당",
    source: "tourApi",
    openingHours: "11:00-21:00",
    latitude: 37.5746,
    longitude: 126.9894,
  },
};

// 사진도 좌표도 없는 장소 (한 열)
const plainDetail: NearbyDetail = {
  ...emptyDetail,
  place: { ...emptyPlace, title: "창덕궁 앞 쉼터", address: "서울 종로구 돈화문로", source: "tourApi" },
};

const detailByPlaceId: Record<string, NearbyDetail> = {
  "tour-130284": fullPlaceDetail,
  "event-c530327e31b65030": eventDetail,
  "tour-2378061": noPhotoDetail,
  "tour-1000001": plainDetail,
};

/** 장소 ID > 상세 (형식이 틀리면 서버처럼 400, 없는 장소는 place 가 null) */
export function resolveMockNearbyDetail(placeId: string): NearbyDetail {
  if (!/^(tour|event|program)-[A-Za-z0-9]{1,40}$/.test(placeId)) {
    throw new SeoulitApiError("INVALID_INPUT", "Unknown place id.", 400);
  }
  return detailByPlaceId[placeId] ?? { ...emptyDetail, place: null };
}
