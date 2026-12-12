/**
 * Spring API 요청·응답 형태: 재단 운영자 화면 (/api/admin/operator/**)
 * 데이터 서버의 값은 저장하지 않고 그대로 보여 주기만 함
 */

/** 장소가 나온 영상 1개 (조회수·언어를 모르면 null, publishedOn은 yyyy-MM-dd) */
export interface TodoVideo {
  title: string | null;
  url: string | null;
  channelTitle: string | null;
  viewCount: number | null;
  language: string | null;
  publishedOn: string;
  evidence: string | null;
}

/**
 * 할 일 1건
 * missingLanguages: 비짓서울에 없는 언어 코드, lastUpdatedOn·visitSeoulUrl: 비짓서울에서 찾은 곳만 값이 있음
 */
export interface TodoItem {
  placeKey: string;
  displayName: string;
  names: string[];
  category: string | null;
  areaHint: string | null;
  viewCount: number;
  videoCount: number;
  videoCountByLanguage: Record<string, number>;
  why: string;
  missingLanguages: string[];
  lastUpdatedOn: string | null;
  visitSeoulUrl: string | null;
  isRegistered: boolean;
  videos: TodoVideo[];
}

/** 장소 1곳의 몫 조회수: 영상 조회수 ÷ 그 영상에 나온 장소 수를 영상마다 더한 값 (점그래프 한 점) */
export interface PlaceViewShare {
  placeKey: string;
  displayName: string;
  viewShare: number;
  videoCount: number;
  languageCount: number;
  isRegistered: boolean;
}

/** 원그래프 조각: code 는 언어 코드(en, ja, zh, other) 또는 장소 상태, ratio 는 0~1 */
export interface RatioSlice {
  code: string;
  count: number;
  ratio: number;
}

// 장소 상태 코드: 비짓서울 정상 / 번역 필요 / 미등록 / 검증 필요
export type PlaceStatusCode = "CONFIRMED" | "NEEDS_TRANSLATION" | "NOT_REGISTERED" | "NEEDS_VERIFICATION";

/** 콘텐츠 분석 그래프용 계산 결과 (최근 3개월, 서버가 계산) */
export interface ContentInsights {
  topViewedPlaces: PlaceViewShare[];
  languageRatios: RatioSlice[];
  placeStatusRatios: RatioSlice[];
}

/** 할 일 4목록. uncheckedPlaceCount: 확인하지 못해 어느 목록에도 넣지 않은 장소 수 */
export interface OperatorTodos {
  periodStart: string;
  periodEnd: string;
  totalVideoCount: number;
  isVisitSeoulCheckAvailable: boolean;
  uncheckedPlaceCount: number;
  newContent: TodoItem[];
  verify: TodoItem[];
  translate: TodoItem[];
  outdated: TodoItem[];
  contentInsights: ContentInsights;
}

// ok 찾음, notFound 없음, pending 아직 찾는 중, unavailable 지금 조회할 수 없음
export type RelatedContentStatus =
  "ok" | "notFound" | "pending" | "unavailable";

/** 같거나 관련 있다고 판정된 비짓서울 콘텐츠 1건 (relation: same 같음, 그 밖은 관련) */
export interface RelatedItem {
  id: string;
  title: string;
  relation: string;
  reason: string;
  url: string | null;
}

export interface RelatedContent {
  status: RelatedContentStatus;
  items: RelatedItem[];
}

/** 비짓서울 새 소식 1건 (type: PUBLISH 등록, UPDATE 수정, UNPUBLISH 삭제, occurredAt은 ISO 시각) */
export interface VisitSeoulUpdate {
  cid: string;
  type: string;
  occurredAt: string;
  title: string | null;
  url: string | null;
}

/** 비짓서울 새 소식 한 쪽, 최신순. isAvailable이 false면 데이터 서버에서 받지 못한 것 (목록은 비어 있음) */
export interface OperatorUpdates {
  isAvailable: boolean;
  page: number;
  pageSize: number;
  hasNext: boolean;
  totalCount: number;
  updates: VisitSeoulUpdate[];
}

/** 지역에 나온 장소 1곳 (영상 많은 순, placeKey는 할 일 항목과 같은 값) */
export interface AreaPlace {
  placeKey: string;
  displayName: string;
  category: string | null;
  videoCount: number;
  viewCount: number;
}

/**
 * 지역 1곳의 최근 8주 쇼츠 현황 (지역 이름·좌표는 데이터 서버 값, 영상은 지역마다 중복 없이 셈)
 * weeklyVideoCounts: 오래된 주부터 8개, recent = 마지막 4주, previous = 그 앞 4주
 * multiple = recent ÷ max(previous, 1) (소수 1자리), categoryVideoCounts: 분류 이름 > 영상 수 (분류 없음은 "기타")
 */
export interface TrendArea {
  name: string;
  latitude: number;
  longitude: number;
  videoCount: number;
  weeklyVideoCounts: number[];
  recentVideoCount: number;
  previousVideoCount: number;
  multiple: number;
  isRising: boolean;
  categoryVideoCounts: Record<string, number>;
  places: AreaPlace[];
  aiEstimatedPlaceCount: number;
  // 할 일 항목의 placeKey와 같은 값
  placeKeys: string[];
}

/** 지도에 없는 지역 1곳 (좌표가 없어 지도에 그리지 않음) */
export interface OutsideArea {
  name: string;
  videoCount: number;
  placeKeys: string[];
}

/** 뜨는 지역. isAvailable이 false면 숫자는 0, 목록은 비어 있음 (급상승 = 영상 minimumVideoCount개 이상이고 recent가 previous의 risingMultiple배 이상) */
export interface OperatorAreas {
  isAvailable: boolean;
  totalVideoCount: number;
  minimumVideoCount: number;
  risingMultiple: number;
  pendingPlaceCount: number;
  aiEstimatedPlaceCount: number;
  areas: TrendArea[];
  outsideAreas: OutsideArea[];
}

export type FestivalSource = "visitSeoul" | "seoulCulturalEvent";

/** 축제·행사 1건 (distanceMeters는 지역을 골랐을 때만, url·imageUrl은 없을 수 있음) */
export interface Festival {
  source: FestivalSource;
  id: string;
  title: string;
  startsOn: string;
  endsOn: string;
  distanceMeters: number | null;
  url: string | null;
  imageUrl: string | null;
}

/** 축제·행사 한 쪽. requiresArea가 true면 지역을 골라야 목록이 보임 (isAvailable false면 데이터 서버에서 받지 못함) */
export interface OperatorFestivals {
  isAvailable: boolean;
  requiresArea: boolean;
  areaNames: string[];
  page: number;
  hasNext: boolean;
  totalCount: number | null;
  festivals: Festival[];
}

/**
 * AI 브리핑: 이번 주 달라진 점과 먼저 할 일 (서버가 만들어 보관한 글, 화면을 열 때마다 만들지 않음)
 * isAvailable이 false면 만들지 못한 것 (글은 비어 있음)
 */
export interface OperatorBriefing {
  isAvailable: boolean;
  generatedAt: string;
  summary: string;
  // 소제목별 문장 (예전 응답에는 없을 수 있어 비어 있어도 요약만 보임)
  sections?: BriefingSection[];
}

/** 브리핑 소제목 4개: 많이 나온 장소, 뜨는 지역, 영상 언어, 비짓서울 보완할 점 */
export type BriefingTopic = "POPULAR_PLACE" | "TRENDING_AREA" | "VIDEO_LANGUAGE" | "VISIT_SEOUL_GAP";

export interface BriefingSection {
  topic: BriefingTopic;
  sentences: string[];
}

// 할 일 처리 종류: done 완료, falsePositive 오탐(잘못 잡힌 항목), exception 예외(하지 않기로 한 항목)
export type TodoResolutionType = "done" | "falsePositive" | "exception";

/** 처리 요청: listKind 는 할 일 목록 코드(newContent, verify, translate, outdated) */
export interface TodoResolveRequest {
  placeKey: string;
  displayName: string;
  listKind: string;
  resolutionType: TodoResolutionType;
  reason: string;
}

/** 처리 내역 1건 (되돌린 기록도 남음: isReverted) */
export interface TodoResolution {
  id: number;
  placeKey: string;
  displayName: string;
  listKind: string;
  resolutionType: TodoResolutionType;
  reason: string;
  resolvedAt: string;
  isReverted: boolean;
  revertedAt: string | null;
}

export interface TodoResolutionHistory {
  resolutions: TodoResolution[];
}
