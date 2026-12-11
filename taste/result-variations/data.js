// 시안용 예시 데이터. 필드는 frontend/src/api/seoulitApiTypes.ts 와 이슈 #78 을 따르며, 값은 실제 조회 결과가 아니다.
window.VIDEO = {
  title: "종로에서 보낸 하루",
  channel: "seoul.vibes",
  url: "youtube.com/shorts/S30UL1T",
  durationSeconds: 58,
  summary: "익선동 한옥 골목에서 시작해 경복궁과 광장시장까지 걷는 영상이에요.",
  themes: ["한옥 골목", "궁궐 산책", "시장 먹거리"],
  elapsed: "9.1초",
};

const ALL_LANGUAGES = ["한국어", "English", "日本語", "简体中文", "繁體中文", "Русский", "Español", "Français", "Deutsch"];

window.PLACES = [
  {
    id: "gamkkot", name: "감꽃당", original: "Gamkkotdang", category: "카페", area: "익선동",
    status: "official", flower: 0, appearsAt: 7, until: 18,
    summary: "에그타르트로 알려진 익선동 한옥 카페",
    address: "서울 종로구 돈화문로11다길 38",
    hours: "매일 10:30 - 22:00",
    subway: "종로3가역 4번 출구에서 209m",
    languages: ALL_LANGUAGES.slice(0, 6),
    evidence: "익선동 감꽃당 에그타르트", evidenceFrom: "영상 설명에서", confidence: "높음",
    lat: 37.5738, lng: 126.9901,
    crowd: { level: 4, temp: 4, near: "종로·청계 관광특구에서 420m", forecast: [["15시", 4], ["16시", 3], ["17시", 2], ["18시", 2], ["19시", 3], ["20시", 2]] },
    nearby: {
      transit: [["종로3가역 4번 출구", "209m"], ["돈화문 버스정류장", "130m"], ["익선동 공중화장실", "80m"]],
      food: [["익선동 칼국수 골목", "150m"], ["낙원동 떡집", "240m"]],
      events: [["돈화문 국악 마당", "12월 14일까지"]],
    },
    candidates: [["감꽃당 (익선동)", 0.91, true], ["감고당길", 0.62, false], ["꽃다방 익선", 0.48, false]],
  },
  {
    id: "onion", name: "어니언 안국", original: "Onion Anguk", category: "카페", area: "안국동",
    status: "store", flower: 3, appearsAt: 19, until: 29,
    summary: "관광 데이터에는 없지만 영업 중인 가게로 확인했어요",
    address: "서울 종로구 계동길 5",
    phone: "02-000-0000",
    storeSource: "서울시 음식점 인허가 데이터",
    evidence: "안국 어니언 마당에서 팡도르", evidenceFrom: "영상 속 자막에서", confidence: "높음",
    lat: 37.5777, lng: 126.9866,
    nearby: {
      transit: [["안국역 3번 출구", "60m"], ["안국역 버스정류장", "90m"], ["안국역 화장실", "70m"]],
      food: [["북촌 손만두", "180m"], ["계동 김밥", "220m"]],
      events: [["북촌 겨울 공예 장터", "12월 20일까지"]],
    },
  },
  {
    id: "gyeongbok", name: "경복궁", original: "Gyeongbokgung Palace", category: "궁궐", area: "세종로",
    status: "official", flower: 1, appearsAt: 31, until: 42,
    summary: "조선 왕조의 으뜸 궁궐",
    address: "서울 종로구 사직로 161",
    hours: "09:00 - 17:00 (화요일 휴무)",
    subway: "경복궁역 5번 출구",
    languages: ALL_LANGUAGES,
    evidence: "한복 입고 경복궁까지 걸었어요", evidenceFrom: "영상 음성에서", confidence: "높음",
    lat: 37.5796, lng: 126.977,
    crowd: { level: 2, temp: 4, near: "경복궁 측정 지역 안", forecast: [["15시", 3], ["16시", 2], ["17시", 1], ["18시", 1], ["19시", 1], ["20시", 1]] },
    nearby: {
      transit: [["경복궁역 5번 출구", "120m"], ["경복궁 버스정류장", "200m"], ["흥례문 화장실", "90m"]],
      food: [["서촌 체부동 잔치집", "480m"], ["통인시장 기름떡볶이", "620m"]],
      events: [["수문장 교대의식", "매일 10시, 14시"], ["경복궁 야간 관람", "12월 31일까지"]],
    },
    candidates: [["경복궁", 0.97, true], ["경희궁", 0.71, false], ["경복궁역", 0.69, false]],
  },
  {
    id: "gwangjang", name: "광장시장", original: "Gwangjang Market", category: "전통시장", area: "예지동",
    status: "official", flower: 2, appearsAt: 44, until: 52,
    summary: "빈대떡과 마약김밥으로 유명한 100년 넘은 시장",
    address: "서울 종로구 창경궁로 88",
    hours: null,
    subway: "종로5가역 8번 출구",
    languages: ALL_LANGUAGES.slice(0, 3),
    evidence: "마지막은 광장시장 빈대떡", evidenceFrom: "영상 음성에서", confidence: "보통",
    lat: 37.57, lng: 126.9993,
    crowdMissing: "1km 안에 실시간 측정 지역이 없어요",
    nearby: {
      transit: [["종로5가역 8번 출구", "100m"], ["광장시장 버스정류장", "70m"], ["시장 북2문 화장실", "50m"]],
      food: [["광장시장 육회 골목", "40m"], ["마약김밥 골목", "60m"]],
      events: [["청계천 빛초롱 축제", "1월 12일까지"]],
    },
    candidates: [["광장시장", 0.95, true], ["광장전통시장 주차장", 0.57, false]],
  },
  {
    id: "saltbread", name: "서울 최고의 소금빵", original: "성수 어딘가", category: "베이커리", area: "성수동",
    status: "unverified", flower: 5, appearsAt: 52, until: 58,
    summary: "가게 이름이 나오지 않아 확인하지 못했어요",
    evidence: "성수에서 먹은 인생 소금빵", evidenceFrom: "영상 설명에서", confidence: "낮음",
  },
];

// 코스: 좌표가 있는 공식 확인 장소만 (앱의 현재 규칙)
window.COURSE = {
  total: "2.2km",
  stops: [
    { id: "gyeongbok", time: "14:00", crowd: 2, fromPrevious: null },
    { id: "gamkkot", time: "16:00", crowd: 3, fromPrevious: "1.3km" },
    { id: "gwangjang", time: null, crowd: null, fromPrevious: "910m" },
  ],
};

window.STEPS = [
  ["영상 글 수집", "제목, 설명, 썸네일 글자를 읽었어요", "0.3초"],
  ["장소 추출", "장소 이름 5개를 뽑았어요", "3.2초"],
  ["공식 데이터 검색", "후보 12개를 찾았어요", "1.5초"],
  ["대조 판정", "공식 장소 3곳, 가게 1곳이 일치해요", "2.9초"],
  ["공식 상세 조회", "주소와 운영시간을 가져왔어요", "0.9초"],
  ["실시간 혼잡", "2곳의 혼잡도를 붙였어요", "0.3초"],
];
