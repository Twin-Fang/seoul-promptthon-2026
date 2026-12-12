/**
 * 지역 분석 지도의 원 크기: 쇼츠 수 > 반지름(rem), 면적이 쇼츠 수에 비례
 * 순수 함수 파일 (다른 파일을 불러오지 않음)
 */

// 쇼츠가 없거나 가장 적을 때, 가장 많을 때의 반지름 (rem)
const MINIMUM_RADIUS_REM = 0.75;
const MAXIMUM_RADIUS_REM = 2.5;

/** 0.75 + 1.75 × √(쇼츠 수 ÷ 최대 쇼츠 수), 쇼츠가 없거나 최대가 0이면 0.75 */
export function toBubbleRadius(
  videoCount: number,
  maximumVideoCount: number,
): number {
  if (videoCount <= 0 || maximumVideoCount <= 0) {
    return MINIMUM_RADIUS_REM;
  }
  const areaRatio = Math.min(videoCount / maximumVideoCount, 1);
  return (
    MINIMUM_RADIUS_REM +
    (MAXIMUM_RADIUS_REM - MINIMUM_RADIUS_REM) * Math.sqrt(areaRatio)
  );
}
