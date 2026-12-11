/**
 * 결과 화면 예시 값 모음: 실제 데이터가 없는 칸에만 쓰고, 화면에 "예시" 표시를 붙임
 * 데이터가 연동되면 해당 항목만 지우면 됨. 실제 가게·행사로 오해하지 않게 이름은 일반적인 표현
 */
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { CityNow, Transit } from "@/api/seoulitLiveInfoApiTypes";
import type { IconName } from "@/design/components/Icon";

export interface ExampleCard {
  iconName: IconName;
  label: string;
  title: string;
  description: string;
}

export interface ResultExamples {
  // 영상 메타 (조회수, 언어)
  videoFacts: string[];
  // 교차 확인 목록 (공식 정보와 일치한 장소에만)
  checkItems: Array<{ title: string; description: string }>;
  nearbySpots: ExampleCard[];
  restaurants: ExampleCard[];
  events: ExampleCard[];
  safety: ExampleCard[];
  programs: ExampleCard[];
  shorts: ExampleCard[];
  transit: Transit;
  // "지금 가도 괜찮을까요?" 빈 칸 채움 (원문 형태 그대로)
  cityNow: CityNow;
}

const toHourlyForecasts = () =>
  ["여유", "약간 붐빔", "약간 붐빔", "붐빔", "붐빔", "붐빔", "붐빔", "붐빔", "약간 붐빔", "여유", "여유", "약간 붐빔", "약간 붐빔"].map(
    (level, index) => ({ time: `2026-12-11 ${10 + index}:00`, level }),
  );

const exampleCityNow: CityNow = {
  status: "ok",
  crowd: { level: "약간 붐빔", message: null, measuredAt: null, forecasts: toHourlyForecasts() },
  weather: { observedAt: null, temperature: "3", precipitationMessage: "19시부터 눈 30%" },
  air: { grade: "좋음", pm25: "18", measuredAt: null, station: null },
  events: [
    { name: "골목 야간 산책", period: null, place: null, url: null },
    { name: "겨울 시장 축제", period: null, place: null, url: null },
    { name: "한옥 작은 음악회", period: null, place: null, url: null },
  ],
};

const toExampleTransit = (names: { station: string; direction: string; soon: string; bus: string; parking: string; bike: string }): Transit => ({
  status: "ok",
  subwayArrivals: [{ station: names.station, line: null, direction: names.direction, message: names.soon }],
  busStops: [{ name: names.bus, distanceMeters: 160, arrivals: [{ route: "109", firstArrival: names.soon }] }],
  parkingLots: [{ name: names.parking, capacity: 120, parkedCount: 88 }],
  bikeStations: [{ name: names.bike, distanceMeters: 180, availableBikes: 6 }],
});

const card = (iconName: IconName, label: string, title: string, description: string): ExampleCard => ({
  iconName,
  label,
  title,
  description,
});

const examplesByLanguage: Record<UiLanguage, ResultExamples> = {
  ko: {
    videoFacts: ["조회수 128만", "ENG"],
    checkItems: [
      { title: "한국관광공사 TourAPI", description: "영어, 일본어, 중국어 소개가 있어요" },
      { title: "전국 전통시장 표준데이터", description: "상설시장, 점포 약 2,000곳" },
      { title: "소상공인 상가정보", description: "반경 100m 안에 음식점 312곳" },
    ],
    nearbySpots: [
      card("landmark", "고궁", "근처 고궁 돌담길", "걸어서 12분"),
      card("signpost", "골목", "한옥 골목 산책길", "걸어서 8분"),
      card("store", "시장", "오래된 먹거리 시장", "걸어서 6분"),
      card("seoul", "전망", "성곽 전망 쉼터", "걸어서 18분"),
      card("map", "공원", "도심 물길 산책로", "걸어서 10분"),
      card("ticket", "전시", "작은 갤러리 거리", "걸어서 14분"),
      card("sparkles", "야경", "해 질 녘 언덕길", "걸어서 21분"),
    ],
    restaurants: [
      card("cutlery", "한식", "골목 손칼국수", "걸어서 3분, 점심 대기 있음"),
      card("cutlery", "분식", "시장 빈대떡 좌판", "걸어서 4분, 현금·카드"),
      card("store", "카페", "한옥 마당 찻집", "걸어서 7분, 좌석 40석"),
      card("store", "디저트", "동네 베이커리", "걸어서 9분, 포장 가능"),
    ],
    events: [
      card("ticket", "공연", "한옥 작은 음악회", "토요일 18:00, 무료"),
      card("sparkles", "축제", "겨울 시장 축제", "이번 주말, 걸어서 5분"),
      card("landmark", "전시", "골목 사진전", "화~일 10:00-18:00"),
      card("people", "산책", "해설사와 걷는 야간 산책", "금요일 19:00, 예약제"),
    ],
    safety: [
      card("info", "화장실", "가까운 공중화장실", "걸어서 2분, 장애인 화장실 있음"),
      card("question", "안내", "관광안내소", "걸어서 6분, 영어·일본어·중국어"),
      card("warning", "안전", "지구대", "걸어서 5분, 24시간"),
      card("stroller", "무장애", "단차 없는 입구", "휠체어·유모차 이동 가능"),
    ],
    programs: [
      card("sparkles", "체험", "한지 공예 체험", "90분, 12,000원, 영어 진행"),
      card("cutlery", "쿠킹", "전통 장 담그기 교실", "2시간, 30,000원"),
      card("people", "투어", "도보 해설 관광", "매일 10:00·14:00, 무료"),
      card("landmark", "문화", "한복 입고 고궁 걷기", "대여 2시간, 15,000원"),
    ],
    shorts: [
      card("video", "먹거리", "시장 먹방 코스", "0:42"),
      card("video", "산책", "해 질 녘 한옥 골목", "0:36"),
      card("video", "야경", "성곽 따라 걷는 밤", "0:58"),
      card("video", "카페", "마당 있는 카페 3곳", "0:51"),
    ],
    transit: toExampleTransit({ station: "가까운 역", direction: "도심 방면", soon: "3분 후", bus: "시장 앞 정류장", parking: "공영주차장", bike: "역 앞 대여소" }),
    cityNow: exampleCityNow,
  },
  en: {
    videoFacts: ["1.28M views", "ENG"],
    checkItems: [
      { title: "Korea Tourism Organization TourAPI", description: "Guides in English, Japanese and Chinese" },
      { title: "National traditional market data", description: "Permanent market, about 2,000 stalls" },
      { title: "Small business registry", description: "312 eateries within 100 m" },
    ],
    nearbySpots: [
      card("landmark", "Palace", "Palace stone-wall road", "12 min walk"),
      card("signpost", "Alley", "Hanok alley walk", "8 min walk"),
      card("store", "Market", "Old food market", "6 min walk"),
      card("seoul", "View", "City wall lookout", "18 min walk"),
      card("map", "Park", "Downtown stream path", "10 min walk"),
      card("ticket", "Art", "Small gallery street", "14 min walk"),
      card("sparkles", "Night", "Sunset hill path", "21 min walk"),
    ],
    restaurants: [
      card("cutlery", "Korean", "Alley noodle house", "3 min walk, lunch queue"),
      card("cutlery", "Street food", "Market pancake stall", "4 min walk, cash or card"),
      card("store", "Cafe", "Hanok courtyard teahouse", "7 min walk, 40 seats"),
      card("store", "Dessert", "Neighbourhood bakery", "9 min walk, takeaway"),
    ],
    events: [
      card("ticket", "Music", "Small hanok concert", "Saturday 18:00, free"),
      card("sparkles", "Festival", "Winter market festival", "This weekend, 5 min walk"),
      card("landmark", "Exhibition", "Alley photo show", "Tue to Sun 10:00-18:00"),
      card("people", "Walk", "Guided night walk", "Friday 19:00, booking required"),
    ],
    safety: [
      card("info", "Restroom", "Nearest public restroom", "2 min walk, accessible stall"),
      card("question", "Help", "Tourist information centre", "6 min walk, English, Japanese, Chinese"),
      card("warning", "Safety", "Police box", "5 min walk, open 24 hours"),
      card("stroller", "Access", "Step-free entrance", "Wheelchairs and strollers"),
    ],
    programs: [
      card("sparkles", "Craft", "Hanji paper craft class", "90 min, KRW 12,000, in English"),
      card("cutlery", "Cooking", "Traditional sauce class", "2 hours, KRW 30,000"),
      card("people", "Tour", "Guided walking tour", "Daily 10:00 and 14:00, free"),
      card("landmark", "Culture", "Palace walk in hanbok", "2 hour rental, KRW 15,000"),
    ],
    shorts: [
      card("video", "Food", "Market tasting course", "0:42"),
      card("video", "Walk", "Hanok alley at sunset", "0:36"),
      card("video", "Night", "Night walk along the city wall", "0:58"),
      card("video", "Cafe", "Three courtyard cafes", "0:51"),
    ],
    transit: toExampleTransit({ station: "Nearest station", direction: "Towards downtown", soon: "in 3 min", bus: "Market stop", parking: "Public car park", bike: "Station dock" }),
    cityNow: { ...exampleCityNow, weather: { observedAt: null, temperature: "3", precipitationMessage: "30% chance of snow from 19:00" } },
  },
};

export const getResultExamples = (uiLanguage: UiLanguage): ResultExamples => examplesByLanguage[uiLanguage];
