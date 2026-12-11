/**
 * 운영자 화면 이동 관련: 사이드바 화면 종류, 주소(?view=)에서 화면 읽기
 * 순수 함수 파일 (다른 파일을 불러오지 않음)
 */

export type OperatorView = "trend" | "todo" | "areas" | "festivals" | "news" | "legacy";

const OPERATOR_VIEWS: readonly OperatorView[] = [
  "trend",
  "todo",
  "areas",
  "festivals",
  "news",
  "legacy",
];
const VIEW_QUERY_NAME = "view";
// 예전 리포트 링크(/admin?weekStart=yyyy-MM-dd)의 주 시작일 쿼리 이름
const LEGACY_REPORT_QUERY_NAME = "weekStart";

/** 주소 쿼리 > 화면: ?view= 가 있으면 그 화면(모르는 값은 할 일), ?weekStart= 만 있으면 기존 구역 */
export function readOperatorView(search: string): OperatorView {
  const queryParameters = new URLSearchParams(search);
  const requestedView = queryParameters.get(VIEW_QUERY_NAME);
  if (requestedView !== null) {
    return OPERATOR_VIEWS.find((view) => view === requestedView) ?? "todo";
  }
  return queryParameters.has(LEGACY_REPORT_QUERY_NAME) ? "legacy" : "todo";
}

/** 화면 > 주소 쿼리 (할 일은 쿼리 없음) */
export function toOperatorViewSearch(view: OperatorView): string {
  return view === "todo" ? "" : `?${VIEW_QUERY_NAME}=${view}`;
}

export interface OperatorMenuEntry {
  view: OperatorView;
  label: string;
}

const trendMenuEntry: OperatorMenuEntry = { view: "trend", label: "동향" };
const todoMenuEntry: OperatorMenuEntry = { view: "todo", label: "할 일" };
// 뜨는 지역·축제·행사는 뜨는 지역 값(방문율·지역 판정)을 받아 온 뒤에만 나타남 (축제는 지역 좌표를 씀)
const areasMenuEntry: OperatorMenuEntry = { view: "areas", label: "뜨는 지역" };
const festivalsMenuEntry: OperatorMenuEntry = {
  view: "festivals",
  label: "축제·행사",
};
// 비짓서울 새 소식은 데이터 서버에 도구가 있을 때만 나타남
const newsMenuEntry: OperatorMenuEntry = {
  view: "news",
  label: "비짓서울 새 소식",
};
const legacyMenuEntry: OperatorMenuEntry = { view: "legacy", label: "기존 구역" };

// 항상 열려 있는 메뉴
export const operatorMenuEntries: readonly OperatorMenuEntry[] = [
  trendMenuEntry,
  todoMenuEntry,
  legacyMenuEntry,
];

export interface MenuAvailability {
  isNewsAvailable: boolean;
  isAreasAvailable: boolean;
}

/** 지금 보여 줄 메뉴: 할 일 > 뜨는 지역 > 축제·행사 > 새 소식 > 기존 구역 (쓸 수 없는 것은 뺌) */
export function toVisibleMenuEntries({
  isNewsAvailable,
  isAreasAvailable,
}: MenuAvailability): readonly OperatorMenuEntry[] {
  return [
    trendMenuEntry,
    todoMenuEntry,
    ...(isAreasAvailable ? [areasMenuEntry, festivalsMenuEntry] : []),
    ...(isNewsAvailable ? [newsMenuEntry] : []),
    legacyMenuEntry,
  ];
}

/** 열려 있지 않은 화면 주소로 들어오면 할 일 화면 */
export function toAvailableOperatorView(
  view: OperatorView,
  availability: MenuAvailability,
): OperatorView {
  return toVisibleMenuEntries(availability).some((entry) => entry.view === view)
    ? view
    : "todo";
}

// 답: pending 아직 모름, available 쓸 수 있음, unavailable 쓸 수 없음 또는 불러오기 실패
export type ViewAvailability = "pending" | "available" | "unavailable";
export type NewsAvailability = ViewAvailability;

// newsLoading·areasLoading: 해당 화면 링크로 들어왔는데 답을 기다리는 중 (축제·행사는 뜨는 지역 답을 기다림)
export type ResolvedOperatorView =
  | OperatorView
  | "newsLoading"
  | "areasLoading";

/**
 * 요청한 화면 > 지금 그릴 화면
 * 새 소식·뜨는 지역·축제는 답을 기다리는 동안 할 일로 대신하지 않고 기다림 화면, 쓸 수 없다고 하면 할 일
 */
export function resolveOperatorView(
  requestedView: OperatorView,
  newsAvailability: ViewAvailability,
  areasAvailability: ViewAvailability = "unavailable",
): ResolvedOperatorView {
  if (requestedView === "news" && newsAvailability === "pending") {
    return "newsLoading";
  }
  if (
    (requestedView === "areas" || requestedView === "festivals") &&
    areasAvailability === "pending"
  ) {
    return "areasLoading";
  }
  return toAvailableOperatorView(requestedView, {
    isNewsAvailable: newsAvailability === "available",
    isAreasAvailable: areasAvailability === "available",
  });
}

export interface LegacySectionLink {
  // 기존 구역 화면의 구역 id (features/dashboard/dashboardNavigation.ts 의 sectionLinks 와 같은 값)
  sectionId: string;
  label: string;
}

// 사이드바 "기존 구역" 아래 글자 링크: 기존 구역 화면을 열고 그 구역으로 이동
export const legacySectionLinks: readonly LegacySectionLink[] = [
  { sectionId: "places", label: "인기 장소 순위" },
  { sectionId: "themes", label: "주제와 음식" },
  { sectionId: "cost", label: "처리 비용" },
  { sectionId: "saved", label: "하트" },
  { sectionId: "evaluation", label: "평가" },
  { sectionId: "engine", label: "엔진 상태" },
];
