/**
 * 대기 화면의 "찾은 장소" 칩: 결과 장소가 오기 전에는 S2 가 읽은 이름, 오면 결과 장소
 */
import type { PipelineStepView } from "./pipelineStepViews";

export interface FoundPlaceChip {
  key: string;
  name: string;
  // 영상 장면에서 새로 찾은 장소 (칩에 "장면에서 발견" 표시)
  isFromScene: boolean;
}

interface FoundPlaceChipsInput {
  stepViews: PipelineStepView[];
  // 결과 장소 (최종 응답 전이면 null)
  places: ReadonlyArray<{ placeMentionId: number; displayName: string }> | null;
  scenePlaceIds: ReadonlySet<number>;
  // 장면에서 찾은 장소 중 지금 보이는 개수 (나머지는 연출 때 하나씩 늘어남)
  visibleSceneCount: number;
}

// 이름이 같으면 S2 이름과 결과 장소가 같은 key 를 가져 전환 때 칩이 다시 등장하지 않음
function toNameKey(name: string): string {
  return `name-${name.toLowerCase()}`;
}

function toPlaceNameChips(stepViews: PipelineStepView[]): FoundPlaceChip[] {
  const placeNames =
    stepViews.find((view) => view.stepId === "S2")?.detailFacts?.placeNames ?? [];
  const seenKeys = new Set<string>();
  return placeNames.flatMap((rawName) => {
    const name = rawName.trim();
    const key = toNameKey(name);
    if (name === "" || seenKeys.has(key)) {
      return [];
    }
    seenKeys.add(key);
    return [{ key, name, isFromScene: false }];
  });
}

function toResultPlaceChips(
  places: ReadonlyArray<{ placeMentionId: number; displayName: string }>,
  scenePlaceIds: ReadonlySet<number>,
  visibleSceneCount: number,
): FoundPlaceChip[] {
  const seenNameKeys = new Set<string>();
  let sceneChipIndex = 0;
  return places.flatMap((place) => {
    const nameKey = toNameKey(place.displayName);
    const key = seenNameKeys.has(nameKey)
      ? `${nameKey}-${place.placeMentionId}`
      : nameKey;
    seenNameKeys.add(nameKey);
    const isFromScene = scenePlaceIds.has(place.placeMentionId);
    if (isFromScene) {
      sceneChipIndex += 1;
      if (sceneChipIndex > visibleSceneCount) {
        return [];
      }
    }
    return [{ key, name: place.displayName, isFromScene }];
  });
}

/** 찾은 장소 칩 목록 (결과 장소가 있으면 중복을 그대로 두고, 없으면 S2 이름을 정리해서) */
export function toFoundPlaceChips(input: FoundPlaceChipsInput): FoundPlaceChip[] {
  if (input.places === null) {
    return toPlaceNameChips(input.stepViews);
  }
  return toResultPlaceChips(
    input.places,
    input.scenePlaceIds,
    input.visibleSceneCount,
  );
}
