/**
 * 재단 운영자 API 호출 (/api/admin/operator/**): 할 일 목록, 관련 비짓서울 콘텐츠, 비짓서울 새 소식
 * 토큰 붙이기·만료 처리는 seoulitApiClient 의 sendRequest
 */
import { requestJson } from "./seoulitApiClient";
import type {
  OperatorTodos,
  OperatorUpdates,
  RelatedContent,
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
