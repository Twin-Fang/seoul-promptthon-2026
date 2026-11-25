// tokens.css 의 움직임 시간 변수 이름 3개
export type MotionDurationName = "fast" | "base" | "slow";

/** tokens.css 의 움직임 시간(ms) 읽기 (움직임 줄이기면 0) */
export function readMotionDurationMilliseconds(
  durationName: MotionDurationName,
): number {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return 0;
  }
  const durationText = getComputedStyle(
    document.documentElement,
  ).getPropertyValue(`--seoulit-duration-${durationName}`);
  const durationMilliseconds = Number.parseFloat(durationText);
  return Number.isFinite(durationMilliseconds) ? durationMilliseconds : 0;
}
