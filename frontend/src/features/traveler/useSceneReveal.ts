"use client";

import { useEffect, useState } from "react";
import { shouldStartReveal, toRevealStepMilliseconds } from "./sceneReveal";
import { useIsMotionReduced } from "./useIsMotionReduced";

interface SceneRevealInput {
  isRunning: boolean;
  isReadingScenes: boolean;
  places: ReadonlyArray<{ placeMentionId: number }> | null;
}

export interface SceneReveal {
  isRevealing: boolean;
  visibleSceneCount: number;
  scenePlaceIds: ReadonlySet<number>;
}

// 지난 렌더의 값과 장면 읽기를 시작할 때 있던 장소 (렌더 중 비교용)
interface TrackedInput {
  isRunning: boolean;
  isReadingScenes: boolean;
  knownPlaceIds: ReadonlySet<number> | null;
}

interface RevealRun {
  scenePlaceIds: ReadonlySet<number>;
  visibleSceneCount: number;
  stepMilliseconds: number;
}

const EMPTY_PLACE_IDS: ReadonlySet<number> = new Set();
const NO_REVEAL: SceneReveal = {
  isRevealing: false,
  visibleSceneCount: 0,
  scenePlaceIds: EMPTY_PLACE_IDS,
};

function toPlaceIds(
  places: ReadonlyArray<{ placeMentionId: number }> | null,
): ReadonlySet<number> {
  return new Set((places ?? []).map((place) => place.placeMentionId));
}

/** 장면 읽기가 끝난 렌더에서 새 장소가 있으면 연출 시작값 (없으면 null) */
function toStartedReveal(
  places: SceneRevealInput["places"],
  knownPlaceIds: ReadonlySet<number> | null,
  isMotionReduced: boolean,
): RevealRun | null {
  const newPlaceIds = new Set(
    knownPlaceIds === null
      ? []
      : [...toPlaceIds(places)].filter((placeId) => !knownPlaceIds.has(placeId)),
  );
  const canStart = shouldStartReveal({
    wasReadingScenes: true,
    isReadingScenes: false,
    newPlaceCount: newPlaceIds.size,
    isMotionReduced,
  });
  return canStart
    ? {
        scenePlaceIds: newPlaceIds,
        visibleSceneCount: 1,
        stepMilliseconds: toRevealStepMilliseconds(newPlaceIds.size),
      }
    : null;
}

/** 장면에서 새로 찾은 장소를 하나씩 보여주는 연출 (끝날 때까지 결과 화면 대신 대기 화면 유지) */
export function useSceneReveal({
  isRunning,
  isReadingScenes,
  places,
}: SceneRevealInput): SceneReveal {
  const isMotionReduced = useIsMotionReduced();
  const [tracked, setTracked] = useState<TrackedInput>({
    isRunning,
    isReadingScenes,
    knownPlaceIds: null,
  });
  const [revealRun, setRevealRun] = useState<RevealRun | null>(null);

  // 렌더 중 비교: 장면 읽기가 끝난 바로 그 렌더에서 연출이 시작돼 결과 화면이 한 번도 그려지지 않음
  let currentRun = revealRun;
  if (
    tracked.isRunning !== isRunning ||
    tracked.isReadingScenes !== isReadingScenes
  ) {
    let knownPlaceIds = tracked.knownPlaceIds;
    if (isRunning && !tracked.isRunning) {
      knownPlaceIds = null;
      currentRun = null;
    }
    if (isReadingScenes && !tracked.isReadingScenes) {
      knownPlaceIds = toPlaceIds(places);
    }
    if (!isReadingScenes && tracked.isReadingScenes) {
      currentRun = toStartedReveal(places, knownPlaceIds, isMotionReduced) ?? currentRun;
      knownPlaceIds = null;
    }
    setTracked({ isRunning, isReadingScenes, knownPlaceIds });
    if (currentRun !== revealRun) {
      setRevealRun(currentRun);
    }
  }

  // 효과는 타이머만: 간격마다 칩 1개, 마지막 칩 뒤 한 간격 뒤에 끝
  useEffect(() => {
    if (revealRun === null) {
      return;
    }
    const timerId = window.setTimeout(() => {
      setRevealRun(
        revealRun.visibleSceneCount >= revealRun.scenePlaceIds.size
          ? null
          : { ...revealRun, visibleSceneCount: revealRun.visibleSceneCount + 1 },
      );
    }, revealRun.stepMilliseconds);
    return () => window.clearTimeout(timerId);
  }, [revealRun]);

  if (currentRun === null) {
    return NO_REVEAL;
  }
  return {
    isRevealing: true,
    visibleSceneCount: currentRun.visibleSceneCount,
    scenePlaceIds: currentRun.scenePlaceIds,
  };
}
