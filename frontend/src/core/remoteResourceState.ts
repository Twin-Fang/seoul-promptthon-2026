/**
 * 원격 자료 1건의 화면 상태: 마지막으로 성공한 값을 유지한 채 다시 불러오기·실패를 표현
 */

export interface RemoteResourceState<Data, Failure> {
  // 마지막으로 성공한 값 (다시 불러오는 중·실패해도 유지)
  data: Data | null;
  // 가장 최근 시도의 실패 (성공하면 null)
  error: Failure | null;
  isFetching: boolean;
  // 이 탭에 저장해 둔 값이고 아직 서버 확인 전이면 true
  isFromSnapshot: boolean;
}

export type RemoteResourceAction<Data, Failure> =
  | { type: "started" }
  | { type: "succeeded"; data: Data }
  | { type: "failed"; error: Failure };

/** 시작 상태: 저장해 둔 값이 있으면 그것부터 보여 줌 */
export function createRemoteResourceState<Data, Failure>(
  snapshotData: Data | null,
): RemoteResourceState<Data, Failure> {
  return {
    data: snapshotData,
    error: null,
    isFetching: true,
    isFromSnapshot: snapshotData !== null,
  };
}

/** 상태 전이: 시작(값 유지) > 성공(값 교체) | 실패(값 유지 + 오류) */
export function reduceRemoteResourceState<Data, Failure>(
  state: RemoteResourceState<Data, Failure>,
  action: RemoteResourceAction<Data, Failure>,
): RemoteResourceState<Data, Failure> {
  switch (action.type) {
    case "started":
      return { ...state, isFetching: true };
    case "succeeded":
      return {
        data: action.data,
        error: null,
        isFetching: false,
        isFromSnapshot: false,
      };
    case "failed":
      return { ...state, error: action.error, isFetching: false };
  }
}
