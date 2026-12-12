/**
 * 모의 모드 전용 고정 응답: 재단 운영자 화면 (할 일, 뜨는 지역, AI 브리핑, 관련 비짓서울 콘텐츠)
 * 장소 목록 하나에서 할 일과 지역을 함께 만들어 두 화면의 숫자가 서로 맞음. 모든 숫자는 예시
 */
import { mockContentInsights } from "./mockContentInsightsFixture";
import { toKoreanLanguageName } from "@/core/languageLabels";
import type {
  AreaPlace,
  OperatorAreas,
  OperatorBriefing,
  OperatorTodos,
  RelatedContent,
  TodoItem,
  TodoVideo,
  TrendArea,
} from "../seoulitOperatorApiTypes";

type TodoListKind = "newContent" | "verify" | "translate" | "outdated";

interface MockPlace {
  placeKey: string;
  displayName: string;
  category: string;
  areaName: string;
  // 언어 코드 > 영상 수
  videoCountByLanguage: Record<string, number>;
  viewCount: number;
  // 가장 최근 영상 게시일 (yyyy-MM-dd)
  latestPublishedOn: string;
  listKind: TodoListKind | null;
  missingLanguages?: string[];
  lastUpdatedOn?: string;
  // true 면 영상 조회수를 하나도 받지 못한 장소 (조회수 합 0 이지만 실제 0 과 다름)
  hasUnknownViews?: boolean;
}

const MOCK_CHANNELS: Record<string, string[]> = {
  en: ["tartsandtrains", "Mina in Seoul", "seoul.vibes"],
  ja: ["たびねこ韓国", "小雨の旅", "ソウル散歩"],
  zh: ["首尔探店", "韩国日常"],
  ms: ["Jalan Seoul"],
  ru: ["Сеул гид"],
};
const MOCK_TITLES: Record<string, (name: string) => string> = {
  en: (name) => `${name} in Seoul — worth the wait?`,
  ja: (name) => `${name}を食べ歩き｜ソウル旅行`,
  zh: (name) => `${name} 首尔必去探店`,
  ms: (name) => `${name} di Seoul`,
  ru: (name) => `${name}: Сеул`,
};
const MILLISECONDS_PER_DAY = 86_400_000;

// 장소 12 + 확인 4 + 번역 6 + 오래됨 4 + 정상 등록 4
const MOCK_PLACES: MockPlace[] = [
  { placeKey: "n1", displayName: "감꽃당", category: "카페", areaName: "익선동", videoCountByLanguage: { en: 4, ja: 4, zh: 1 }, viewCount: 0, latestPublishedOn: "2026-12-10", listKind: "newContent", hasUnknownViews: true },
  // 관광 안내 대상인지 이 값만으로는 알 수 없는 곳 (영상 1개, 조회수만 큼)
  { placeKey: "n0", displayName: "서울대학교 의과대학", category: "명소", areaName: "혜화", videoCountByLanguage: { ko: 1 }, viewCount: 701442, latestPublishedOn: "2026-12-06", listKind: "newContent" },
  { placeKey: "n2", displayName: "달빛 소금빵 연구소", category: "카페", areaName: "성수동", videoCountByLanguage: { en: 4, ja: 3 }, viewCount: 980000, latestPublishedOn: "2026-12-11", listKind: "newContent" },
  { placeKey: "n3", displayName: "망원 시장 호떡", category: "길거리 음식", areaName: "망원동", videoCountByLanguage: { ja: 4, en: 2 }, viewCount: 660000, latestPublishedOn: "2026-12-09", listKind: "newContent" },
  { placeKey: "n4", displayName: "연남 책방 골목", category: "상점", areaName: "연남동", videoCountByLanguage: { ja: 3, en: 2 }, viewCount: 410000, latestPublishedOn: "2026-12-08", listKind: "newContent" },
  { placeKey: "n5", displayName: "한강 야시장 호떡", category: "길거리 음식", areaName: "여의도", videoCountByLanguage: { en: 2, ja: 2 }, viewCount: 330000, latestPublishedOn: "2026-12-07", listKind: "newContent" },
  { placeKey: "n6", displayName: "성수 수제화 거리", category: "상점", areaName: "성수동", videoCountByLanguage: { en: 3, zh: 1 }, viewCount: 290000, latestPublishedOn: "2026-12-05", listKind: "newContent" },
  { placeKey: "n7", displayName: "이태원 앤틱가구거리", category: "상점", areaName: "이태원", videoCountByLanguage: { en: 4 }, viewCount: 270000, latestPublishedOn: "2026-12-02", listKind: "newContent" },
  { placeKey: "n8", displayName: "익선동 두부 디저트", category: "카페", areaName: "익선동", videoCountByLanguage: { ja: 2, en: 1 }, viewCount: 180000, latestPublishedOn: "2026-12-06", listKind: "newContent" },
  { placeKey: "n9", displayName: "망원 한강 푸드트럭", category: "길거리 음식", areaName: "망원동", videoCountByLanguage: { ja: 2, en: 1 }, viewCount: 150000, latestPublishedOn: "2026-12-04", listKind: "newContent" },
  { placeKey: "n10", displayName: "잠실 새내 포차골목", category: "음식점", areaName: "잠실", videoCountByLanguage: { en: 2, ms: 1 }, viewCount: 120000, latestPublishedOn: "2026-11-29", listKind: "newContent" },
  { placeKey: "n11", displayName: "여의도 한강 라면 편의점", category: "길거리 음식", areaName: "여의도", videoCountByLanguage: { en: 3 }, viewCount: 110000, latestPublishedOn: "2026-12-03", listKind: "newContent" },
  { placeKey: "n12", displayName: "연남 수제 도넛집", category: "카페", areaName: "연남동", videoCountByLanguage: { zh: 2, ja: 1 }, viewCount: 94000, latestPublishedOn: "2026-11-25", listKind: "newContent" },
  { placeKey: "v1", displayName: "소금 호떡 할머니", category: "길거리 음식", areaName: "망원동", videoCountByLanguage: { ja: 3 }, viewCount: 220000, latestPublishedOn: "2026-12-04", listKind: "verify" },
  { placeKey: "v2", displayName: "Han River Ramyeon Spot", category: "음식점", areaName: "여의도", videoCountByLanguage: { en: 3 }, viewCount: 170000, latestPublishedOn: "2026-11-30", listKind: "verify" },
  { placeKey: "v3", displayName: "Seoul Sunset Rooftop", category: "카페", areaName: "성수동", videoCountByLanguage: { en: 2 }, viewCount: 81000, latestPublishedOn: "2026-11-27", listKind: "verify" },
  { placeKey: "v4", displayName: "연희동 작은 베이커리", category: "카페", areaName: "연남동", videoCountByLanguage: { zh: 1, ja: 1 }, viewCount: 56000, latestPublishedOn: "2026-11-21", listKind: "verify" },
  { placeKey: "t1", displayName: "명동교자", category: "음식점", areaName: "명동", videoCountByLanguage: { en: 3, zh: 2 }, viewCount: 540000, latestPublishedOn: "2026-12-10", listKind: "translate", missingLanguages: ["zh-CN", "zh-TW"], lastUpdatedOn: "2026-10-01" },
  { placeKey: "t2", displayName: "성수 연방", category: "상점", areaName: "성수동", videoCountByLanguage: { en: 3, zh: 2 }, viewCount: 470000, latestPublishedOn: "2026-12-09", listKind: "translate", missingLanguages: ["ja", "zh-CN"], lastUpdatedOn: "2026-09-18" },
  { placeKey: "t3", displayName: "광장시장 순희네 빈대떡", category: "음식점", areaName: "종로", videoCountByLanguage: { ja: 4, en: 2 }, viewCount: 610000, latestPublishedOn: "2026-12-08", listKind: "translate", missingLanguages: ["ja"], lastUpdatedOn: "2026-08-30" },
  { placeKey: "t4", displayName: "북촌 한옥마을", category: "관광지", areaName: "북촌", videoCountByLanguage: { en: 5, ja: 2 }, viewCount: 720000, latestPublishedOn: "2026-12-03", listKind: "translate", missingLanguages: ["ru", "ms"], lastUpdatedOn: "2026-07-11" },
  { placeKey: "t5", displayName: "남대문시장", category: "상점", areaName: "회현", videoCountByLanguage: { ja: 3, en: 1 }, viewCount: 300000, latestPublishedOn: "2026-11-28", listKind: "translate", missingLanguages: ["ja", "zh-TW"], lastUpdatedOn: "2026-06-02" },
  { placeKey: "t6", displayName: "동대문 DDP", category: "관광지", areaName: "동대문", videoCountByLanguage: { en: 3, ms: 1 }, viewCount: 260000, latestPublishedOn: "2026-11-26", listKind: "translate", missingLanguages: ["ms", "ru"], lastUpdatedOn: "2026-05-20" },
  { placeKey: "o1", displayName: "청계천", category: "관광지", areaName: "종로", videoCountByLanguage: { en: 4, ja: 2 }, viewCount: 580000, latestPublishedOn: "2026-12-06", listKind: "outdated", lastUpdatedOn: "2024-11-02" },
  { placeKey: "o2", displayName: "서울로 7017", category: "관광지", areaName: "서울역", videoCountByLanguage: { en: 2, zh: 1 }, viewCount: 140000, latestPublishedOn: "2026-11-30", listKind: "outdated", lastUpdatedOn: "2024-06-21" },
  { placeKey: "o3", displayName: "동묘 벼룩시장", category: "상점", areaName: "동묘", videoCountByLanguage: { ja: 2, en: 1 }, viewCount: 110000, latestPublishedOn: "2026-11-24", listKind: "outdated", lastUpdatedOn: "2024-10-09" },
  { placeKey: "o4", displayName: "이태원 앤틱가구 상가", category: "상점", areaName: "이태원", videoCountByLanguage: { en: 2 }, viewCount: 98000, latestPublishedOn: "2026-11-20", listKind: "outdated", lastUpdatedOn: "2024-08-14" },
  // 아래 장소는 어느 할 일에도 없음 (비짓서울에 있고 언어판도 다 있음), 지역 화면에만 나옴
  { placeKey: "r1", displayName: "익선동 한옥거리", category: "관광지", areaName: "익선동", videoCountByLanguage: { en: 5, ja: 3 }, viewCount: 810000, latestPublishedOn: "2026-12-10", listKind: null },
  { placeKey: "r2", displayName: "홍대 걷고싶은거리", category: "관광지", areaName: "홍대", videoCountByLanguage: { en: 5, ja: 3 }, viewCount: 550000, latestPublishedOn: "2026-12-07", listKind: null },
  { placeKey: "r3", displayName: "명동 길거리 음식", category: "길거리 음식", areaName: "명동", videoCountByLanguage: { en: 6, ja: 3 }, viewCount: 880000, latestPublishedOn: "2026-12-09", listKind: null },
  { placeKey: "r4", displayName: "대림창고", category: "카페", areaName: "성수동", videoCountByLanguage: { en: 6 }, viewCount: 340000, latestPublishedOn: "2026-12-01", listKind: null },
];

const OLD_THRESHOLD_NOTE = "비짓서울 마지막 수정이 1년 넘음";

/** 장소 > 영상 목록 (최근 영상부터 4일 간격, 언어별 제목) */
function createMockVideos(place: MockPlace): TodoVideo[] {
  const latestTime = new Date(`${place.latestPublishedOn}T00:00:00Z`).getTime();
  const languageEntries = Object.entries(place.videoCountByLanguage);
  const videos: TodoVideo[] = [];
  let videoIndex = 0;
  for (const [language, videoCount] of languageEntries) {
    for (let order = 0; order < videoCount; order++) {
      const channels = MOCK_CHANNELS[language] ?? MOCK_CHANNELS.en;
      videos.push({
        title: (MOCK_TITLES[language] ?? MOCK_TITLES.en)(place.displayName),
        url: "https://www.youtube.com/shorts/mock",
        channelTitle: channels[order % channels.length],
        viewCount: place.hasUnknownViews
          ? null
          : Math.round((place.viewCount / place.videoCountByLanguage[language]) * (1 - order * 0.15) / languageEntries.length),
        language,
        publishedOn: new Date(latestTime - videoIndex * 4 * MILLISECONDS_PER_DAY).toISOString().slice(0, 10),
        evidence: `${place.displayName} 앞 대기줄, 간판이 보임`,
      });
      videoIndex += 1;
    }
  }
  return videos.sort((first, second) => second.publishedOn.localeCompare(first.publishedOn));
}

function createWhyText(place: MockPlace, videoCount: number): string {
  switch (place.listKind) {
    case "newContent":
      return `영상 ${videoCount}개에 나왔고 음식점 인허가·지도로 실제로 있는 곳으로 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.`;
    case "verify":
      return `영상 ${videoCount}개에 나오지만 인허가·지도 어디에서도 이름을 찾지 못했습니다. 영상마다 표기가 다를 수 있습니다.`;
    case "translate":
      return `영상 ${Object.values(place.videoCountByLanguage).reduce((total, count) => total + count, 0)}개에 나온 곳인데 비짓서울에 ${(place.missingLanguages ?? []).map(toKoreanLanguageName).join(", ")}판이 없습니다.`;
    case "outdated":
      return `${OLD_THRESHOLD_NOTE} (마지막 수정 ${place.lastUpdatedOn}).`;
    default:
      return "";
  }
}

function toTodoItem(place: MockPlace): TodoItem {
  const videos = createMockVideos(place);
  const isRegistered = place.listKind === "translate" || place.listKind === "outdated";
  return {
    placeKey: place.placeKey,
    displayName: place.displayName,
    names: [place.displayName],
    category: place.category,
    areaHint: place.areaName,
    viewCount: place.viewCount,
    videoCount: videos.length,
    videoCountByLanguage: place.videoCountByLanguage,
    why: createWhyText(place, videos.length),
    missingLanguages: place.missingLanguages ?? [],
    lastUpdatedOn: place.lastUpdatedOn ?? null,
    visitSeoulUrl: isRegistered ? "https://english.visitseoul.net/" : null,
    isRegistered,
    videos,
  };
}

function pickTodoItems(listKind: TodoListKind): TodoItem[] {
  return MOCK_PLACES.filter((place) => place.listKind === listKind).map(toTodoItem);
}

export const mockOperatorTodos: OperatorTodos = {
  periodStart: "2026-09-12",
  periodEnd: "2026-12-12",
  totalVideoCount: 214,
  isVisitSeoulCheckAvailable: true,
  uncheckedPlaceCount: 6,
  newContent: pickTodoItems("newContent"),
  verify: pickTodoItems("verify"),
  translate: pickTodoItems("translate"),
  outdated: pickTodoItems("outdated"),
  contentInsights: mockContentInsights,
};

interface MockAreaSource {
  name: string;
  latitude: number;
  longitude: number;
  // 최근 8주 주별 영상 수 (오래된 주부터)
  weeklyVideoCounts: number[];
  // 분류 순서: 카페, 음식점, 길거리 음식, 상점, 관광지
  categoryCounts: [number, number, number, number, number];
}

const MOCK_CATEGORY_NAMES = ["카페", "음식점", "길거리 음식", "상점", "관광지"];
// 서버 급상승 기준과 같음: 이전 4주 최소치, 최근 4주 최소치, 배수, 최근 4주 중 영상 있는 주 수 (이전 4주 0 은 "새로 등장"이라 급상승 아님)
const MOCK_RISING_MINIMUM_VIDEO_COUNT = 3;
const MOCK_RISING_MINIMUM_RECENT_VIDEO_COUNT = 6;
const MOCK_RISING_MINIMUM_RECENT_ACTIVE_WEEK_COUNT = 2;
const MOCK_RISING_MULTIPLE = 2;

const MOCK_AREA_SOURCES: MockAreaSource[] = [
  { name: "성수동", latitude: 37.5446, longitude: 127.0557, weeklyVideoCounts: [2, 3, 3, 4, 5, 6, 8, 10], categoryCounts: [16, 9, 3, 8, 5] },
  { name: "홍대", latitude: 37.5563, longitude: 126.9236, weeklyVideoCounts: [3, 3, 3, 3, 3, 3, 3, 3], categoryCounts: [6, 7, 2, 6, 3] },
  { name: "연남동", latitude: 37.5622, longitude: 126.9254, weeklyVideoCounts: [1, 2, 2, 2, 2, 3, 3, 4], categoryCounts: [8, 4, 0, 5, 2] },
  { name: "망원동", latitude: 37.556, longitude: 126.9014, weeklyVideoCounts: [0, 1, 1, 1, 2, 2, 3, 4], categoryCounts: [3, 2, 6, 2, 1] },
  { name: "익선동", latitude: 37.5742, longitude: 126.9887, weeklyVideoCounts: [1, 2, 2, 3, 3, 3, 5, 5], categoryCounts: [11, 5, 1, 2, 5] },
  { name: "명동", latitude: 37.5636, longitude: 126.9827, weeklyVideoCounts: [3, 3, 3, 3, 3, 3, 2, 2], categoryCounts: [2, 6, 9, 4, 1] },
  { name: "이태원", latitude: 37.5345, longitude: 126.9946, weeklyVideoCounts: [2, 2, 2, 2, 2, 2, 2, 2], categoryCounts: [3, 8, 1, 2, 2] },
  { name: "여의도", latitude: 37.5219, longitude: 126.9245, weeklyVideoCounts: [0, 0, 1, 1, 1, 1, 2, 2], categoryCounts: [1, 1, 4, 0, 2] },
  { name: "잠실", latitude: 37.5133, longitude: 127.1002, weeklyVideoCounts: [1, 1, 1, 1, 1, 1, 1, 1], categoryCounts: [1, 1, 0, 2, 4] },
  // 이전 4주가 모두 0 (최근에 수집을 시작한 곳): 급상승이 아니라 새로 등장
  { name: "종로", latitude: 37.5704, longitude: 126.9921, weeklyVideoCounts: [0, 0, 0, 0, 2, 4, 5, 7], categoryCounts: [2, 6, 3, 2, 5] },
  { name: "북촌", latitude: 37.5826, longitude: 126.983, weeklyVideoCounts: [0, 0, 0, 0, 1, 1, 2, 1], categoryCounts: [1, 0, 0, 0, 4] },
];

function sumNumbers(numbers: number[]): number {
  return numbers.reduce((total, current) => total + current, 0);
}

// 장소가 많은 지역의 "더 보기" 확인용: 할 일이 없는 장소를 덧붙임 (1곳은 카드 폭보다 긴 이름)
const MOCK_CROWDED_AREA_NAME = "성수동";
const MOCK_LONG_PLACE_NAME_INDEX = 12;
const MOCK_LONG_PLACE_NAME = "Seongsu Flagship Store & Cafe Rooftop Garden Exhibition Hall 성수 플래그십 스토어 카페 옥상 정원 전시관";
const MOCK_CROWDED_AREA_PLACES: AreaPlace[] = Array.from({ length: 37 }, (_, index) => ({
  placeKey: `mock-crowded-${index + 1}`,
  displayName: index === MOCK_LONG_PLACE_NAME_INDEX ? MOCK_LONG_PLACE_NAME : `성수 편집숍 ${index + 1}호점`,
  category: "상점",
  videoCount: 1,
  viewCount: 1800 - index * 50,
}));

function toAreaPlace(place: MockPlace): AreaPlace {
  return {
    placeKey: place.placeKey,
    displayName: place.displayName,
    category: place.category,
    videoCount: sumNumbers(Object.values(place.videoCountByLanguage)),
    viewCount: place.viewCount,
  };
}

function toTrendArea(source: MockAreaSource): TrendArea {
  const recentVideoCount = sumNumbers(source.weeklyVideoCounts.slice(4));
  const previousVideoCount = sumNumbers(source.weeklyVideoCounts.slice(0, 4));
  const videoCount = recentVideoCount + previousVideoCount;
  const multiple = Math.round((recentVideoCount / Math.max(previousVideoCount, 1)) * 10) / 10;
  const recentActiveWeekCount = source.weeklyVideoCounts.slice(4).filter((weeklyCount) => weeklyCount > 0).length;
  const places = MOCK_PLACES.filter((place) => place.areaName === source.name)
    .map(toAreaPlace)
    .concat(source.name === MOCK_CROWDED_AREA_NAME ? MOCK_CROWDED_AREA_PLACES : [])
    .sort((first, second) => second.videoCount - first.videoCount);
  return {
    name: source.name,
    latitude: source.latitude,
    longitude: source.longitude,
    videoCount,
    weeklyVideoCounts: source.weeklyVideoCounts,
    recentVideoCount,
    previousVideoCount,
    multiple,
    isRising:
      previousVideoCount >= MOCK_RISING_MINIMUM_VIDEO_COUNT &&
      recentVideoCount >= MOCK_RISING_MINIMUM_RECENT_VIDEO_COUNT &&
      recentVideoCount >= previousVideoCount * MOCK_RISING_MULTIPLE &&
      recentActiveWeekCount >= MOCK_RISING_MINIMUM_RECENT_ACTIVE_WEEK_COUNT,
    categoryVideoCounts: Object.fromEntries(
      MOCK_CATEGORY_NAMES.map((categoryName, index) => [categoryName, source.categoryCounts[index]]),
    ),
    places,
    aiEstimatedPlaceCount: 0,
    placeKeys: places.map((place) => place.placeKey),
  };
}

export const mockOperatorAreas: OperatorAreas = {
  isAvailable: true,
  totalVideoCount: 214,
  minimumVideoCount: MOCK_RISING_MINIMUM_VIDEO_COUNT,
  risingMultiple: MOCK_RISING_MULTIPLE,
  pendingPlaceCount: 0,
  aiEstimatedPlaceCount: 0,
  areas: MOCK_AREA_SOURCES.map(toTrendArea),
  outsideAreas: [
    { name: "서촌", videoCount: 3, placeKeys: [] },
    { name: "연희동", videoCount: 2, placeKeys: [] },
  ],
};

export const mockOperatorBriefing: OperatorBriefing = {
  isAvailable: true,
  generatedAt: "2026-12-12T11:11:00+09:00",
  summary: "서울숲 영상이 가장 많이 나왔고, 확인 필요 82건부터 먼저 채워야 합니다.",
  sections: [
    { topic: "POPULAR_PLACE", sentences: ["서울숲은 영상 7개, 조회수 6,812회로 가장 많이 나왔고 비짓서울 보완 할 일은 없습니다.", "북촌한옥마을은 영상 6개, 조회수 4,465회이며 말레이어 번역판을 보강해야 합니다."] },
    { topic: "TRENDING_AREA", sentences: ["인사동/삼청동/익선동은 이전 4주에는 영상이 없었는데 최근 4주에 3개 나왔습니다.", "코엑스몰은 이전 4주에는 없었는데 최근 4주에 영상이 3개 나왔습니다."] },
    { topic: "VIDEO_LANGUAGE", sentences: ["중국어 영상이 6개로 가장 많고, 일본어와 한국어가 각각 5개로 뒤를 잇습니다."] },
    { topic: "VISIT_SEOUL_GAP", sentences: ["확인 필요 82건, 새로 만들 콘텐츠 40건이 있어 실제 확인과 신규 콘텐츠 기획을 먼저 해야 합니다.", "북촌한옥마을은 말레이어 번역판이 빠져 있어 번역 보강이 필요합니다."] },
  ],
};

/** 장소 이름 > 비슷한 비짓서울 콘텐츠 (감꽃당만 후보가 있음) */
export function resolveMockRelatedContent(name: string): RelatedContent {
  if (name.includes("감꽃당")) {
    return {
      status: "ok",
      items: [
        { id: "mock-1", title: "익선동 한옥거리", relation: "related", reason: "이 가게가 익선동 한옥거리 안에 있습니다.", url: null },
      ],
    };
  }
  return { status: "notFound", items: [] };
}
