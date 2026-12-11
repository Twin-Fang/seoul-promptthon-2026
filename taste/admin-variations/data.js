/* 시안 5개가 함께 쓰는 예시 데이터. 장소 이름 외의 숫자와 문장은 모두 지어낸 값 */
(function () {
  const video = (title, channel, views, lang, publishedOn) => ({ title, channel, views, lang, publishedOn });

  window.DATA = {
    periodLabel: "최근 3개월 (2026.09.12 ~ 12.12)",
    totalVideos: 214,
    languages: [
      { code: "ko", label: "한국어" }, { code: "en", label: "영어" }, { code: "ja", label: "일본어" },
      { code: "zh-CN", label: "중국어 간체" }, { code: "zh-TW", label: "중국어 번체" },
      { code: "ru", label: "러시아어" }, { code: "ms", label: "말레이어" }
    ],

    /* 할 일 1: 새로 만들 콘텐츠 */
    newContent: [
      { id: "n1", name: "감꽃당", area: "익선동", category: "카페", views: 1240000, videoCount: 9,
        videoLanguages: { "영어": 4, "일본어": 4, "중국어": 1 },
        why: "영상 9개에 나왔고 음식점 인허가로 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.",
        videos: [video("Best egg tart in Seoul?", "tartsandtrains", 482000, "영어", "2026-11-28"), video("益善洞さんぽ", "たびねこ韓国", 127000, "일본어", "2026-11-15")],
        related: [{ title: "익선동 한옥거리", relation: "related", reason: "이 가게가 익선동 한옥거리 안에 있습니다." }], registered: false },
      { id: "n2", name: "달빛 소금빵 연구소", area: "성수", category: "카페", views: 980000, videoCount: 7,
        videoLanguages: { "영어": 5, "중국어": 2 },
        why: "영상 7개에 나왔고 지도에서 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.",
        videos: [video("Seongsu cafe hopping", "slowmorning.seoul", 341000, "영어", "2026-11-30")],
        related: [], registered: false },
      { id: "n3", name: "블루아워 레코드 바", area: "홍대", category: "음식점", views: 612000, videoCount: 5,
        videoLanguages: { "영어": 5 },
        why: "영상 5개에 나왔고 음식점 인허가로 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.",
        videos: [video("Market food and a hidden bar", "noodles.and.neon", 189000, "영어", "2026-10-21")],
        related: [], registered: true },
      { id: "n4", name: "N서울타워 루프 테라스", area: "남산", category: "관광지", views: 455000, videoCount: 4,
        videoLanguages: { "일본어": 3, "영어": 1 },
        why: "영상 4개에 나왔고 지도에서 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.",
        videos: [video("ソウル旅行2日目", "ゆいの韓国ノート", 158000, "일본어", "2026-10-02")],
        related: [{ title: "남산서울타워", relation: "same", reason: "표기만 다르고 같은 곳으로 보입니다." }], registered: false },
      { id: "n5", name: "순희네 빈대떡", area: "광장시장", category: "음식점", views: 388000, videoCount: 4,
        videoLanguages: { "영어": 2, "중국어": 2 },
        why: "영상 4개에 나왔고 음식점 인허가로 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.",
        videos: [video("Gwangjang Market must eat", "seoulbites", 211000, "영어", "2026-11-04")],
        related: [{ title: "광장시장", relation: "related", reason: "이 가게가 광장시장 안에 있습니다." }], registered: false }
    ],

    /* 할 일 2: 확인 필요 */
    verify: [
      { id: "v1", name: "구름정원 티하우스", videoCount: 3, views: 210000, why: "관광 데이터, 음식점 인허가, 지도 어디에서도 이 이름을 찾지 못했습니다.", videos: [video("Secret tea house in Seoul", "quietkorea", 98000, "영어", "2026-11-11")] },
      { id: "v2", name: "별마루 루프탑", videoCount: 2, views: 87000, why: "관광 데이터, 음식점 인허가, 지도 어디에서도 이 이름을 찾지 못했습니다.", videos: [video("首尔屋顶咖啡", "小鹿在首尔", 51000, "중국어", "2026-10-19")] },
      { id: "v3", name: "연남 골목 필름샵", videoCount: 1, views: 42000, why: "관광 데이터, 음식점 인허가, 지도 어디에서도 이 이름을 찾지 못했습니다.", videos: [video("Film photo walk", "grain.diary", 42000, "영어", "2026-09-27")] }
    ],

    /* 할 일 3: 번역 보강 */
    translate: [
      { id: "t1", name: "광장시장", area: "광장시장", views: 2310000, videoCount: 18, missing: ["ru", "ms"], why: "영상 18개에 나온 곳인데 비짓서울에 러시아어, 말레이어판이 없습니다." },
      { id: "t2", name: "북촌한옥마을", area: "북촌", views: 1870000, videoCount: 15, missing: ["ms"], why: "영상 15개에 나온 곳인데 비짓서울에 말레이어판이 없습니다." },
      { id: "t3", name: "서울숲", area: "성수", views: 940000, videoCount: 11, missing: ["zh-TW", "ru", "ms"], why: "영상 11개에 나온 곳인데 비짓서울에 중국어 번체, 러시아어, 말레이어판이 없습니다." },
      { id: "t4", name: "익선동 한옥거리", area: "익선동", views: 760000, videoCount: 10, missing: ["ja", "ru", "ms"], why: "영상 10개에 나온 곳인데 비짓서울에 일본어, 러시아어, 말레이어판이 없습니다." },
      { id: "t5", name: "반포한강공원", area: "반포", views: 590000, videoCount: 6, missing: ["ru"], why: "영상 6개에 나온 곳인데 비짓서울에 러시아어판이 없습니다." }
    ],

    /* 할 일 4: 정보가 오래된 곳 */
    outdated: [
      { id: "o1", name: "남대문시장", area: "남대문", lastUpdatedOn: "2025-04-18", views: 830000, videoCount: 8, why: "영상 8개에 나오는데 비짓서울 정보가 1년 8개월 전에 마지막으로 수정됐습니다." },
      { id: "o2", name: "덕수궁 돌담길", area: "덕수궁", lastUpdatedOn: "2025-08-02", views: 470000, videoCount: 5, why: "영상 5개에 나오는데 비짓서울 정보가 1년 4개월 전에 마지막으로 수정됐습니다." },
      { id: "o3", name: "동대문디자인플라자", area: "동대문", lastUpdatedOn: "2025-07-29", views: 390000, videoCount: 4, why: "영상 4개에 나오는데 비짓서울 정보가 1년 4개월 전에 마지막으로 수정됐습니다." }
    ],

    /* 뜨는 지역: 쇼츠 비율 = 영상 수 / 전체 영상 수 */
    risingRule: { minimumVideos: 3, multiple: 2, sentence: "영상이 3개 이상이고, 쇼츠 비율이 실태조사 방문율의 2배 이상이면 떠오르는 곳으로 봅니다.", source: "2025 서울관광 실태조사(외국인 6,067명), 서울관광재단" },
    areas: [
      { name: "익선동", zone: "도심", videos: 31, shortsRate: 14.5, visitRate: 5.2, isRising: true, latitude: 37.5743, longitude: 126.9895 },
      { name: "성수", zone: "동부", videos: 42, shortsRate: 19.6, visitRate: 8.9, isRising: true, latitude: 37.5446, longitude: 127.0559 },
      { name: "서울숲", zone: "동부", videos: 11, shortsRate: 5.1, visitRate: 2.4, isRising: true, latitude: 37.5444, longitude: 127.0374 },
      { name: "반포한강공원", zone: "강남", videos: 6, shortsRate: 2.8, visitRate: 1.1, isRising: true, latitude: 37.5099, longitude: 126.9946 },
      { name: "명동", zone: "도심", videos: 38, shortsRate: 17.8, visitRate: 75.8, isRising: false, latitude: 37.5636, longitude: 126.9850 },
      { name: "홍대", zone: "서부", videos: 29, shortsRate: 13.6, visitRate: 47.2, isRising: false, latitude: 37.5563, longitude: 126.9236 },
      { name: "경복궁", zone: "도심", videos: 24, shortsRate: 11.2, visitRate: 43.5, isRising: false, latitude: 37.5796, longitude: 126.9770 },
      { name: "북촌한옥마을", zone: "도심", videos: 15, shortsRate: 7.0, visitRate: 26.1, isRising: false, latitude: 37.5826, longitude: 126.9836 },
      { name: "광장시장", zone: "도심", videos: 18, shortsRate: 8.4, visitRate: 21.7, isRising: false, latitude: 37.5701, longitude: 126.9996 },
      { name: "동대문", zone: "도심", videos: 9, shortsRate: 4.2, visitRate: 34.0, isRising: false, latitude: 37.5665, longitude: 127.0092 }
    ],
    outsideAreas: [
      { name: "문래 창작촌", videos: 7 }, { name: "해방촌", videos: 5 }, { name: "송리단길", videos: 4 }
    ],

    /* 축제·행사: 고른 지역 주변, 3개월 안 */
    festivals: [
      { title: "서울빛초롱축제", source: "비짓서울", area: "명동", startsOn: "2026-12-11", endsOn: "2027-01-04", distanceMeters: 620 },
      { title: "광화문 마켓", source: "비짓서울", area: "경복궁", startsOn: "2026-12-12", endsOn: "2026-12-31", distanceMeters: 480 },
      { title: "성수 겨울 팝업 위크", source: "서울시 문화행사", area: "성수", startsOn: "2026-12-19", endsOn: "2026-12-28", distanceMeters: 350 },
      { title: "익선동 골목 음악회", source: "서울시 문화행사", area: "익선동", startsOn: "2026-12-20", endsOn: "2026-12-21", distanceMeters: 140 },
      { title: "DDP 서울라이트 겨울", source: "비짓서울", area: "동대문", startsOn: "2026-12-18", endsOn: "2027-01-02", distanceMeters: 90 },
      { title: "홍대 거리예술제", source: "서울시 문화행사", area: "홍대", startsOn: "2027-01-16", endsOn: "2027-01-18", distanceMeters: 230 }
    ],

    /* 비짓서울 새 소식 (웹훅) */
    news: [
      { type: "등록", title: "블루아워 레코드 바", at: "12.12 00:12", matchedTodo: "새로 만들 콘텐츠" },
      { type: "수정", title: "광장시장", at: "12.11 21:40", matchedTodo: "번역 보강" },
      { type: "수정", title: "서울빛초롱축제", at: "12.11 18:05", matchedTodo: null },
      { type: "삭제", title: "2025 겨울 윈터마켓", at: "12.11 10:22", matchedTodo: null }
    ],

    /* 기존 화면에 이미 있는 구역 */
    topPlaces: [
      { rank: 1, name: "광장시장", score: 312.4, videos: 18 }, { rank: 2, name: "북촌한옥마을", score: 274.9, videos: 15 },
      { rank: 3, name: "서울숲", score: 198.2, videos: 11 }, { rank: 4, name: "익선동 한옥거리", score: 181.6, videos: 10 },
      { rank: 5, name: "감꽃당", score: 160.3, videos: 9 }
    ],
    otherSections: ["인기 장소 순위", "주제와 음식", "처리 비용", "하트", "평가", "엔진 상태"]
  };
})();
