/** 타임라인 계산: 영상 길이 대비 위치(%), 지금 시각이 속한 구간, m:ss 표기 */

const SECONDS_PER_MINUTE = 60;

interface SegmentRange {
  startSeconds: number;
  endSeconds: number;
}

/** 시각 > 영상 길이 대비 % (0~100 으로 자름, 길이가 0 이하면 0) */
export function toPercentOfDuration(
  seconds: number,
  durationSeconds: number,
): number {
  if (durationSeconds <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, (seconds / durationSeconds) * 100));
}

/** 지금 시각이 속한 구간 번호 (끝을 넘으면 마지막 구간, 구간이 없으면 -1) */
export function findActiveSegmentIndex(
  segments: SegmentRange[],
  currentSeconds: number,
): number {
  if (segments.length === 0) {
    return -1;
  }
  const containingIndex = segments.findIndex(
    (segment) =>
      currentSeconds >= segment.startSeconds &&
      currentSeconds < segment.endSeconds,
  );
  return containingIndex === -1 ? segments.length - 1 : containingIndex;
}

/** 초 > m:ss */
export function formatClockText(seconds: number): string {
  const wholeSeconds = Math.floor(Math.max(0, seconds));
  const minutes = Math.floor(wholeSeconds / SECONDS_PER_MINUTE);
  const restSeconds = wholeSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${String(restSeconds).padStart(2, "0")}`;
}

/** 타임라인 눈금용 시각 "00:10" */
export function formatTimestampText(seconds: number): string {
  return formatClockText(seconds).padStart(5, "0");
}
