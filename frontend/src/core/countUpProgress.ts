/**
 * 숫자 올라가기의 진행도 계산 (순수 함수 파일)
 */

/** 시작 후 지난 시간 > 진행도 0~1 (프레임 시각이 시작보다 앞서도 0, 시간이 0이면 바로 1) */
export function toCountUpProgress(
  nowMilliseconds: number,
  startedAtMilliseconds: number,
  durationMilliseconds: number,
): number {
  if (durationMilliseconds <= 0) {
    return 1;
  }
  const rawProgress = (nowMilliseconds - startedAtMilliseconds) / durationMilliseconds;
  return Math.min(1, Math.max(0, rawProgress));
}

/** 진행도 0~1 > 끝으로 갈수록 느려지는 진행도 */
export function toEasedCountUpProgress(progress: number): number {
  return 1 - (1 - progress) ** 4;
}
