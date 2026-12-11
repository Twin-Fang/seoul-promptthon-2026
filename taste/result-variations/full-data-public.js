// 시안 A 전용: 공공데이터 융합·취향 맞춤 목업 데이터. 모든 수치, 일정, 가게, 프로그램은 가상이다.
(function () {
  const interests = [
    { id: "food", label: "맛집" },
    { id: "cafe", label: "카페" },
    { id: "heritage", label: "역사·궁궐" },
    { id: "kculture", label: "K-컬처" },
    { id: "shopping", label: "쇼핑" },
    { id: "night", label: "야경" },
    { id: "market", label: "전통시장" },
    { id: "arts", label: "공연·전시" },
  ];

  const conditions = [
    { id: "avoidCrowd", label: "붐비는 곳 피하기" },
    { id: "accessible", label: "휠체어·유모차" },
    { id: "budget", label: "가성비" },
    { id: "indoor", label: "실내 위주" },
  ];


  const sources = [
    { name: "Visit Seoul", use: "공식 관광 정보" },
    { name: "한국관광공사 TourAPI", use: "다국어 관광 정보, 주변 관광지" },
    { name: "서울시 실시간 도시데이터", use: "혼잡도, 날씨, 따릉이" },
    { name: "기상청 단기예보", use: "눈·비 예보" },
    { name: "에어코리아", use: "미세먼지" },
    { name: "서울시 문화행사", use: "주변 축제·공연" },
    { name: "서울 공공서비스예약", use: "체험 프로그램" },
    { name: "소상공인 상가정보", use: "가게 실재 확인" },
    { name: "음식점 인허가", use: "영업 상태" },
    { name: "국가유산청", use: "문화유산 정보" },
    { name: "무장애 관광정보", use: "휠체어·유모차 이동" },
    { name: "전국 관광안내소", use: "외국어 안내소" },
  ];

  const analysisSteps = [
    { title: "영상 불러오기", detail: "제목과 설명, 자막을 가져와요" },
    { title: "영상 속 단서 읽기", detail: "간판, 자막, 목소리, 풍경을 살펴봐요" },
    { title: "공공데이터 12종과 대조", detail: "공식 관광 정보와 가게 정보로 장소를 확인해요" },
    { title: "지금 상황 확인", detail: "혼잡도, 날씨, 교통을 불러와요" },
    { title: "내 취향에 맞추기", detail: "근처 추천 순서를 다시 정해요" },
  ];

  const sharedLive = {
    weather: { value: "3°C 맑음", note: "19시부터 눈 30%", source: "기상청 초단기예보" },
    air: { value: "좋음", note: "초미세먼지 18㎍/㎥", source: "에어코리아" },
  };

  // verdict: official = 공식 관광 정보 확인, public = 다른 공공데이터로 실재 확인
  // transport·amenities: 교통·편의·안전 공공데이터 (모두 가상 값)
  const placeExtras = {
    market: {
      tags: ["food", "market"],
      verdict: "official",
      verification: [
        { source: "Visit Seoul", result: "match", detail: "공식 관광지로 등록돼 있어요" },
        { source: "한국관광공사 TourAPI", result: "match", detail: "영어, 일본어, 중국어 소개가 있어요" },
        { source: "전국 전통시장 표준데이터", result: "match", detail: "상설시장, 점포 약 2,000곳" },
        { source: "소상공인 상가정보", result: "info", detail: "반경 100m 안에 음식점 312곳" },
      ],
      languages: { EN: true, JA: true, "ZH-CN": true, "ZH-TW": true },
      eventsNearby: "3개",
      transport: {
        subway: { station: "종로5가역", walk: "8번 출구, 걸어서 3분", lines: ["1"], arrivals: [{ dir: "시청 방면", min: 3 }, { dir: "청량리 방면", min: 6 }] },
        bus: { stop: "광장시장 정류소", walk: "걸어서 2분", arrivals: [{ route: "101", type: "간선", min: 4 }, { route: "종로09", type: "마을", min: 9 }] },
        bike: { station: "종로5가역 대여소", walk: "걸어서 3분", available: 7, total: 15 },
        parking: { name: "종로5가 공영주차장", walk: "걸어서 5분", available: 23, total: 120, fee: "5분 250원" },
      },
      amenities: [
        { kind: "관광안내소", value: "광장시장 관광안내소", detail: "09:00 – 18:00, 영어·일본어·중국어 안내", level: "ok", source: "관광안내소 표준데이터" },
        { kind: "공중화장실", value: "시장 동문 쪽 공중화장실", detail: "걸어서 1분, 장애인 화장실 있음", level: "ok", source: "공중화장실 표준데이터" },
        { kind: "무료 Wi-Fi", value: "Seoul Free Wi-Fi", detail: "시장 안 3곳", level: "ok", source: "공공 Wi-Fi 데이터" },
        { kind: "무장애 관광", value: "큰 통로는 휠체어로 다닐 수 있어요", detail: "좁은 먹자골목은 어려워요, 종로5가역 7번 출구 엘리베이터", level: "partial", source: "한국관광공사 무장애 여행" },
        { kind: "응급의료기관", value: "서울대학교병원 응급실", detail: "1.3km, 24시간", level: "ok", source: "응급의료기관 정보" },
        { kind: "AED", value: "광장시장 관리사무소", detail: "걸어서 2분", level: "ok", source: "자동심장충격기 정보" },
      ],
    },
    hanok: {
      tags: ["cafe", "heritage", "kculture"],
      verdict: "official",
      verification: [
        { source: "Visit Seoul", result: "match", detail: "공식 관광지로 등록돼 있어요" },
        { source: "한국관광공사 TourAPI", result: "match", detail: "영어, 일본어, 중국어 간체 소개가 있어요" },
        { source: "소상공인 상가정보", result: "info", detail: "골목 안 카페 46곳, 음식점 38곳" },
      ],
      languages: { EN: true, JA: true, "ZH-CN": true, "ZH-TW": false },
      eventsNearby: "2개",
      transport: {
        subway: { station: "종로3가역", walk: "4번 출구, 걸어서 2분", lines: ["1", "3", "5"], arrivals: [{ dir: "3호선 오금 방면", min: 1 }, { dir: "5호선 방화 방면", min: 5 }] },
        bus: { stop: "종로3가 정류소", walk: "걸어서 4분", arrivals: [{ route: "143", type: "간선", min: 2 }, { route: "7025", type: "지선", min: 7 }] },
        bike: { station: "종로3가역 4번 출구 대여소", walk: "걸어서 2분", available: 2, total: 12 },
        parking: { name: "익선동 공영주차장", walk: "걸어서 3분", available: 0, total: 40, fee: "5분 300원" },
      },
      amenities: [
        { kind: "관광안내소", value: "인사동 관광안내소", detail: "400m, 10:00 – 19:00, 영어·일본어·중국어 안내", level: "ok", source: "관광안내소 표준데이터" },
        { kind: "공중화장실", value: "익선동 공영주차장 옆", detail: "걸어서 3분", level: "ok", source: "공중화장실 표준데이터" },
        { kind: "무료 Wi-Fi", value: "확인된 공공 Wi-Fi 없음", detail: "종로3가역 안에서 쓸 수 있어요", level: "no", source: "공공 Wi-Fi 데이터" },
        { kind: "무장애 관광", value: "골목이 좁고 턱이 많아 휠체어 이동이 어려워요", detail: "종로3가역 4번 출구 엘리베이터", level: "no", source: "한국관광공사 무장애 여행" },
        { kind: "응급의료기관", value: "서울대학교병원 응급실", detail: "1.6km, 24시간", level: "ok", source: "응급의료기관 정보" },
        { kind: "AED", value: "종로3가역 대합실", detail: "걸어서 3분", level: "ok", source: "자동심장충격기 정보" },
      ],
    },
    naksan: {
      tags: ["night", "heritage"],
      verdict: "official",
      verification: [
        { source: "Visit Seoul", result: "match", detail: "공식 관광지로 등록돼 있어요" },
        { source: "한국관광공사 TourAPI", result: "match", detail: "영어, 일본어, 중국어 소개가 있어요" },
        { source: "국가유산청", result: "match", detail: "사적 ‘서울 한양도성’ 구간" },
        { source: "서울시 주요 공원", result: "match", detail: "공원 시설 정보가 있어요" },
      ],
      languages: { EN: true, JA: true, "ZH-CN": true, "ZH-TW": true },
      eventsNearby: "2개",
      transport: {
        subway: { station: "혜화역", walk: "2번 출구, 걸어서 12분", lines: ["4"], arrivals: [{ dir: "당고개 방면", min: 4 }, { dir: "오이도 방면", min: 2 }] },
        bus: { stop: "낙산공원 정류소", walk: "걸어서 1분", arrivals: [{ route: "종로03", type: "마을", min: 6 }] },
        bike: { station: "혜화역 2번 출구 대여소", walk: "걸어서 12분", available: 11, total: 20 },
        parking: { name: "낙산공원 주차장", walk: "걸어서 2분", available: 14, total: 30, fee: "5분 150원" },
      },
      amenities: [
        { kind: "관광안내소", value: "대학로 관광안내소", detail: "700m, 10:00 – 18:00, 영어·중국어 안내", level: "partial", source: "관광안내소 표준데이터" },
        { kind: "공중화장실", value: "낙산공원 중앙광장", detail: "걸어서 1분, 장애인 화장실 있음", level: "ok", source: "공중화장실 표준데이터" },
        { kind: "무료 Wi-Fi", value: "Seoul Free Wi-Fi", detail: "중앙광장과 전시관", level: "ok", source: "공공 Wi-Fi 데이터" },
        { kind: "무장애 관광", value: "전시관까지는 휠체어로 갈 수 있어요", detail: "성곽길은 경사와 계단이 있어요", level: "partial", source: "한국관광공사 무장애 여행" },
        { kind: "응급의료기관", value: "서울대학교병원 응급실", detail: "1.1km, 24시간", level: "ok", source: "응급의료기관 정보" },
        { kind: "AED", value: "낙산공원 관리사무소", detail: "걸어서 2분", level: "ok", source: "자동심장충격기 정보" },
      ],
    },
    rooftop: {
      tags: ["cafe", "night"],
      verdict: "public",
      resolvedName: "카페 낙산정원",
      crowdFrom: "naksan",
      publicInfo: { address: "서울 종로구 낙산길 일대, 상가정보 기준", hours: "11:00 – 21:00, 상가정보 기준", business: "영업 중, 휴게음식점 인허가 기준" },
      verification: [
        { source: "Visit Seoul", result: "miss", detail: "같은 장소를 찾지 못했어요" },
        { source: "한국관광공사 TourAPI", result: "miss", detail: "같은 장소를 찾지 못했어요" },
        { source: "소상공인 상가정보", result: "match", detail: "‘카페 낙산정원’, 영상 속 위치에서 300m 안" },
        { source: "휴게음식점 인허가", result: "match", detail: "영업 중, 2024년 인허가" },
      ],
      languages: { EN: false, JA: false, "ZH-CN": false, "ZH-TW": false },
      eventsNearby: "2개",
      transport: {
        subway: { station: "혜화역", walk: "2번 출구, 걸어서 10분", lines: ["4"], arrivals: [{ dir: "당고개 방면", min: 4 }, { dir: "오이도 방면", min: 2 }] },
        bus: { stop: "이화장 정류소", walk: "걸어서 3분", arrivals: [{ route: "종로03", type: "마을", min: 8 }] },
        bike: { station: "혜화역 2번 출구 대여소", walk: "걸어서 10분", available: 11, total: 20 },
        parking: { name: "낙산공원 주차장", walk: "걸어서 4분", available: 14, total: 30, fee: "5분 150원" },
      },
      amenities: [
        { kind: "공중화장실", value: "낙산공원 중앙광장", detail: "걸어서 4분", level: "ok", source: "공중화장실 표준데이터" },
        { kind: "무장애 관광", value: "건물 엘리베이터 정보가 없어요", detail: "공식 무장애 정보에 없는 장소예요", level: "unknown", source: "한국관광공사 무장애 여행" },
        { kind: "응급의료기관", value: "서울대학교병원 응급실", detail: "1.0km, 24시간", level: "ok", source: "응급의료기관 정보" },
        { kind: "AED", value: "낙산공원 관리사무소", detail: "걸어서 5분", level: "ok", source: "자동심장충격기 정보" },
      ],
    },
  };

  // walk: 장소별 도보 분. 해당 장소 근처가 아니면 키가 없다.
  const nearby = [
    { id: "jongmyo", kind: "spot", name: "종묘", category: "관광지", art: "palace", tags: ["heritage"], walk: { market: 14, hanok: 9 }, shorts: 23, accessible: true, indoor: false, source: "국가유산청" },
    { id: "changgyeong", kind: "spot", name: "창경궁", category: "관광지", art: "palace", tags: ["heritage", "night"], walk: { market: 16, hanok: 15, naksan: 22 }, shorts: 31, accessible: true, indoor: false, source: "TourAPI 위치 기반" },
    { id: "cheonggye", kind: "spot", name: "청계천", category: "공원", art: "park", tags: ["night"], walk: { market: 4, hanok: 10 }, shorts: 54, accessible: true, indoor: false, source: "TourAPI 위치 기반" },
    { id: "sewoon", kind: "spot", name: "세운상가 옥상 전망대", category: "관광지", art: "view", tags: ["night", "kculture"], walk: { market: 9, hanok: 8 }, shorts: 12, accessible: true, indoor: false, source: "TourAPI 위치 기반" },
    { id: "ddp", kind: "spot", name: "동대문디자인플라자", category: "문화시설", art: "gallery", tags: ["arts", "shopping", "kculture", "night"], walk: { market: 18, naksan: 16, rooftop: 18 }, shorts: 88, accessible: true, indoor: true, source: "TourAPI 위치 기반" },
    { id: "ihwa", kind: "spot", name: "이화벽화마을", category: "관광지", art: "view", tags: ["kculture"], walk: { naksan: 3, rooftop: 4 }, shorts: 41, accessible: false, indoor: false, source: "TourAPI 위치 기반" },
    { id: "heunginjimun", kind: "spot", name: "흥인지문", category: "관광지", art: "palace", tags: ["heritage", "night"], walk: { naksan: 9, market: 15, rooftop: 10 }, shorts: 9, accessible: true, indoor: false, source: "국가유산청" },
    { id: "bangsan", kind: "spot", name: "방산시장", category: "쇼핑", art: "market", tags: ["shopping", "market"], walk: { market: 6 }, shorts: 3, accessible: true, indoor: true, source: "전국 전통시장 표준데이터" },
    { id: "ssamzie", kind: "spot", name: "인사동 쌈지길", category: "쇼핑", art: "bag", tags: ["shopping", "kculture", "arts"], walk: { hanok: 7 }, shorts: 37, accessible: true, indoor: true, source: "TourAPI 위치 기반" },
    { id: "marronnier", kind: "spot", name: "마로니에공원", category: "공원", art: "park", tags: ["arts"], walk: { naksan: 8, rooftop: 9 }, shorts: 15, accessible: true, indoor: false, source: "서울시 주요 공원" },

    { id: "bindae", kind: "food", name: "광장시장 빈대떡 골목", category: "한식", art: "bowl", tags: ["food", "market"], walk: { market: 1 }, shorts: 120, accessible: false, indoor: true, status: "open", highlight: "녹두를 바로 갈아 부치는 시장 명물", source: "전국 전통시장 표준데이터" },
    { id: "yukhoe", kind: "food", name: "광장시장 육회 골목", category: "한식", art: "bowl", tags: ["food", "market"], walk: { market: 2 }, shorts: 72, accessible: false, indoor: true, status: "open", highlight: "외국인 쇼츠에 가장 많이 나온 메뉴", source: "소상공인 상가정보" },
    { id: "kalguksu", kind: "food", name: "종로5가 칼국수 골목", category: "한식", art: "bowl", tags: ["food"], walk: { market: 3, hanok: 14 }, shorts: 18, accessible: true, indoor: true, status: "open", budget: true, highlight: "착한가격업소, 칼국수 7,000원", source: "착한가격업소" },
    { id: "hanokcafe", kind: "food", name: "익선동 한옥 카페 거리", category: "카페", art: "cup", tags: ["cafe", "heritage"], walk: { hanok: 1, market: 15 }, shorts: 64, accessible: false, indoor: true, status: "open", highlight: "한옥 마당에서 즐기는 디저트", source: "휴게음식점 인허가" },
    { id: "pocha", kind: "food", name: "종로3가 포장마차 거리", category: "분식·주점", art: "lantern", tags: ["food", "night"], walk: { hanok: 4, market: 13 }, shorts: 47, accessible: true, indoor: false, status: "later", opensAt: "17:00", highlight: "해가 지면 열리는 야외 포차", source: "소상공인 상가정보" },
    { id: "guksu", kind: "food", name: "낙산 성곽 아래 국숫집", category: "한식", art: "bowl", tags: ["food"], walk: { naksan: 5, rooftop: 4 }, shorts: 4, accessible: true, indoor: true, status: "open", budget: true, highlight: "착한가격업소, 잔치국수 5,000원", source: "착한가격업소" },
    { id: "nakgarden", kind: "food", name: "카페 낙산정원", category: "카페", art: "cup", tags: ["cafe", "night"], walk: { naksan: 4, rooftop: 0 }, shorts: 6, accessible: false, indoor: true, status: "open", highlight: "이 영상 속 루프탑 카페로 추정", source: "휴게음식점 인허가" },
    { id: "hanjeongsik", kind: "food", name: "대학로 한정식집", category: "한식", art: "bowl", tags: ["food"], walk: { naksan: 10, rooftop: 11 }, shorts: 2, accessible: true, indoor: true, status: "closed", highlight: "모범음식점 지정", source: "모범음식점" },

    { id: "lightfest", kind: "event", name: "청계천 겨울 빛 축제", category: "축제", art: "lantern", tags: ["night"], walk: { market: 6, hanok: 9 }, shorts: 19, accessible: true, indoor: false, period: "12.05 – 12.28", time: "17:30 – 22:00", fee: "무료", source: "서울시 문화행사" },
    { id: "ddpexpo", kind: "event", name: "DDP 서울 디자인 전시", category: "전시", art: "gallery", tags: ["arts", "kculture"], walk: { market: 18, naksan: 16, rooftop: 18 }, shorts: 11, accessible: true, indoor: true, period: "12.01 – 02.15", time: "10:00 – 20:00", fee: "무료", source: "서울시 문화행사" },
    { id: "nonverbal", kind: "event", name: "대학로 넌버벌 코미디 공연", category: "공연", art: "ticket", tags: ["arts", "kculture"], walk: { naksan: 9, rooftop: 10 }, shorts: 8, accessible: true, indoor: true, period: "상시 공연", time: "매일 20:00", fee: "30,000원", source: "KOPIS 공연정보" },
    { id: "jongmyonight", kind: "event", name: "종묘 야간 관람", category: "행사", art: "palace", tags: ["heritage", "night"], walk: { market: 14, hanok: 9 }, shorts: 5, accessible: true, indoor: false, period: "12월 금·토", time: "19:00 – 21:00", fee: "무료, 사전 예약", source: "국가유산청" },
    { id: "gugak", kind: "event", name: "인사동 국악 버스킹", category: "공연", art: "ticket", tags: ["arts", "heritage"], walk: { hanok: 7 }, shorts: 3, accessible: true, indoor: false, period: "12월 토·일", time: "15:00", fee: "무료", source: "서울시 문화행사" },
  ];

  const programs = [
    { placeId: "market", title: "광장시장 먹거리 해설 투어", language: "영어", price: "무료", joined: 214, provider: "서울도보해설관광", next: "12.09 (수) 10:00", art: "market" },
    { placeId: "market", title: "전통시장 장보기 쿠킹 클래스", language: "영어·일본어", price: "25,000원", joined: 86, provider: "서울 공공서비스예약", next: "12.12 (토) 14:00", art: "bowl" },
    { placeId: "market", title: "빈대떡 직접 부쳐 보기", language: "영어", price: "15,000원", joined: 41, provider: "서울 공공서비스예약", next: "12.10 (목) 16:00", art: "bowl" },
    { placeId: "hanok", title: "익선동 한옥 골목 해설", language: "일본어", price: "무료", joined: 132, provider: "서울도보해설관광", next: "12.11 (금) 11:00", art: "palace" },
    { placeId: "hanok", title: "한복 입고 한옥 사진 클래스", language: "영어", price: "20,000원", joined: 58, provider: "서울 공공서비스예약", next: "12.13 (일) 13:00", art: "view" },
    { placeId: "naksan", title: "한양도성 낙산 구간 성곽 해설", language: "영어·중국어", price: "무료", joined: 305, provider: "서울도보해설관광", next: "12.09 (수) 15:00", art: "palace" },
    { placeId: "naksan", title: "해 질 녘 성곽길 걷기", language: "영어", price: "무료", joined: 77, provider: "국가유산청 문화유산 체험", next: "12.12 (토) 16:30", art: "view" },
  ];

  const clips = [
    { placeId: "market", title: "Gwangjang Market in 60 seconds", channel: "@eat.with.lee", language: "영어", views: "230만", at: "00:11", scene: "market" },
    { placeId: "market", title: "広蔵市場で食べ歩き", channel: "@yumi.seoul", language: "일본어", views: "84만", at: "00:05", scene: "market" },
    { placeId: "market", title: "首尔广藏市场必吃", channel: "@xiaomei.kr", language: "중국어", views: "41만", at: "00:03", scene: "market" },
    { placeId: "hanok", title: "Hidden hanok cafes in Ikseon-dong", channel: "@cafe.hopper", language: "영어", views: "112만", at: "00:09", scene: "hanok" },
    { placeId: "hanok", title: "益善洞の韓屋カフェ巡り", channel: "@tabi.no.kiroku", language: "일본어", views: "36만", at: "00:14", scene: "hanok" },
    { placeId: "naksan", title: "Best free sunset spot in Seoul", channel: "@seoul.on.foot", language: "영어", views: "95만", at: "00:18", scene: "naksan" },
    { placeId: "naksan", title: "首尔城墙日落散步", channel: "@lin.travel", language: "중국어", views: "22만", at: "00:07", scene: "naksan" },
    { placeId: "rooftop", title: "Rooftop cafe with a city wall view", channel: "@mina.walks.seoul", language: "영어", views: "4.1만", at: "00:04", scene: "rooftop" },
  ];

  // 인적사항은 처음 한 번만 받아 브라우저에 저장한다. 모든 항목은 선택 입력.
  const profileOptions = {
    nationalities: ["미국", "일본", "중국", "대만", "홍콩", "베트남", "태국", "필리핀", "인도네시아", "싱가포르", "영국", "프랑스", "독일", "캐나다", "호주", "기타"],
    genders: ["여성", "남성", "선택 안 함"],
    ages: ["10대", "20대", "30대", "40대", "50대", "60대 이상"],
  };
  const PROFILE_STORAGE_KEY = "seoulit.profile";

  // 로딩 화면에서 보여 줄 서울 전역 대형 행사·공연 (지역과 무관한 홍보용)
  const promoEvents = [
    { title: "서울 겨울 빛 축제", place: "청계천·광화문 일대", period: "12.05 – 12.28", fee: "무료", art: "lantern", source: "서울시 문화행사", language: "영어·일본어·중국어 안내" },
    { title: "광화문 크리스마스 마켓", place: "광화문광장", period: "12.12 – 12.25", fee: "무료 입장", art: "market", source: "서울시 문화행사", language: "영어 안내" },
    { title: "DDP 서울라이트 미디어아트", place: "동대문디자인플라자 외벽", period: "12.18 – 12.31", fee: "무료", art: "gallery", source: "서울시 문화행사", language: "언어 무관" },
    { title: "세종문화회관 연말 클래식 갈라", place: "세종문화회관 대극장", period: "12.20 – 12.31", fee: "40,000원부터", art: "ticket", source: "KOPIS 공연정보", language: "영어 자막" },
    { title: "보신각 제야의 종 타종", place: "보신각", period: "12.31 23:00", fee: "무료", art: "palace", source: "서울시 문화행사", language: "영어 안내" },
  ];

  // 글로 검색할 때의 예시와 결과. single이면 바로 결과, 아니면 후보 목록.
  const textSearches = {
    "광장시장 빈대떡": { single: true, placeId: "market" },
    "안국역 근처 한옥 카페": {
      single: false,
      candidates: [
        { placeId: "hanok", name: "익선동 한옥거리", similarity: "가장 비슷해요", verdict: "official", shorts: 64, note: "한옥 카페 46곳이 모인 골목, 종로3가역 4번 출구" },
        { placeId: "hanok", name: "익선동 한옥 카페 거리", similarity: "비슷해요", verdict: "public", shorts: 31, note: "익선동 안쪽 카페 골목, 상가정보 기준" },
        { placeId: "hanok", name: "인사동 쌈지길", similarity: "조금 비슷해요", verdict: "official", shorts: 37, note: "한옥 지붕의 공예 쇼핑몰, 안국역 6번 출구" },
      ],
    },
  };
  const searchExamples = [
    { kind: "video", label: "영상 링크", value: "https://youtube.com/shorts/aB3xJongno" },
    { kind: "text", label: "장소 이름", value: "광장시장 빈대떡" },
    { kind: "text", label: "설명으로", value: "안국역 근처 한옥 카페" },
  ];
  const textAnalysisSteps = [
    { title: "검색어 이해", detail: "장소 이름과 설명을 나눠 읽어요" },
    { title: "쇼츠와 공식 데이터 검색", detail: "의미가 비슷한 장소를 찾아요" },
    { title: "공공데이터 12종과 대조", detail: "실제로 있는 장소인지 확인해요" },
    { title: "지금 상황 확인", detail: "혼잡도, 날씨, 교통을 불러와요" },
  ];

  // 지도 좌표 [위도, 경도]. 목업용 근사값.
  const coords = {
    market: [37.5701, 126.9996], hanok: [37.5743, 126.9901], naksan: [37.5806, 127.0077], rooftop: [37.5797, 127.0058],
    jongmyo: [37.5747, 126.9941], changgyeong: [37.5788, 126.9950], cheonggye: [37.5694, 126.9975], sewoon: [37.5684, 126.9945],
    ddp: [37.5665, 127.0092], ihwa: [37.5790, 127.0049], heunginjimun: [37.5711, 127.0095], bangsan: [37.5682, 127.0015],
    ssamzie: [37.5743, 126.9853], marronnier: [37.5806, 127.0026],
    bindae: [37.5699, 126.9991], yukhoe: [37.5704, 127.0001], kalguksu: [37.5712, 127.0020], hanokcafe: [37.5747, 126.9907],
    pocha: [37.5716, 126.9921], guksu: [37.5801, 127.0063], nakgarden: [37.5797, 127.0058], hanjeongsik: [37.5822, 127.0019],
    lightfest: [37.5692, 126.9958], ddpexpo: [37.5667, 127.0088], nonverbal: [37.5820, 127.0016], jongmyonight: [37.5747, 126.9941], gugak: [37.5740, 126.9860],
  };

  window.SEOULIT_PUBLIC = {
    interests,
    conditions,
    sources,
    analysisSteps,
    sharedLive,
    placeExtras,
    nearby,
    programs,
    clips,
    profileOptions,
    PROFILE_STORAGE_KEY,
    promoEvents,
    textSearches,
    searchExamples,
    textAnalysisSteps,
    coords,
    updatedAt: "2026.12.08 14:05",
  };
})();
