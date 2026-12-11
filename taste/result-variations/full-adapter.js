// 디자이너 전달 목업의 데이터(full-data-*.js)를 시안 공통 형식(ui.js)으로 바꿈. 모든 값은 가상.
(() => {
  const MOCK = window.SEOULIT_MOCK;
  const PUBLIC = window.SEOULIT_PUBLIC;
  const FLOWER_BY_ID = { market: 2, hanok: 0, naksan: 1, rooftop: 3 };
  const CANDIDATES = {
    market: [["광장시장", 0.96, true], ["광장전통시장 주차장", 0.55, false]],
    hanok: [["익선동 한옥거리", 0.93, true], ["북촌 한옥마을", 0.68, false]],
    naksan: [["낙산공원", 0.95, true], ["낙산 성곽길", 0.81, false]],
  };

  const found = MOCK.places.map((place) => {
    const extra = PUBLIC.placeExtras[place.id];
    return {
      ...place,
      extra,
      name: extra.resolvedName || place.ko,
      status: extra.verdict === "official" ? "official" : "store",
      flower: FLOWER_BY_ID[place.id],
      coords: PUBLIC.coords[place.id],
      appearsAt: place.evidence[0].seconds,
      candidates: CANDIDATES[place.id],
    };
  });

  // 명세서 7.1 의 세 번째 상태 "확인 못 함" (원본 목업에는 없어 디자인이 필요한 상태)
  const unverified = {
    id: "saltbread",
    name: "서울 최고의 소금빵",
    en: "Unidentified bakery",
    category: "베이커리",
    status: "unverified",
    flower: 5,
    appearsAt: 56,
    scene: "rooftop",
    evidence: [{ at: "00:56", seconds: 56, kind: "자막", text: "화면 자막 ‘best salt bread in Seoul’" }],
  };

  window.PLACES = [...found, unverified];
  window.VIDEO = { ...MOCK.video, url: "youtube.com/shorts/aB3xJongno" };
  window.STEPS = [
    ["영상 불러오기", "제목, 설명, 자막을 가져왔어요", "0.3초"],
    ["영상 속 단서 읽기", "간판, 자막, 목소리, 풍경에서 단서 5개를 찾았어요", "3.2초"],
    ["공공데이터 12종과 대조", "공식 정보 3곳, 공공데이터 1곳이 일치해요", "4.4초"],
    ["지금 상황 확인", "혼잡도, 날씨, 교통을 불러왔어요", "0.9초"],
    ["내 취향에 맞추기", "근처 추천 순서를 다시 정했어요", "0.1초"],
  ];
  window.COURSE = {
    total: "3.1km",
    stops: [
      { id: "hanok", time: "11:00" },
      { id: "naksan", time: "16:00" },
      { id: "market", time: "19:00" },
    ],
  };
})();
