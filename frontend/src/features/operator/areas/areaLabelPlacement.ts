/**
 * 지도 원 이름 겹침 정리: 우선순위 순으로 보며 이미 놓인 이름 상자와 겹치지 않는 것만 보임
 * 순수 함수 파일 (다른 파일을 불러오지 않음)
 */

// 글자 1개당 가로 (px), 글자 줄 높이 (px), 이름 상자 사이 여유 (px)
const LABEL_CHARACTER_WIDTH_PIXELS = 13;
const LABEL_HEIGHT_PIXELS = 18;
const LABEL_GAP_PIXELS = 4;

export interface LabelCandidate {
  name: string;
  // 원 중심 화면 좌표와 원 반지름 (px)
  x: number;
  y: number;
  radiusPixels: number;
  // 이름 글자 수 (숫자 증가량 포함)
  textLength: number;
}

/** 우선순위가 앞선 후보부터 겹치지 않는 것만 골라 이름 목록으로 */
export function pickVisibleLabelNames(candidates: readonly LabelCandidate[]): Set<string> {
  const placedBoxes: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  const visibleNames = new Set<string>();
  for (const candidate of candidates) {
    const halfWidth = (candidate.textLength * LABEL_CHARACTER_WIDTH_PIXELS) / 2 + LABEL_GAP_PIXELS;
    const top = candidate.y + candidate.radiusPixels;
    const box = { left: candidate.x - halfWidth, right: candidate.x + halfWidth, top, bottom: top + LABEL_HEIGHT_PIXELS };
    const isOverlapping = placedBoxes.some(
      (placed) => box.left < placed.right && box.right > placed.left && box.top < placed.bottom && box.bottom > placed.top,
    );
    if (isOverlapping) continue;
    placedBoxes.push(box);
    visibleNames.add(candidate.name);
  }
  return visibleNames;
}
