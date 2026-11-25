const DAYS_PER_WEEK = 7;

/** 주 시작일(yyyy-MM-dd) > 몇 주 앞뒤의 주 시작일 (주간 이동 버튼용) */
export function shiftWeekStart(weekStart: string, weekOffset: number): string {
  const shiftedDate = new Date(`${weekStart}T00:00:00Z`);
  shiftedDate.setUTCDate(
    shiftedDate.getUTCDate() + weekOffset * DAYS_PER_WEEK,
  );
  return shiftedDate.toISOString().slice(0, 10);
}
