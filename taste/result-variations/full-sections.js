// 장소 하나의 관광 정보 섹션 (명세서 F-06 ~ F-12). 상태는 인자로만 받고 HTML 을 돌려줌.
(() => {
  const MOCK = window.SEOULIT_MOCK;
  const PUBLIC = window.SEOULIT_PUBLIC;
  const SORTS = [["taste", "내 취향순"], ["near", "가까운 순"], ["shorts", "쇼츠 많은 순"]];
  const SECTION_LABELS = { now: "지금 이곳", spot: "가볼 만한 곳", food: "맛집·카페", event: "행사·문화", transport: "가는 방법", amenity: "편의와 안전", program: "프로그램", clips: "다른 쇼츠" };
  const STATUS_BADGE = { official: ["chip-official", "공식 정보 일치"], store: ["chip-public", "공공데이터로 확인"], unverified: ["chip-unverified", "확인 못 함"] };
  const LEVEL_MARK = { ok: "✓", partial: "!", no: "×", unknown: "?" };
  const LEVEL_TEXT = { ok: "가능", partial: "일부 가능", no: "어려움", unknown: "정보 없음" };
  const RESULT_MARK = { match: "✓", miss: "×", info: "i" };

  // 근처 항목 그림 (사진 데이터가 없어 종류별 그림으로 대신)
  const ART = {
    palace: ["#fff0e0", "#c65a1e", '<path d="M14 46Q50 22 86 46L80 52Q50 34 20 52Z"/><rect x="28" y="52" width="44" height="26"/>'],
    park: ["#e4f6e4", "#2f8a45", '<circle cx="38" cy="44" r="18"/><circle cx="62" cy="50" r="14"/><rect x="36" y="56" width="5" height="24"/><rect x="60" y="60" width="4" height="20"/>'],
    view: ["#e7ebff", "#3b4cc0", '<circle cx="70" cy="30" r="9"/><rect x="16" y="52" width="12" height="30"/><rect x="31" y="42" width="14" height="40"/><rect x="48" y="56" width="10" height="26"/><rect x="61" y="46" width="16" height="36"/>'],
    gallery: ["#f3e9fd", "#7810dd", '<rect x="22" y="24" width="56" height="50" rx="3" fill="none" stroke="currentColor" stroke-width="6"/><path d="M30 66L44 48L54 60L62 52L72 66Z"/>'],
    market: ["#ffe9dd", "#d4501a", '<path d="M16 34H84L78 50H22Z"/><rect x="24" y="54" width="52" height="24"/>'],
    bag: ["#ffe5ee", "#d10b4b", '<rect x="26" y="40" width="48" height="40" rx="5"/><path d="M38 40V32a12 12 0 0 1 24 0V40" fill="none" stroke="currentColor" stroke-width="5"/>'],
    bowl: ["#fff3d6", "#b07a00", '<path d="M20 50H80A30 26 0 0 1 20 50Z"/><path d="M38 40c-4-8 4-10 0-18M50 40c-4-8 4-10 0-18M62 40c-4-8 4-10 0-18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'],
    cup: ["#f4ece4", "#8a5a36", '<rect x="28" y="40" width="36" height="36" rx="6"/><path d="M64 48h6a8 8 0 0 1 0 16h-6" fill="none" stroke="currentColor" stroke-width="5"/>'],
    lantern: ["#ffe6e1", "#e0402a", '<rect x="44" y="18" width="12" height="8"/><ellipse cx="50" cy="50" rx="22" ry="26"/><rect x="44" y="74" width="12" height="8"/>'],
    ticket: ["#e0f7f7", "#0b7a7d", '<path d="M18 32H82V44a6 6 0 0 0 0 12V68H18V56a6 6 0 0 0 0-12Z"/>'],
  };
  const art = (name) => {
    const [bg, fg, glyph] = ART[name] || ART.view;
    return `<svg viewBox="0 0 100 100" style="background:${bg};color:${fg}" fill="currentColor" aria-hidden="true">${glyph}</svg>`;
  };

  /** 영상 장면 그림을 칸에 꽉 차게 */
  const scene = (name) => MOCK.renderScene(name).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
  const badge = (place) => `<span class="chip ${STATUS_BADGE[place.status][0]}">${STATUS_BADGE[place.status][1]}</span>`;
  const crowdPlaceOf = (place) => (place.extra.crowdFrom ? MOCK.placeById(place.extra.crowdFrom) : place);
  const tasteHits = (tags, state) => PUBLIC.interests.filter((i) => tags.includes(i.id) && state.interests.has(i.id));
  const lineBadges = (lines) => lines.map((n) => `<i class="line" style="background:${MOCK.subwayLineColors[n]}">${n}</i>`).join("");
  const section = (key, title, aside, body) =>
    `<section class="sec" id="sec-${key}" data-section="${key}"><div class="sec-head"><h2>${title}</h2><div class="sec-aside">${aside}</div></div>${body}</section>`;

  // ── 장소 카드 (목록 대신 영상 장면 카드) ──
  function placeCard(place, state) {
    const hit = place.extra && tasteHits(place.extra.tags, state).length ? '<i class="hit" title="내 취향과 맞아요">내 취향</i>' : "";
    const crowd = place.extra
      ? `<span class="crowd crowd-${crowdPlaceOf(place).crowdNow}">지금 ${MOCK.crowdLevels[crowdPlaceOf(place).crowdNow - 1]}</span>`
      : '<span class="crowd crowd-none">정보 없음</span>';
    return `<button class="scene-card ${place.status}" role="tab" data-place="${place.id}" aria-selected="${place.id === state.placeId}"><span class="scene-shot">${scene(place.scene)}<span class="at num">${place.evidence[0].at}</span>${hit}</span><span class="scene-flower">${window.UI.flower(place, 60)}</span><span class="scene-info"><b>${place.name}</b><small>${place.category}</small>${badge(place)}${crowd}</span></button>`;
  }

  // ── 장소 머리 (F-05d) ──
  function head(place, state) {
    const quote = `<p class="said">${place.evidence[0].text}<small>영상 ${place.evidence[0].at} ${place.evidence[0].kind}에서 찾았어요</small></p>`;
    const title = `<div class="head-title">${window.UI.flower(place, 80)}<div><h2>${place.name}</h2><p class="sub">${place.en}, ${place.category}</p></div></div>`;
    if (place.status === "unverified") {
      return `${title}${quote}<div class="unfound"><strong>어떤 공공데이터에서도 같은 장소를 찾지 못했어요</strong><p>확정하지 않은 장소라 주소와 영업 정보를 보여드리지 않아요. 이렇게 확인해 볼 수 있어요.</p><div class="actions"><button class="btn btn-primary">영상 설명·댓글에서 이름 찾기</button><button class="btn btn-line">이름으로 다시 검색</button></div></div>`;
    }
    const rows = place.extra.verification;
    const matched = rows.filter((r) => r.result === "match").length;
    const checked = rows.filter((r) => r.result !== "info").length;
    const status = place.status === "official"
      ? `<p class="verdict official">서울관광재단 공식 정보와 일치해요<small>공공데이터 ${checked}곳 가운데 ${matched}곳에서 같은 장소를 확인했어요.</small></p>`
      : `<p class="verdict public">공공데이터 ${matched}곳에서 실제로 있는 가게로 확인했어요<small>간판이 흐려 영상만으로는 이름을 읽지 못했지만, 상가정보와 인허가 데이터에서 같은 카페를 찾았어요. 방문 전에 영업 여부를 한 번 더 확인해 주세요.</small></p>`;
    const hits = tasteHits(place.extra.tags, state).map((h) => `<span class="chip chip-taste">${h.label} 취향</span>`).join("");
    const answer = state.feedback[place.id];
    const reply = answer === "yes" ? "고마워요. 같은 의견이 모이면 이 판독을 더 믿을 수 있어요." : "알려 줘서 고마워요. 재단 실무자가 다시 확인해요.";
    const feedback = `<div class="feedback"><span>이 판독이 맞나요?</span>${[["yes", "맞아요"], ["no", "달라요"]].map(([v, label]) => `<button class="pill" data-feedback="${v}" aria-pressed="${answer === v}">${label}</button>`).join("")}${answer ? `<span class="sub">${reply}</span>` : ""}</div>`;
    return `${title}${status}${hits ? `<div class="chips">${hits}</div>` : ""}${quote}${official(place)}${feedback}`;
  }

  // ── F-06 공식 정보 확인 (지도 왼쪽) ──
  function official(place) {
    const { extra } = place;
    const isOfficial = place.status === "official";
    const langs = Object.entries(extra.languages).map(([code, on]) => `<span class="${on ? "" : "missing"}">${code}</span>`).join("");
    const info = isOfficial
      ? `<dl class="facts"><dt>주소</dt><dd>${place.address}</dd><dt>운영 시간</dt><dd>${place.hours}</dd><dt>가까운 역</dt><dd>${place.station} ${lineBadges(place.lines)}</dd><dt>공식 외국어</dt><dd class="langs">${langs}</dd></dl>`
      : `<dl class="facts"><dt>주소</dt><dd>${extra.publicInfo.address}</dd><dt>운영 시간</dt><dd>${extra.publicInfo.hours}</dd><dt>영업 상태</dt><dd>${extra.publicInfo.business}</dd><dt>공식 외국어</dt><dd class="sub">공식 외국어 안내가 아직 없어요</dd></dl>`;
    const verify = extra.verification.map((r) => `<li><i class="mark ${r.result}">${RESULT_MARK[r.result]}</i><div><b>${r.source}</b><span>${r.detail}</span></div></li>`).join("");
    return `<div class="box"><h3>${isOfficial ? "Visit Seoul 공식 정보" : "상가정보·인허가 기준 정보"}</h3>${info}<div class="actions"><button class="btn btn-dark btn-small">지도 앱에서 열기</button><button class="btn btn-line btn-small">${isOfficial ? "공식 안내 페이지" : "영업 정보 다시 확인"}</button></div></div><div class="box"><h3>공공데이터 교차 확인</h3><ul class="verify">${verify}</ul></div>`;
  }

  // ── F-08 지금 이곳 ──
  function now(place, state) {
    const crowdPlace = crowdPlaceOf(place);
    const level = crowdPlace.crowdNow;
    const tiles = [
      ["혼잡도", `<span class="crowd crowd-${level}">${MOCK.crowdLevels[level - 1]}</span>`, `${crowdPlace.crowdArea} 주변`, "서울시 실시간 도시데이터"],
      ["날씨", PUBLIC.sharedLive.weather.value, PUBLIC.sharedLive.weather.note, PUBLIC.sharedLive.weather.source],
      ["대기질", PUBLIC.sharedLive.air.value, PUBLIC.sharedLive.air.note, PUBLIC.sharedLive.air.source],
      ["주변 행사", place.extra.eventsNearby, "걸어서 15분 안", "서울시 문화행사"],
    ].map(([label, value, note, source]) => `<div class="tile"><span>${label}</span><strong>${value}</strong><p>${note}</p><small>${source}, ${MOCK.crowdUpdatedAt}</small></div>`).join("");
    const bars = crowdPlace.crowdByHour.map((l, i) => {
      const hour = MOCK.crowdHours[i];
      return `<div class="${hour === crowdPlace.bestHour ? "best" : ""}" title="${hour}시 ${MOCK.crowdLevels[l - 1]}"><i class="lv-${l}" style="height:${l * 36}px"></i><span>${hour}시</span></div>`;
    }).join("");
    const tip = state.conditions.has("avoidCrowd") ? "붐비는 곳 피하기를 골라서 이 시간을 먼저 알려 드려요." : "시간대별 예상 혼잡도예요.";
    return section("now", "지금 가도 괜찮을까요", `오늘 ${MOCK.crowdUpdatedAt} 기준`,
      `<div class="now-grid"><div class="tiles">${tiles}</div><div class="box"><p class="best-text">덜 붐비는 시간: ${crowdPlace.bestLabel}</p><p class="sub">${tip}</p><div class="hours" role="img" aria-label="시간대별 예상 혼잡도">${bars}</div></div></div>`);
  }

  // ── F-07 근처: 탭 대신 종류별로 한 줄씩 ──
  function aroundScore(item, place, state) {
    let score = tasteHits(item.tags, state).length * 10 - item.walk[place.id] * 0.3;
    if (state.conditions.has("budget") && item.budget) score += 8;
    if (state.conditions.has("indoor") && item.indoor) score += 6;
    if (state.conditions.has("accessible") && !item.accessible) score -= 15;
    return score;
  }
  function aroundItems(place, state, kind) {
    const sorters = {
      taste: (a, b) => aroundScore(b, place, state) - aroundScore(a, place, state),
      near: (a, b) => a.walk[place.id] - b.walk[place.id],
      shorts: (a, b) => b.shorts - a.shorts,
    };
    return PUBLIC.nearby.filter((i) => i.kind === kind && i.walk[place.id] !== undefined).sort(sorters[state.sort]);
  }
  const walkText = (item, place) => (item.walk[place.id] === 0 ? "바로 여기" : `걸어서 ${item.walk[place.id]}분`);
  const openText = (item) => {
    if (item.status === "later") return `<span class="open later">${item.opensAt} 영업 시작</span>`;
    if (item.status === "closed") return '<span class="open closed">오늘 영업 종료</span>';
    return '<span class="open">영업 중</span>';
  };
  function itemTags(item, state) {
    const tags = tasteHits(item.tags, state).map((h) => `<span class="tag tag-taste">${h.label} 취향</span>`);
    if (item.budget) tags.push('<span class="tag good">착한가격업소</span>');
    if (item.source === "모범음식점") tags.push('<span class="tag good">모범음식점</span>');
    if (state.conditions.has("indoor") && item.indoor) tags.push('<span class="tag">실내</span>');
    if (state.conditions.has("accessible") && !item.accessible) tags.push('<span class="tag bad">휠체어 이동 어려움</span>');
    return `<div class="tags">${tags.join("")}<span class="tag">${item.source}</span></div>`;
  }
  const want = (item, state) => {
    const on = state.wanted.has(item.id);
    return `<button class="heart" data-want="${item.id}" aria-pressed="${on}" aria-label="가고 싶어요" title="${on ? "가고 싶어요 담음" : "가고 싶어요"}">${on ? "♥" : "♡"}</button>`;
  };
  const onMap = (item) => `<button class="on-map" data-locate="${item.id}">지도에서 보기</button>`;

  const NEARBY_CARDS = {
    spot: (item, place, state) => `<article class="spot" data-item="${item.id}"><div class="spot-art">${art(item.art)}<span class="walk">${walkText(item, place)}</span>${want(item, state)}</div><h4>${item.name}</h4><p class="meta">${item.category} <span class="shorts">외국인 쇼츠 ${item.shorts}편</span></p>${itemTags(item, state)}${onMap(item)}</article>`,
    food: (item, place, state) => `<article class="food" data-item="${item.id}"><div class="food-art">${art(item.art)}${want(item, state)}</div><div class="food-body"><h4>${item.name}</h4><p class="highlight">${item.highlight}</p><p class="meta">${openText(item)} ${item.category}, ${walkText(item, place)}</p><p class="meta shorts">외국인 쇼츠 ${item.shorts}편</p>${itemTags(item, state)}${onMap(item)}</div></article>`,
    event: (item, place, state) => `<article class="event" data-item="${item.id}"><div class="event-date">${art(item.art)}<b>${item.period}</b><span>${item.time}</span></div><div class="event-body"><span class="chip chip-white">${item.category}, ${item.fee}</span><h4>${item.name}</h4><p class="meta">${walkText(item, place)} <span class="shorts">외국인 쇼츠 ${item.shorts}편</span></p>${itemTags(item, state)}${onMap(item)}</div>${want(item, state)}</article>`,
  };
  const NEARBY_TITLES = { spot: "근처 가볼 만한 곳", food: "근처 맛집·카페", event: "그 지역 행사·문화" };

  function nearby(kind, place, state) {
    const items = aroundItems(place, state, kind);
    const sorts = SORTS.map(([id, label]) => `<button data-sort="${id}" aria-pressed="${id === state.sort}">${label}</button>`).join("");
    const body = items.length
      ? `<div class="${kind}s">${items.map((item) => NEARBY_CARDS[kind](item, place, state)).join("")}</div>`
      : '<p class="empty-note">이 장소 근처에서 찾은 곳이 없어요.</p>';
    return section(kind, `${NEARBY_TITLES[kind]} <em>${items.length}</em>`, `<div class="sorts">${sorts}</div>`, body);
  }

  // ── F-09 가는 방법 ──
  function transport(place) {
    const { subway, bus, bike, parking } = place.extra.transport;
    const card = (kind, name, walk, body, source) => `<div class="box ride"><h3>${kind}</h3><b>${name}</b><span class="sub">${walk}</span>${body}<small>${source}</small></div>`;
    const trains = `<ul class="arrivals">${subway.arrivals.map((a) => `<li><span>${a.dir}</span><b>${a.min}분 후</b></li>`).join("")}</ul>`;
    const buses = `<ul class="arrivals">${bus.arrivals.map((a) => `<li><span><em>${a.route}</em>${a.type}</span><b>${a.min}분 후</b></li>`).join("")}</ul>`;
    const bikes = `<p class="big"><strong>${bike.available}대</strong> 빌릴 수 있어요 <span class="sub">/ ${bike.total}대</span></p>`;
    const full = parking.available === 0;
    const park = `<p class="big ${full ? "full" : ""}"><strong>${full ? "지금 만차" : `${parking.available}면`}</strong>${full ? "" : " 남았어요"} <span class="sub">/ ${parking.total}면</span></p>`;
    return section("transport", "가는 방법", `실시간 도착·대여·주차, 오늘 ${MOCK.crowdUpdatedAt} 기준`,
      `<div class="rides">${card("지하철", `${subway.station} ${lineBadges(subway.lines)}`, subway.walk, trains, "서울시 지하철 실시간 도착정보")}${card("버스", bus.stop, bus.walk, buses, "서울시 버스 도착정보")}${card("따릉이", bike.station, bike.walk, bikes, "서울시 따릉이 대여소 정보")}${card("주차장", parking.name, `${parking.walk}, ${parking.fee}`, park, "서울시 주차장 정보")}</div>`);
  }

  // ── F-10 편의와 안전 ──
  function amenity(place, state) {
    const priority = state.conditions.has("accessible");
    const items = place.extra.amenities.map((a) => {
      const urgent = a.kind === "응급의료기관" || a.kind === "AED";
      const classes = [urgent ? "urgent" : "", priority && a.kind === "무장애 관광" ? "priority" : ""].join(" ");
      return `<li class="${classes}"><i class="level ${a.level}" title="${LEVEL_TEXT[a.level]}">${LEVEL_MARK[a.level]}</i><div><span class="kind">${a.kind}, ${LEVEL_TEXT[a.level]}</span><b>${a.value}</b><p>${a.detail}</p><small>${a.source}</small></div></li>`;
    }).join("");
    return section("amenity", "편의와 안전", priority ? '<span class="chip chip-taste">휠체어·유모차 조건 반영</span>' : "안전·의료 위치 정보는 참고용이에요",
      `<ul class="amenities">${items}</ul>`);
  }

  // ── F-11 프로그램 ──
  function program(place, state) {
    const all = PUBLIC.programs.filter((p) => p.placeId === place.id);
    const list = state.weekendOnly ? all.filter((p) => /\((토|일)\)/.test(p.next)) : all;
    const cards = list.map((p) => `<article class="program"><div class="program-art">${art(p.art)}<span class="tag">${p.language} 진행</span></div><div class="program-body"><h4>${p.title}</h4><strong>${p.price}</strong><p>다음 일정 ${p.next}</p><p>참여 ${p.joined}명, ${p.provider}</p></div></article>`).join("");
    const empty = all.length ? "이 날짜에 열리는 프로그램이 없어요." : "이 장소에 등록된 체험 프로그램이 아직 없어요.";
    const filter = [[false, "모든 날짜"], [true, "주말만"]].map(([v, label]) => `<button class="pill" data-weekend="${v}" aria-pressed="${state.weekendOnly === v}">${label}</button>`).join("");
    return section("program", "이 장소의 프로그램", `<div class="chips">${filter}</div>`,
      `${list.length ? `<div class="programs">${cards}</div>` : `<p class="empty-note">${empty}</p>`}<p class="source">서울 공공서비스예약, 서울도보해설관광, 국가유산청 문화유산 체험 기준</p>`);
  }

  // ── F-12 다른 쇼츠 ──
  function clips(place) {
    const list = PUBLIC.clips.filter((c) => c.placeId === place.id);
    const cards = list.map((c) => `<article class="clip">${scene(c.scene)}<div class="clip-top"><span>${c.language}</span><span class="appear">${c.at}에 등장</span></div><div class="clip-bottom"><b>${c.title}</b>${c.channel}, 조회수 ${c.views}</div></article>`).join("");
    return section("clips", "이 장소가 나온 다른 쇼츠", `SEOULIT이 모은 외국인 쇼츠 ${list.length}편`,
      list.length ? `<div class="clips">${cards}</div>` : '<p class="empty-note">아직 모은 쇼츠가 없어요.</p>');
  }

  const BUILDERS = {
    now,
    spot: (place, state) => nearby("spot", place, state),
    food: (place, state) => nearby("food", place, state),
    event: (place, state) => nearby("event", place, state),
    transport,
    amenity,
    program,
    clips,
  };
  /** 휠체어·유모차 조건이면 편의와 안전을 앞으로 */
  const orderFor = (state) =>
    state.conditions.has("accessible")
      ? ["amenity", "transport", "now", "spot", "food", "event", "program", "clips"]
      : ["now", "spot", "food", "event", "transport", "amenity", "program", "clips"];

  window.SECTIONS = { placeCard, head, aroundItems, walkText, orderFor, build: (key, place, state) => BUILDERS[key](place, state), labels: SECTION_LABELS };
})();
