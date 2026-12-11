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
