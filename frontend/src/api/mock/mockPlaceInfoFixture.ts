/** 모의 모드 전용: 장소 주변·실시간 정보 예시 */
import type { OfficialInfo } from "../seoulitOfficialInfoApiTypes";
import type { CityNow, Transit } from "../seoulitLiveInfoApiTypes";

// 주변 정보 예시 (시설, 맛집, 행사, 가볼 만한 곳, 프로그램)
export const mockNearbyInfo = {
  facilities: [
    { type: "subway", name: "Jongno 3-ga Exit 4", walkMinutes: 4, distanceMeters: 210 },
    { type: "bus", name: "Changdeokgung stop", walkMinutes: 3, distanceMeters: 160 },
    { type: "touristInformation", name: "광장시장 관광안내소", walkMinutes: 2, distanceMeters: 90 },
    { type: "toilet", name: "시장 동문 쪽 공중화장실", walkMinutes: 1, distanceMeters: 60 },
  ],
  restaurants: [{ id: "tour-2378061", title: "Ikseon Dumpling House", address: null, venue: null, walkMinutes: 3 }],
  events: [
    { id: "event-c530327e31b65030", title: "Night walk at Unhyeongung", address: null, venue: null, walkMinutes: 9, startsOn: "2026-12-01", endsOn: "2027-03-31" },
    // 날짜를 모르는 행사와 끝난 행사는 목록에서 빠짐 (#459)
    { id: "tour-141759", title: "Jongmyo Daejae", address: null, venue: null, walkMinutes: 9, startsOn: null, endsOn: null },
    { id: "event-finished", title: "Finished autumn market", address: null, venue: null, walkMinutes: 4, startsOn: "2026-10-01", endsOn: "2026-11-30" },
  ],
  attractions: [
    { id: "tour-130284", title: "Unhyeongung", address: "Jongno-gu", venue: null, walkMinutes: 6 },
    { id: "tour-1000001", title: "Changdeokgung", address: "Jongno-gu", venue: null, walkMinutes: 11 },
  ],
  programs: [{ id: "program-S2600001", title: "Hanji craft class", address: "Jongno-gu", venue: "Seoul Craft Museum", walkMinutes: 12 }],
};

export const mockCityNow: CityNow = {
  status: "ok",
  areaName: "익선동",
  distanceMeters: 120,
  crowd: {
    level: "약간 붐빔",
    message: "사람이 몰려 있을 수 있어요.",
    measuredAt: "2026-12-11 14:05",
    forecasts: ["여유", "보통", "보통", "붐빔", "붐빔", "붐빔", "붐빔", "붐빔", "보통", "여유", "여유", "보통", "보통"].map((level, index) => ({
      time: `2026-12-11 ${10 + index}:00`,
      level,
    })),
  },
  weather: { observedAt: "2026-12-11 14:00", temperature: "3.0", precipitationMessage: "눈 또는 비 소식이 없어요." },
  air: { grade: "좋음", pm25: "18", measuredAt: "2026-12-11 14:00", station: null },
  events: [{ name: "운현궁 야간 산책", period: "2026-12-01~2026-12-31", place: "운현궁", url: null }],
};

export const mockTransit: Transit = {
  status: "ok",
  subwayArrivals: [{ station: "종로3가", line: "1호선", direction: "청량리행", message: "3분 후 도착" }],
  busStops: [{ name: "창덕궁 앞", distanceMeters: 160, arrivals: [{ route: "109", firstArrival: "4분 후" }] }],
  parkingLots: [{ name: "낙원상가 공영주차장", capacity: 120, parkedCount: 88 }],
  bikeStations: [{ name: "종로5가 지하쇼핑센터 14번출구", distanceMeters: 180, availableBikes: 7, totalRacks: 10 }],
};

// 재단 공식 정보 예시 (사진 주소는 운영과 같은 비짓서울 형태)
export const mockFoundationInfoWithImages: OfficialInfo = {
  language: "en",
  title: "Gamkkotdang",
  summary: null,
  hours: null,
  closedDays: null,
  usageFee: null,
  address: null,
  phone: null,
  homepage: null,
  subwayInfo: null,
  images: [72834, 72835, 72836].map(
    (parentSn) => `https://api.visitseoul.net/comm/getImage?srvcId=MEDIA&parentSn=${parentSn}&fileTy=MEDIA&fileNo=1&thumbTy=M`,
  ),
};
