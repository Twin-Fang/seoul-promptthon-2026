// 대기 안내 문구가 나타나는 시점 (로딩 시작 기준 20초)
export const LONG_WAIT_NOTICE_DELAY_MILLISECONDS = 20_000;

/** 로딩 시작 후 지난 시간 > 길어진 대기 안내를 보일지 (20초부터) */
export function shouldShowLongWaitNotice(elapsedMilliseconds: number): boolean {
  return elapsedMilliseconds >= LONG_WAIT_NOTICE_DELAY_MILLISECONDS;
}
