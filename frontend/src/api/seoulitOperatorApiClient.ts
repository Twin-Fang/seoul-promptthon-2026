/**
 * 재단 운영자 API 호출 (/api/admin/operator/**): 할 일 목록·처리, 관련 비짓서울 콘텐츠, 비짓서울 새 소식, 뜨는 지역, 축제·행사
 * 토큰 붙이기·만료 처리는 seoulitApiClient 의 sendRequest
 */
import { requestJson } from "./seoulitApiClient";
import type {
  FestivalSource,
  OperatorBriefing,
  OperatorAreas,
  OperatorFestivals,
  OperatorTodos,
  OperatorUpdates,
  RelatedContent,
  TodoResolution,
  TodoResolutionHistory,
  TodoResolveRequest,
} from "./seoulitOperatorApiTypes";

/** 할 일 4목록 (데이터 서버에 묻느라 최대 1분쯤 걸릴 수 있음) */
export function fetchOperatorTodos(): Promise<OperatorTodos> {
  return requestJson({ method: "GET", path: "/api/admin/operator/todos" });
}

/** 장소 이름과 같거나 관련된 비짓서울 콘텐츠 */
export function fetchRelatedContent(name: string): Promise<RelatedContent> {
  return requestJson({
    method: "GET",
    path: `/api/admin/operator/related?name=${encodeURIComponent(name)}`,
  });
}

/** 비짓서울 새 소식 한 쪽 (1부터, 쪽 크기는 서버가 정함) */
export function fetchOperatorUpdates(page: number): Promise<OperatorUpdates> {
  return requestJson({
    method: "GET",
    path: `/api/admin/operator/updates?page=${page}`,
  });
}

/** 뜨는 지역: 실태조사 방문율 대비 쇼츠 비율 (지역 판정을 기다리느라 오래 걸릴 수 있음) */
export function fetchOperatorAreas(): Promise<OperatorAreas> {
  return requestJson({ method: "GET", path: "/api/admin/operator/areas" });
}

/** 축제·행사 한 쪽 (지역·출처는 고르지 않으면 보내지 않음, 쪽은 1부터) */
export function fetchOperatorFestivals(options: {
  areaName: string | null;
  source: FestivalSource | null;
  page: number;
}): Promise<OperatorFestivals> {
  const query = new URLSearchParams({ page: String(options.page) });
  if (options.areaName !== null) query.set("areaName", options.areaName);
  if (options.source !== null) query.set("source", options.source);
  return requestJson({
    method: "GET",
    path: `/api/admin/operator/festivals?${query}`,
  });
}

/** AI 브리핑: 서버가 보관한 이번 주 요약 (없으면 isAvailable false) */
export function fetchOperatorBriefing(): Promise<OperatorBriefing> {
  return requestJson({ method: "GET", path: "/api/admin/operator/briefing" });
}

const TODO_RESOLUTIONS_PATH = "/api/admin/operator/todos/resolutions";

/** 할 일 처리 (사유 필수, 처리하면 목록에서 빠짐) */
export function resolveOperatorTodo(request: TodoResolveRequest): Promise<TodoResolution> {
  return requestJson({ method: "POST", path: TODO_RESOLUTIONS_PATH, requestBody: request });
}

/** 처리 내역: 최근 처리순, 되돌린 기록 포함 */
export function fetchTodoResolutions(): Promise<TodoResolutionHistory> {
  return requestJson({ method: "GET", path: TODO_RESOLUTIONS_PATH });
}

/** 처리 되돌리기 (할 일 목록에 다시 나옴) */
export function revertTodoResolution(resolutionId: number): Promise<TodoResolution> {
  return requestJson({ method: "DELETE", path: `${TODO_RESOLUTIONS_PATH}/${resolutionId}` });
}
