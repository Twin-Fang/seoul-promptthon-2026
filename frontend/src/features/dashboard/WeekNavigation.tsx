import { Button } from "@/design/components/Button";

interface WeekNavigationProps {
  weekStart: string;
  weekEnd: string;
  canMoveToNextWeek: boolean;
  isDisabled: boolean;
  // -1 지난주, +1 다음 주
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 주간 이동: 지난주 · 기간 · 다음 주 (버튼) */
export function WeekNavigation({
  weekStart,
  weekEnd,
  canMoveToNextWeek,
  isDisabled,
  onWeekShiftRequested,
}: WeekNavigationProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="small"
        disabled={isDisabled}
        onClick={() => onWeekShiftRequested(-1)}
      >
        지난주
      </Button>
      <span className="px-1 text-sm font-semibold text-text tabular-nums">
        {`${weekStart} ~ ${weekEnd}`.replaceAll("-", ".")}
      </span>
      <Button
        variant="outline"
        size="small"
        disabled={isDisabled || !canMoveToNextWeek}
        onClick={() => onWeekShiftRequested(1)}
      >
        다음 주
      </Button>
    </div>
  );
}
