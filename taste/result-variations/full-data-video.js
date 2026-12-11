// SEOULIT 관광객 화면 목업 공용 데이터. 모든 수치·영상·혼잡도는 가상이다.
(function () {
  const SCENE_WIDTH = 360;
  const SCENE_HEIGHT = 640;

  const scenes = {
    market: `
<svg viewBox="0 0 360 640" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="시장 입구 장면">
  <defs>
    <linearGradient id="mk-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a140c"/><stop offset="1" stop-color="#83391a"/></linearGradient>
    <radialGradient id="mk-lamp"><stop offset="0" stop-color="#ffe3a3"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="360" height="640" fill="url(#mk-bg)"/>
  <path d="M0 40 L180 0 L360 40 L360 70 L180 30 L0 70Z" fill="#4a2414"/>
  <g stroke="#5c2d18" stroke-width="3">${[40, 90, 140, 220, 270, 320].map((x) => `<line x1="${x}" y1="30" x2="${x}" y2="640"/>`).join("")}</g>
  <rect x="60" y="96" width="240" height="70" rx="4" fill="#f3e4c4"/>
  <rect x="66" y="102" width="228" height="58" rx="2" fill="none" stroke="#a3261a" stroke-width="2"/>
  <text x="180" y="146" text-anchor="middle" font-size="40" font-weight="800" fill="#a3261a" font-family="Pretendard, sans-serif">광장시장</text>
  ${[70, 180, 290].map((x) => `<circle cx="${x}" cy="220" r="34" fill="url(#mk-lamp)"/><circle cx="${x}" cy="220" r="9" fill="#ffd27a"/>`).join("")}
  <g>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${i * 40}" y="300" width="20" height="40" fill="${i % 2 ? "#e9e2d0" : "#c0392b"}"/><rect x="${i * 40 + 20}" y="300" width="20" height="40" fill="${i % 2 ? "#c0392b" : "#e9e2d0"}"/>`).join("")}</g>
  <rect x="0" y="340" width="360" height="300" fill="#5a2a16"/>
  <rect x="20" y="380" width="320" height="120" rx="6" fill="#3a1c10"/>
  <ellipse cx="180" cy="520" rx="140" ry="46" fill="#22100a"/>
  <ellipse cx="180" cy="514" rx="128" ry="38" fill="#3d3d3d"/>
  ${[[120, 510], [180, 500], [240, 512], [150, 528], [215, 530]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="11" fill="#d4892c"/><ellipse cx="${x}" cy="${y - 2}" rx="20" ry="7" fill="#e8a94a"/>`).join("")}
  <g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round">
    <path d="M140 470 C130 440 155 430 145 400"/><path d="M200 466 C190 436 215 426 205 396"/><path d="M250 474 C240 444 265 434 255 404"/>
  </g>
</svg>`,
    hanok: `
<svg viewBox="0 0 360 640" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="한옥 골목 장면">
  <defs><linearGradient id="hk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9d7e4"/><stop offset="1" stop-color="#eef3ee"/></linearGradient></defs>
  <rect width="360" height="640" fill="url(#hk-sky)"/>
  <path d="M-20 210 Q90 160 180 200 Q270 160 380 210 L380 250 Q270 205 180 240 Q90 205 -20 250Z" fill="#3b4148"/>
  <path d="M-20 250 Q90 205 180 240 Q270 205 380 250 L380 262 L-20 262Z" fill="#23272c"/>
  <g stroke="#555c63" stroke-width="2">${Array.from({ length: 18 }, (_, i) => `<line x1="${i * 22}" y1="214" x2="${i * 22 - 6}" y2="250"/>`).join("")}</g>
  <rect x="0" y="262" width="360" height="380" fill="#e7dcc6"/>
  <rect x="0" y="262" width="110" height="378" fill="#d8c9aa"/>
  <rect x="250" y="262" width="110" height="378" fill="#d8c9aa"/>
  <g fill="#8a5a36">${[300, 360, 420].map((y) => `<rect x="18" y="${y}" width="74" height="4"/><rect x="268" y="${y}" width="74" height="4"/>`).join("")}</g>
  <rect x="140" y="320" width="80" height="150" fill="#7b4a2a"/>
  <rect x="146" y="326" width="68" height="138" fill="none" stroke="#5c3720" stroke-width="3"/>
  ${[60, 300].map((x) => `<ellipse cx="${x}" cy="300" rx="14" ry="20" fill="#d6402f"/><rect x="${x - 2}" y="270" width="4" height="12" fill="#333"/>`).join("")}
  <path d="M110 640 L150 470 L210 470 L250 640Z" fill="#cdbf9f"/>
  <rect x="40" y="524" width="280" height="40" rx="4" fill="#000" fill-opacity=".72"/>
  <text x="180" y="551" text-anchor="middle" font-size="20" font-weight="700" fill="#fff" font-family="Pretendard, sans-serif">Ikseon-dong hanok alley</text>
</svg>`,
    naksan: `
<svg viewBox="0 0 360 640" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="성곽길 노을 장면">
  <defs><linearGradient id="nk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2a6e"/><stop offset=".55" stop-color="#c3607a"/><stop offset="1" stop-color="#f5a25d"/></linearGradient></defs>
  <rect width="360" height="640" fill="url(#nk-sky)"/>
  <circle cx="250" cy="300" r="40" fill="#ffd38a"/>
  <g fill="#3a2f5c">${[[0, 330, 30], [32, 300, 24], [60, 320, 40], [104, 280, 28], [136, 310, 34], [176, 290, 20], [200, 316, 44], [248, 300, 26], [278, 320, 34], [316, 296, 44]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${380 - y}"/>`).join("")}</g>
  <rect x="166" y="220" width="6" height="70" fill="#3a2f5c"/><circle cx="169" cy="218" r="9" fill="#3a2f5c"/>
  <path d="M-10 470 L120 410 L380 380 L380 640 L-10 640Z" fill="#4b3a3a"/>
  <path d="M-10 440 L120 380 L380 350 L380 386 L120 414 L-10 474Z" fill="#b9a48a"/>
  <g stroke="#7d6a55" stroke-width="2" fill="none">${[0, 1, 2].map((r) => `<path d="M-10 ${450 + r * 10} L120 ${390 + r * 9} L380 ${360 + r * 9}"/>`).join("")}</g>
  <g fill="#b9a48a">${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 32}" y="${430 - i * 7}" width="18" height="14"/>`).join("")}</g>
  <circle cx="90" cy="560" r="14" fill="#2b2121"/><rect x="80" y="572" width="20" height="50" rx="8" fill="#2b2121"/>
</svg>`,
    rooftop: `
<svg viewBox="0 0 360 640" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="루프탑 카페 장면">
  <defs>
    <linearGradient id="rt-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2c5e"/><stop offset="1" stop-color="#8a6aa0"/></linearGradient>
    <filter id="rt-blur"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>
  <rect width="360" height="640" fill="url(#rt-sky)"/>
  <path d="M0 110 Q180 170 360 110" stroke="#2b2240" stroke-width="2" fill="none"/>
  ${Array.from({ length: 9 }, (_, i) => { const x = 20 + i * 40; const y = 110 + Math.sin((i / 8) * Math.PI) * 30; return `<circle cx="${x}" cy="${y}" r="6" fill="#ffe08a"/>`; }).join("")}
  <g filter="url(#rt-blur)"><rect x="205" y="128" width="120" height="44" rx="4" fill="#f4eadf"/><text x="265" y="158" text-anchor="middle" font-size="22" font-weight="700" fill="#4b3b5e">cafe ░░</text></g>
  <rect x="0" y="360" width="360" height="280" fill="#2a2236"/>
  <g stroke="#b7a9c9" stroke-width="3">${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 32 + 6}" y1="330" x2="${i * 32 + 6}" y2="400"/>`).join("")}<line x1="0" y1="330" x2="360" y2="330"/></g>
  <rect x="70" y="460" width="220" height="16" rx="3" fill="#6b4f3a"/><rect x="170" y="476" width="20" height="90" fill="#4d3a2b"/>
  <rect x="140" y="430" width="26" height="30" rx="4" fill="#f1e5d6"/><rect x="196" y="436" width="24" height="24" rx="4" fill="#e8c8a0"/>
</svg>`,
  };

  // 같은 장면 SVG를 한 페이지에 여러 번 넣으면 gradient id가 겹치므로 인스턴스마다 접미사를 붙인다.
  let sceneInstanceCount = 0;
  function renderScene(name) {
    sceneInstanceCount += 1;
    const suffix = `-${sceneInstanceCount}`;
    return scenes[name].replace(/id="([\w-]+)"/g, `id="$1${suffix}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1${suffix})`);
  }

  const crowdLevels = ["여유", "보통", "약간 붐빔", "붐빔"];
  const crowdHours = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

  const video = {
    title: "A Day in Jongno: market, hanok and a sunset walk",
    channel: "@mina.walks.seoul",
    duration: "0:58",
    durationSeconds: 58,
    language: "영어",
    views: "128만",
    url: "https://youtube.com/shorts/aB3xJongno",
  };

  const places = [
    {
      id: "market",
      ko: "광장시장",
      en: "Gwangjang Market",
      category: "전통시장",
      verified: true,
      scene: "market",
      color: "#FF5B2E",
      address: "서울 종로구 창경궁로 88",
      hours: "09:00 – 23:00, 점포마다 다름",
      station: "종로5가역 8번 출구",
      lines: ["1"],
      crowdArea: "광장(전통)시장",
      crowdNow: 3,
      crowdByHour: [2, 3, 3, 4, 4, 4, 4, 4, 3, 2, 2, 3],
      bestHour: 19,
      bestLabel: "19시 이후",
      evidence: [
        { at: "00:08", seconds: 8, kind: "간판", text: "입구 간판에서 ‘광장시장’을 읽었어요", box: [52, 88, 256, 86] },
        { at: "00:12", seconds: 12, kind: "음성", text: "“We're finally at Gwangjang Market!”", box: null },
        { at: "00:19", seconds: 19, kind: "장면", text: "빈대떡을 굽는 노점과 아케이드 지붕", box: [36, 450, 288, 112] },
      ],
    },
    {
      id: "hanok",
      ko: "익선동 한옥거리",
      en: "Ikseon-dong Hanok Street",
      category: "골목 산책",
      verified: true,
      scene: "hanok",
      color: "#1F6E5A",
      address: "서울 종로구 수표로28길 일대",
      hours: "상시 개방, 상점은 11:00 – 22:00",
      station: "종로3가역 4번 출구",
      lines: ["1", "3", "5"],
      crowdArea: "익선동",
      crowdNow: 4,
      crowdByHour: [1, 2, 2, 3, 4, 4, 4, 4, 3, 3, 2, 2],
      bestHour: 11,
      bestLabel: "13시 이전",
      evidence: [
        { at: "00:27", seconds: 27, kind: "자막", text: "화면 자막 ‘Ikseon-dong hanok alley’", box: [36, 518, 288, 52] },
        { at: "00:31", seconds: 31, kind: "장면", text: "기와지붕이 이어진 좁은 한옥 골목", box: [0, 150, 360, 120] },
      ],
    },
    {
      id: "naksan",
      ko: "낙산공원",
      en: "Naksan Park",
      category: "성곽길·전망",
      verified: true,
      scene: "naksan",
      color: "#4338CA",
      address: "서울 종로구 낙산길 41",
      hours: "상시 개방",
      station: "혜화역 2번 출구",
      lines: ["4"],
      crowdArea: "낙산공원·이화마을",
      crowdNow: 1,
      crowdByHour: [1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 1, 1],
      bestHour: 16,
      bestLabel: "16시, 일몰 17:15 전",
      evidence: [
        { at: "00:44", seconds: 44, kind: "음성", text: "“Sunset walk on the Naksan city wall”", box: null },
        { at: "00:49", seconds: 49, kind: "장면", text: "도심을 내려다보는 한양도성 성곽", box: [0, 344, 360, 140] },
      ],
    },
    {
      id: "rooftop",
      ko: "이름 모를 루프탑 카페",
      en: "Unidentified rooftop cafe",
      category: "카페",
      verified: false,
      scene: "rooftop",
      color: "#7C8290",
      address: null,
      hours: null,
      station: null,
      lines: [],
      crowdArea: null,
      crowdNow: null,
      crowdByHour: null,
      bestHour: null,
      bestLabel: null,
      evidence: [
        { at: "00:53", seconds: 53, kind: "장면", text: "간판이 흐려서 가게 이름을 읽지 못했어요", box: [196, 118, 138, 64] },
      ],
    },
  ];

  const subwayLineColors = { 1: "#0052A4", 3: "#EF7C1C", 4: "#00A5DE", 5: "#996CAC" };

  window.SEOULIT_MOCK = {
    SCENE_WIDTH,
    SCENE_HEIGHT,
    renderScene,
    crowdLevels,
    crowdHours,
    video,
    places,
    subwayLineColors,
    weather: { temperature: 3, sky: "맑음" },
    crowdUpdatedAt: "14:05",
    placeById: (id) => places.find((place) => place.id === id),
  };
})();
