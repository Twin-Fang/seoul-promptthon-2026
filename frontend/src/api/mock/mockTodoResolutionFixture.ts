/**
 * 모의 할 일 처리 (개발 도구): 처리 등록·내역·되돌리기를 이 탭의 메모리에만 보관
 */
import type { OperatorTodos, TodoItem, TodoResolution, TodoResolutionHistory, TodoResolveRequest } from "../seoulitOperatorApiTypes";
import { mockOperatorTodos } from "./mockOperatorFixture";

export const MOCK_TODO_RESOLUTIONS_PATH = "/api/admin/operator/todos/resolutions";

const mockResolutions: TodoResolution[] = [];

/** 처리 중인 항목(같은 목록·같은 장소)을 뺀 할 일 */
export function buildMockOperatorTodos(): OperatorTodos {
  const isResolved = (listKind: string, item: TodoItem) =>
    mockResolutions.some((resolution) => !resolution.isReverted && resolution.listKind === listKind && resolution.placeKey === item.placeKey);
  return {
    ...mockOperatorTodos,
    newContent: mockOperatorTodos.newContent.filter((item) => !isResolved("newContent", item)),
    verify: mockOperatorTodos.verify.filter((item) => !isResolved("verify", item)),
    translate: mockOperatorTodos.translate.filter((item) => !isResolved("translate", item)),
    outdated: mockOperatorTodos.outdated.filter((item) => !isResolved("outdated", item)),
  };
}

/** 처리 API 모의: 본문이 있으면 등록, 번호 경로면 되돌리기, 그 밖은 내역 */
export function resolveMockTodoResolution(path: string, requestBody: unknown): TodoResolution | TodoResolutionHistory {
  if (requestBody !== undefined) {
    const request = requestBody as TodoResolveRequest;
    const resolution: TodoResolution = {
      id: mockResolutions.length + 1,
      ...request,
      resolvedAt: new Date().toISOString(),
      isReverted: false,
      revertedAt: null,
    };
    mockResolutions.unshift(resolution);
    return resolution;
  }
  if (path !== MOCK_TODO_RESOLUTIONS_PATH) {
    const resolutionId = Number(path.slice(MOCK_TODO_RESOLUTIONS_PATH.length + 1));
    const resolution = mockResolutions.find((candidate) => candidate.id === resolutionId);
    if (resolution !== undefined) {
      resolution.isReverted = true;
      resolution.revertedAt = new Date().toISOString();
      return resolution;
    }
  }
  return { resolutions: [...mockResolutions] };
}
