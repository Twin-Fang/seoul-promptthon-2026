"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { toSeoulitApiError, type SeoulitApiError } from "@/api/SeoulitApiError";
import {
  createRemoteResourceState,
  reduceRemoteResourceState,
  type RemoteResourceAction,
  type RemoteResourceState,
} from "./remoteResourceState";
import {
  getBrowserSessionStorage,
  readSessionSnapshot,
  writeSessionSnapshot,
} from "./sessionSnapshot";

interface RemoteResourceOptions {
  // 있으면 성공한 값을 sessionStorage 에 보관하고 다음 진입 때 먼저 보여 줌
  snapshotKey?: string;
  // 있으면 이 간격(밀리초)으로 다시 불러옴 (진행 상태 확인용)
  pollIntervalMilliseconds?: number | null;
}

export interface RemoteResource<Data>
  extends RemoteResourceState<Data, SeoulitApiError> {
  reload: () => void;
}

/**
 * 원격 자료 1건 불러오기: 저장해 둔 값 > 서버 값, 실패해도 마지막 값 유지
 * fetchResource 가 바뀌면(주 이동 등) 이전 값을 보여 준 채 다시 불러옴
 * 브라우저에서만 그려지는 구역에서 사용 (시작 때 sessionStorage 를 읽음)
 * fetchResource 가 null 이면 아직 부르지 않음 (다른 자료를 다 불러온 뒤에 부를 때)
 */
export function useRemoteResource<Data>(
  fetchResource: (() => Promise<Data>) | null,
  options: RemoteResourceOptions = {},
): RemoteResource<Data> {
  const { snapshotKey, pollIntervalMilliseconds = null } = options;
  const [state, dispatch] = useReducer(
    reduceRemoteResourceState<Data, SeoulitApiError> as (
      state: RemoteResourceState<Data, SeoulitApiError>,
      action: RemoteResourceAction<Data, SeoulitApiError>,
    ) => RemoteResourceState<Data, SeoulitApiError>,
    snapshotKey,
    (initialSnapshotKey) =>
      createRemoteResourceState<Data, SeoulitApiError>(
        initialSnapshotKey === undefined
          ? null
          : (readSessionSnapshot<Data>(
              getBrowserSessionStorage(),
              initialSnapshotKey,
            )?.value ?? null),
      ),
  );
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (fetchResource === null) {
      return;
    }
    let isCancelled = false;
    const loadResource = () => {
      dispatch({ type: "started" });
      fetchResource()
        .then((data) => {
          if (isCancelled) {
            return;
          }
          dispatch({ type: "succeeded", data });
          if (snapshotKey !== undefined) {
            writeSessionSnapshot(
              getBrowserSessionStorage(),
              snapshotKey,
              data,
              new Date().toISOString(),
            );
          }
        })
        .catch((caughtError) => {
          if (!isCancelled) {
            dispatch({ type: "failed", error: toSeoulitApiError(caughtError) });
          }
        });
    };
    loadResource();
    const pollTimerId =
      pollIntervalMilliseconds === null
        ? null
        : window.setInterval(loadResource, pollIntervalMilliseconds);
    return () => {
      isCancelled = true;
      if (pollTimerId !== null) {
        window.clearInterval(pollTimerId);
      }
    };
  }, [fetchResource, snapshotKey, pollIntervalMilliseconds, reloadCount]);

  const reload = useCallback(
    () => setReloadCount((previousCount) => previousCount + 1),
    [],
  );

  return { ...state, reload };
}
