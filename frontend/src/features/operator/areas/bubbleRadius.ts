/**
 * 뜨는 지역 지도의 원 크기: 영상 수 > 반지름(픽셀), 면적이 영상 수에 비례
 * 순수 함수 파일 (다른 파일을 불러오지 않음)
 */

// 영상이 없거나 가장 적을 때, 가장 많을 때의 반지름 (픽셀)
const MINIMUM_RADIUS_PIXELS = 8;
const MAXIMUM_RADIUS_PIXELS = 28;

/** 8 + 20 × √(영상 수 ÷ 최대 영상 수), 영상이 없거나 최대가 0이면 8 */
export function toBubbleRadius(
  videoCount: number,
  maximumVideoCount: number,
): number {
  if (videoCount <= 0 || maximumVideoCount <= 0) {
    return MINIMUM_RADIUS_PIXELS;
  }
  const areaRatio = Math.min(videoCount / maximumVideoCount, 1);
  return (
    MINIMUM_RADIUS_PIXELS +
    (MAXIMUM_RADIUS_PIXELS - MINIMUM_RADIUS_PIXELS) * Math.sqrt(areaRatio)
  );
}
