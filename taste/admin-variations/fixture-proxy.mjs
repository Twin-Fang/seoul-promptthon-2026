// 관리자 화면 작업용 예시 응답 서버
// 운영자 API(할 일, 관련 콘텐츠, 새 소식, 뜨는 지역, 축제)를 data.js의 예시 데이터로 답하고,
// 나머지 요청은 실제 백엔드(127.0.0.1:8080)로 넘긴다.
//
// 사용: node taste/admin-variations/fixture-proxy.mjs   (8081번 포트)
//       BACKEND_ORIGIN=http://localhost:8081 npm run dev    (frontend 폴더)
import http from "node:http";
import fs from "node:fs";
import vm from "node:vm";

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL("./data.js", import.meta.url), "utf8"), context);
const data = context.window.DATA;

const languageCode = { 영어: "en", 일본어: "ja", 중국어: "zh" };
const toVideos = (videos = []) =>
  videos.map((video) => ({
    title: video.title,
    url: null,
    channelTitle: video.channel,
    viewCount: video.views,
    language: languageCode[video.lang] ?? null,
    publishedOn: video.publishedOn,
    evidence: "예시 데이터",
  }));
const toLanguageCounts = (counts = {}) =>
  Object.fromEntries(Object.entries(counts).map(([label, count]) => [languageCode[label] ?? "unknown", count]));

const item = (source, extra = {}) => ({
  placeKey: `name:${source.id}`,
  displayName: source.name,
  names: [source.name],
  category: source.category ?? null,
  areaHint: source.area ?? null,
  viewCount: source.views,
  videoCount: source.videoCount,
  videoCountByLanguage: toLanguageCounts(source.videoLanguages),
  why: source.why,
  missingLanguages: source.missing ?? [],
  lastUpdatedOn: source.lastUpdatedOn ?? null,
  visitSeoulUrl: null,
  isRegistered: Boolean(source.registered),
  videos: toVideos(source.videos),
  ...extra,
});

const categoryCode = { 카페: "restaurant", 음식점: "restaurant", 관광지: "attraction" };
const todos = {
  periodStart: "2026-09-12",
  periodEnd: "2026-12-12",
  totalVideoCount: data.totalVideos,
  isVisitSeoulCheckAvailable: true,
  uncheckedPlaceCount: 0,
  newContent: data.newContent.map((source) => item({ ...source, category: categoryCode[source.category] })),
  verify: data.verify.map((source) => item(source)),
  translate: data.translate.map((source) => item(source)),
  outdated: data.outdated.map((source) => item(source, { visitSeoulUrl: "https://english.visitseoul.net" })),
};

const related = Object.fromEntries(
  data.newContent.map((source) => [
    source.name,
    {
      status: source.related.length ? "ok" : "notFound",
      items: source.related.map((entry, index) => ({
        id: `fixture-${index}`,
        title: entry.title,
        relation: entry.relation,
        reason: entry.reason,
        url: null,
      })),
    },
  ]),
);

const typeCode = { 등록: "PUBLISH", 수정: "UPDATE", 삭제: "UNPUBLISH" };
const updates = {
  isAvailable: true,
  page: 1,
  pageSize: 20,
  hasNext: false,
  totalCount: data.news.length,
  updates: data.news.map((news, index) => ({
    cid: `FIXTURE${index}`,
    type: typeCode[news.type],
    occurredAt: `2026-12-${news.at.slice(0, 2) === "12" ? "12" : "11"}T${news.at.slice(-5)}:00+09:00`,
    title: news.title,
    url: null,
  })),
};

// 지역별 할 일은 항목의 동네 이름(area)이 지역 이름과 같은 것으로 연결한다
const allItems = [...todos.newContent, ...todos.verify, ...todos.translate, ...todos.outdated];
const areas = {
  isAvailable: true,
  source: data.risingRule.source,
  sourceUrl: "https://www.sto.or.kr/survey/16119_/16119",
  sampleSize: 6067,
  totalVideoCount: data.totalVideos,
  minimumVideoCount: data.risingRule.minimumVideos,
  risingMultiple: data.risingRule.multiple,
  pendingPlaceCount: 0,
  aiEstimatedPlaceCount: 2,
  areas: data.areas
    .map((area) => ({
      name: area.name,
      latitude: area.latitude,
      longitude: area.longitude,
      visitRate: area.visitRate,
      videoCount: area.videos,
      shortsRate: area.shortsRate,
      multiple: Math.round((area.shortsRate / area.visitRate) * 10) / 10,
      isRising: area.isRising,
      aiEstimatedPlaceCount: 0,
      placeKeys: allItems.filter((todoItem) => todoItem.areaHint === area.name).map((todoItem) => todoItem.placeKey),
    }))
    .sort((a, b) => Number(b.isRising) - Number(a.isRising) || b.multiple - a.multiple || b.videoCount - a.videoCount),
  outsideAreas: data.outsideAreas.map((area) => ({ name: area.name, videoCount: area.videos, placeKeys: [] })),
};

const sourceCode = { 비짓서울: "visitSeoul", "서울시 문화행사": "seoulCulturalEvent" };
const festivalsAll = data.festivals.map((festival, index) => ({
  source: sourceCode[festival.source],
  id: `F${index}`,
  title: festival.title,
  startsOn: festival.startsOn,
  endsOn: festival.endsOn,
  distanceMeters: festival.distanceMeters,
  url: null,
  imageUrl: null,
  areaName: festival.area,
}));
const festivalResponse = (query) => {
  const areaName = query.get("areaName");
  const source = query.get("source");
  const filtered = festivalsAll
    .filter((festival) => !areaName || festival.areaName === areaName)
    .filter((festival) => !source || festival.source === source)
    .map(({ areaName: _unused, ...festival }) => festival);
  return {
    isAvailable: true,
    requiresArea: false,
    areaNames: data.areas.map((area) => area.name),
    page: 1,
    hasNext: false,
    totalCount: filtered.length,
    festivals: filtered,
  };
};

const send = (response, body) => {
  response.writeHead(200, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

http
  .createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname === "/api/admin/operator/todos") return send(response, todos);
    if (url.pathname === "/api/admin/operator/updates") return send(response, updates);
    if (url.pathname === "/api/admin/operator/areas") return send(response, areas);
    // claude -p(Haiku 5.5)로 briefing-prompt.txt 를 돌려 만든 시안용 브리핑
    if (url.pathname === "/api/admin/operator/briefing")
      return send(response, JSON.parse(fs.readFileSync(new URL("./briefing.fixture.json", import.meta.url), "utf8")));
    if (url.pathname === "/api/admin/operator/festivals") return send(response, festivalResponse(url.searchParams));
    if (url.pathname === "/api/admin/operator/related") {
      return send(response, related[url.searchParams.get("name")] ?? { status: "notFound", items: [] });
    }
    const upstream = http.request(
      { host: "127.0.0.1", port: 8080, path: request.url, method: request.method, headers: request.headers },
      (upstreamResponse) => {
        response.writeHead(upstreamResponse.statusCode, upstreamResponse.headers);
        upstreamResponse.pipe(response);
      },
    );
    upstream.on("error", () => {
      response.writeHead(502);
      response.end();
    });
    request.pipe(upstream);
  })
  .listen(8081, "127.0.0.1");
