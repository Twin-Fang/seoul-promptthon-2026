// 다섯 시안이 같이 쓰는 조각: 로고, 장소 꽃, 상단 바, 상세 조각, 지도, 겹쳐 뜨는 창
(() => {
  const FLOWER_COLORS = [
    ["#f84ba2", "#ffffff", "#f1d923"],
    ["#044ec1", "#8dbdcd", "#f1d923"],
    ["#0db37c", "#e3ece6", "#dd3345"],
    ["#f1d923", "#f84ba2", "#044ec1"],
    ["#dd3345", "#f2d9b9", "#462a68"],
    ["#462a68", "#b5abcc", "#f1d923"],
  ];
  const CROWD_TEXT = { 1: "여유", 2: "보통", 3: "약간 붐빔", 4: "붐빔" };
  const STATUS_TEXT = { official: "공식 관광 데이터", store: "가게 확인", unverified: "미확인" };

  const around = (count, shape, offset = 0) =>
    Array.from({ length: count }, (_, i) => `<g transform="rotate(${(360 / count) * i + offset} 50 50)">${shape}</g>`).join("");

  /** 장소 꽃 (앱 PlaceFlower 문양). 장소 사진이 없어 꽃이 장소의 얼굴 역할 */
  function flower(place, size = 48) {
    const [petal, inner, center] = FLOWER_COLORS[place.flower % FLOWER_COLORS.length];
    const edge = 'stroke="#fff" stroke-width="2.4" stroke-linejoin="round"';
    const shapes = [
      around(8, `<ellipse cx="50" cy="24" rx="12" ry="20" fill="${inner}" ${edge}/>`) + around(8, `<ellipse cx="50" cy="30" rx="8" ry="14" fill="${petal}" ${edge}/>`, 22.5),
      around(8, `<path d="M50 50 L58 22 L50 6 L42 22Z" fill="${petal}" ${edge}/><path d="M50 34V16" stroke="${inner}" stroke-width="3" stroke-linecap="round"/>`),
      around(8, `<ellipse cx="50" cy="26" rx="11" ry="19" fill="${petal}" ${edge}/>`) + around(8, `<ellipse cx="50" cy="30" rx="4" ry="11" fill="${inner}"/>`),
      around(10, `<circle cx="50" cy="20" r="13" fill="${petal}" ${edge}/>`) + `<circle cx="50" cy="50" r="24" fill="${inner}" ${edge}/>`,
      around(4, `<circle cx="50" cy="26" r="17" fill="${petal}" ${edge}/><path d="M50 34V18" stroke="${inner}" stroke-width="3" stroke-linecap="round"/>`),
      around(4, `<path d="M50 50C30 44 30 8 50 8C70 8 70 44 50 50Z" fill="${petal}" ${edge}/>`, 45),
    ];
    const body = shapes[place.flower % shapes.length] + `<circle cx="50" cy="50" r="9" fill="${center}" ${edge}/>`;
    const faded = place.status === "unverified" ? ' style="filter:grayscale(1);opacity:.45"' : "";
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"${faded}>${body}</svg>`;
  }

  const color = (place) => (place.status === "unverified" ? "#b3b3b3" : FLOWER_COLORS[place.flower % FLOWER_COLORS.length][0]);

  const logo = '<img class="logo" src="logo.svg" alt="SEOULIT">';

  const icons = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7 9l5-5 5 5M5 14v5h14v-5"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
  };

  const byId = (id) => window.PLACES.find((p) => p.id === id);
  const clock = (seconds) => `0:${String(seconds).padStart(2, "0")}`;
  const countByStatus = (status) => window.PLACES.filter((p) => p.status === status).length;

  const badge = (p) =>
    `<span class="chip chip-${p.status}">${p.status === "unverified" ? "" : icons.check}${STATUS_TEXT[p.status]}</span>`;

  const crowdLabel = (p) => {
    if (p.crowd) return `<span class="crowd crowd-${p.crowd.level}">지금 ${CROWD_TEXT[p.crowd.level]}</span>`;
    return '<span class="crowd crowd-none">혼잡 정보 없음</span>';
  };

  function facts(p) {
    if (p.status === "unverified") {
      return '<p class="empty-note">공식 데이터에서 찾지 못했어요. 확인되지 않은 주소는 보여드리지 않아요.</p>';
    }
    if (p.status === "store") {
      return `<dl class="facts"><dt>주소</dt><dd>${p.address}</dd><dt>전화</dt><dd class="num">${p.phone}</dd></dl><p class="source">${p.storeSource} 기준</p>`;
    }
    const missing = (name) => name || '<span class="sub">공식 데이터에 없어요</span>';
    return `<dl class="facts"><dt>주소</dt><dd>${p.address}</dd><dt>운영시간</dt><dd>${missing(p.hours)}</dd><dt>지하철</dt><dd>${p.subway}</dd><dt>안내 언어</dt><dd class="langs">${p.languages.map((l) => `<span>${l}</span>`).join("")}</dd></dl><p class="source">공식 관광 데이터 12월 11일 기준</p>`;
  }

  const quote = (p) =>
    `<figure class="quote"><p>“${p.evidence}”</p><small>${p.evidenceFrom} 찾았어요. 확신도 ${p.confidence}</small></figure>`;

  function crowd(p) {
    if (p.status !== "official") return "";
    if (!p.crowd) return `<p class="empty-note">${p.crowdMissing}</p>`;
    const bars = p.crowd.forecast
      .map(([hour, level]) => `<div class="crowd-${level}" title="${hour} ${CROWD_TEXT[level]}"><i style="height:${level * 15}px"></i><span>${hour}</span></div>`)
      .join("");
    return `<div class="crowd-now">${crowdLabel(p)}<span class="sub num">${p.crowd.temp}°C, ${p.crowd.near}</span></div><div class="forecast" role="img" aria-label="시간대별 혼잡 예측">${bars}</div>`;
  }

  const NEARBY_TABS = [["transit", "교통·화장실"], ["food", "맛집"], ["events", "행사"]];
  const nearbyList = (items) => items.map(([name, meta]) => `<li><span>${name}</span><span>${meta}</span></li>`).join("");

  function nearby(p) {
    if (!p.nearby) return "";
    const tabs = NEARBY_TABS.map(([key, label], i) => `<button role="tab" aria-selected="${i === 0}" data-nearby="${key}" data-place="${p.id}">${label}</button>`).join("");
    return `<div class="nearby"><div class="tabs" role="tablist">${tabs}</div><ul>${nearbyList(p.nearby.transit)}</ul></div>`;
  }

  const mapLinks = (p) =>
    p.status === "unverified"
      ? ""
      : `<div class="maplinks">${["네이버 지도", "카카오맵", "Google 지도"].map((n) => `<button class="btn btn-line btn-small">${n}</button>`).join("")}</div>`;

  // ── 지도: 종로 일대를 단순하게 그린 그림 (앱은 OpenStreetMap 타일) ──
  const BOUNDS = { west: 126.968, east: 127.008, north: 37.587, south: 37.5625 };
  const WIDTH = 1000;
  const HEIGHT = 780;
  const x = (lng) => ((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * WIDTH;
  const y = (lat) => ((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * HEIGHT;

  function baseMap() {
    const park = (w, e, n, s, name) =>
      `<rect x="${x(w)}" y="${y(n)}" width="${x(e) - x(w)}" height="${y(s) - y(n)}" rx="18" fill="#d9ead8"/><text x="${(x(w) + x(e)) / 2}" y="${y(n) + 26}" text-anchor="middle" font-size="14" fill="#6f9470">${name}</text>`;
    const road = (points, width, name, labelAt) => {
      const d = points.map(([lng, lat], i) => `${i ? "L" : "M"}${x(lng)} ${y(lat)}`).join("");
      const label = name ? `<text x="${x(labelAt[0])}" y="${y(labelAt[1]) + 4}" font-size="12" fill="#9aa0a6">${name}</text>` : "";
      return `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>${label}`;
    };
    const minor = [37.598, 37.5944, 37.5905, 37.5872, 37.5842, 37.5815, 37.5748, 37.5722, 37.5662, 37.5642, 37.561, 37.5575, 37.554].map((lat) => road([[126.93, lat - 0.0006], [127.046, lat + 0.0012]], 5)).join("") +
      [126.936, 126.942, 126.949, 126.955, 126.961, 126.966, 126.972, 126.981, 126.984, 126.988, 126.994, 127.003, 127.01, 127.016, 127.023, 127.029, 127.036, 127.042].map((lng) => road([[lng, 37.602], [lng + 0.0012, 37.55]], 5)).join("");
    return (
      minor +
      park(126.9738, 126.9795, 37.5842, 37.5778, "경복궁") +
      park(126.9892, 126.9975, 37.5842, 37.5765, "창덕궁") +
      park(126.9915, 126.9965, 37.5757, 37.5722, "종묘") +
      road([[126.93, 37.5766], [126.99, 37.5762], [127.046, 37.5738]], 16, "율곡로", [126.9985, 37.5763]) +
      road([[126.93, 37.5699], [126.99, 37.5705], [127.046, 37.5724]], 18, "종로", [126.9815, 37.5713]) +
      road([[126.9769, 37.5778], [126.977, 37.55]], 22, "세종대로", [126.9776, 37.566]) +
      road([[126.9915, 37.5764], [126.9924, 37.55]], 12, "돈화문로", [126.9924, 37.5655]) +
      road([[126.9988, 37.602], [127.0014, 37.55]], 14, "창경궁로", [127.0012, 37.5655]) +
      `<path d="M${x(126.977)} ${y(37.569)} C${x(126.99)} ${y(37.568)} ${x(126.996)} ${y(37.5692)} ${x(127.008)} ${y(37.5684)}" fill="none" stroke="#bfe0f2" stroke-width="12" stroke-linecap="round"/><text x="${x(126.983)}" y="${y(37.5672)}" font-size="12" fill="#6ba3c4">청계천</text>`
    );
  }

  /** 칸 비율에 맞춰 핀이 모두 들어오는 보기 영역 */
  function frameAround(places, container) {
    const xs = places.map((p) => x(p.lng));
    const ys = places.map((p) => y(p.lat));
    const aspect = (container.clientWidth || WIDTH) / (container.clientHeight || HEIGHT);
    const needWidth = Math.max(...xs) - Math.min(...xs) + 240;
    const needHeight = Math.max(...ys) - Math.min(...ys) + 220;
    const width = Math.max(needWidth, needHeight * aspect, 880);
    const height = width / aspect;
    const centerX = (Math.max(...xs) + Math.min(...xs)) / 2;
    const centerY = (Math.max(...ys) + Math.min(...ys)) / 2 + 20;
    return `${centerX - width / 2} ${centerY - height / 2} ${width} ${height}`;
  }

  /** 지도 그리기. options: active(강조할 장소 id), showRoute, onPick */
  function drawMap(container, { active = null, showRoute = false, onPick } = {}) {
    const placed = window.PLACES.filter((p) => p.lat);
    const stops = window.COURSE.stops.map((s) => byId(s.id));
    const route = showRoute
      ? `<path d="${stops.map((p, i) => `${i ? "L" : "M"}${x(p.lng)} ${y(p.lat)}`).join("")}" fill="none" stroke="#ff2266" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/>`
      : "";
    const pins = placed
      .map((p) => {
        const order = showRoute ? stops.indexOf(p) + 1 : 0;
        const number = order ? `<circle cx="22" cy="-22" r="12" fill="#000"/><text x="22" y="-17" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${order}</text>` : "";
        const labelWidth = p.name.length * 15 + 24;
        return `<g class="pin${p.id === active ? " active" : ""}" data-id="${p.id}" transform="translate(${x(p.lng)} ${y(p.lat)})" tabindex="0" role="button" aria-label="${p.name}"><g><circle r="32" fill="#fff" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,.18))"/><g transform="translate(-26 -26)">${flower(p, 52)}</g>${number}</g><rect x="${-labelWidth / 2}" y="46" width="${labelWidth}" height="28" rx="14" fill="#000"/><text y="65" text-anchor="middle" font-size="15" font-weight="600" fill="#fff">${p.name}</text></g>`;
      })
      .join("");
    container.innerHTML = `<svg class="map" viewBox="${frameAround(placed, container)}" preserveAspectRatio="xMidYMid slice">${baseMap()}${route}${pins}</svg>`;
    if (!onPick) return;
    container.querySelectorAll(".pin").forEach((pin) => {
      pin.addEventListener("click", () => onPick(pin.dataset.id));
      pin.addEventListener("keydown", (event) => event.key === "Enter" && onPick(pin.dataset.id));
    });
  }

  // ── 상단 바, 어떻게 찾았나, 공유 ──
  const qr = () => {
    const cells = [];
    for (let row = 0; row < 21; row += 1) {
      for (let col = 0; col < 21; col += 1) {
        if ((row * 7 + col * 13 + row * col) % 3 === 0) cells.push(`<rect x="${col}" y="${row}" width="1" height="1"/>`);
      }
    }
    const eye = (ex, ey) => `<rect x="${ex}" y="${ey}" width="7" height="7" fill="#fff"/><rect x="${ex + 0.5}" y="${ey + 0.5}" width="6" height="6" fill="none" stroke="#000"/><rect x="${ex + 2}" y="${ey + 2}" width="3" height="3"/>`;
    return `<svg class="qr" viewBox="0 0 21 21" aria-label="QR 코드 자리">${cells.join("")}${eye(0, 0)}${eye(14, 0)}${eye(0, 14)}</svg>`;
  };

  function howDrawer() {
    const steps = window.STEPS.map(([title, detail, time], i) => `<li><b>${i + 1}</b><span>${title}<small>${detail}</small></span><em class="num">${time}</em></li>`).join("");
    const judged = window.PLACES.filter((p) => p.candidates)
      .map((p) => `<div class="candidates"><h4>${p.name}</h4><ul>${p.candidates.map(([name, score, chosen]) => `<li class="${chosen ? "chosen" : ""}"><span>${name}${chosen ? " (선택)" : ""}</span><span class="meter"><i style="width:${score * 100}%"></i></span><span class="num">${Math.round(score * 100)}%</span></li>`).join("")}</ul></div>`)
      .join("");
    return `<aside class="drawer" id="how" aria-label="어떻게 찾았나요"><button class="close" data-close aria-label="닫기">×</button><h2>어떻게 찾았나요</h2><p class="sub">AI는 영상의 글만 읽고, 주소와 운영시간은 공식 데이터에서 가져와요.</p><ol class="steps">${steps}</ol><h3>후보를 이렇게 비교했어요</h3>${judged}</aside>`;
  }

  const shareModal = `<div class="modal" id="share" role="dialog" aria-label="결과 공유"><button class="close" data-close aria-label="닫기">×</button><h2>이 결과 공유하기</h2><p class="sub">링크를 받은 사람도 같은 장소를 볼 수 있어요</p>${qr()}<button class="btn btn-primary" data-copy>링크 복사</button></div>`;

  const topbar = () =>
    `<header class="topbar">${logo}<div class="search"><span>${window.VIDEO.url}</span><button class="btn btn-primary btn-small">새로 분석</button></div><div class="topbar-actions"><button class="btn btn-line btn-small" data-open="how">어떻게 찾았나요</button><button class="btn btn-dark btn-small" data-open="share">${icons.share}공유</button><button class="btn btn-line btn-small">ENGLISH</button></div></header>`;

  /** 상단 바와 겹쳐 뜨는 창을 붙이고 공통 클릭을 처리 */
  function mountChrome() {
    document.body.insertAdjacentHTML("afterbegin", topbar());
    document.body.insertAdjacentHTML("beforeend", `<div class="scrim" id="scrim"></div>${howDrawer()}${shareModal}`);
    const closeAll = () => document.querySelectorAll(".scrim, .drawer, .modal, .sheet").forEach((el) => el.classList.remove("open"));
    document.addEventListener("click", (event) => {
      const opener = event.target.closest("[data-open]");
      if (opener) {
        closeAll();
        document.getElementById(opener.dataset.open).classList.add("open");
        document.getElementById("scrim").classList.add("open");
        return;
      }
      if (event.target.closest("[data-close]") || event.target.id === "scrim") closeAll();
      const copy = event.target.closest("[data-copy]");
      if (copy) copy.textContent = "링크를 복사했어요";
      const tab = event.target.closest("[data-nearby]");
      if (tab) {
        const box = tab.closest(".nearby");
        box.querySelectorAll("[data-nearby]").forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
        box.querySelector("ul").innerHTML = nearbyList(byId(tab.dataset.place).nearby[tab.dataset.nearby]);
      }
    });
    document.addEventListener("keydown", (event) => event.key === "Escape" && closeAll());
  }

  window.UI = { flower, color, icons, byId, clock, countByStatus, badge, crowdLabel, facts, quote, crowd, nearby, mapLinks, drawMap, mountChrome, CROWD_TEXT };
})();
