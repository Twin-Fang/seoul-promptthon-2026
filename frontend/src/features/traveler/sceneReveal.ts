/**
 * 장면에서 찾은 장소를 하나씩 보여주는 연출: 간격 계산과 시작 조건 (총 2초를 넘지 않음)
 */

export const MAXIMUM_REVEAL_MILLISECONDS = 2000;
export const MAXIMUM_REVEAL_STEP_MILLISECONDS = 600;

/** 칩 한 개가 더 뜨는 간격 (시작 즉시 1개, 마지막 칩 뒤에도 한 간격을 두므로 (개수 + 1) 로 나눔) */
export function toRevealStepMilliseconds(newPlaceCount: number): number {
  if (newPlaceCount <= 0) {
    return 0;
  }
  return Math.floor(
    Math.min(
      MAXIMUM_REVEAL_STEP_MILLISECONDS,
      MAXIMUM_REVEAL_MILLISECONDS / (newPlaceCount + 1),
    ),
  );
}

/** 장면 읽기가 막 끝났고, 새 장소가 있고, 모션을 줄이지 않았을 때만 연출 */
export function shouldStartReveal(input: {
  wasReadingScenes: boolean;
  isReadingScenes: boolean;
  newPlaceCount: number;
  isMotionReduced: boolean;
}): boolean {
  return (
    input.wasReadingScenes &&
    !input.isReadingScenes &&
    input.newPlaceCount > 0 &&
    !input.isMotionReduced
  );
}
