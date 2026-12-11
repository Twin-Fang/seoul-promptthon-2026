import { Button } from "@/design/components/Button";
import { toSeoulDateText } from "./dashboardNavigation";
import { toWeekRelativeLabel } from "./weekRelativeLabel";

interface WeekNavigationProps {
  weekStart: string;
  weekEnd: string;
  canMoveToNextWeek: boolean;
  isDisabled: boolean;
  // -1 이전 주, +1 다음 주
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 주간 이동: 이전 주 · (이번 주/지난주) 기간 · 다음 주 (버튼) */
export function WeekNavigation({
  weekStart,
  weekEnd,
  canMoveToNextWeek,
  isDisabled,
  onWeekShiftRequested,
}: WeekNavigationProps) {
  const weekRelativeLabel = toWeekRelativeLabel(weekStart, weekEnd, toSeoulDateText(new Date()));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="small"
        disabled={isDisabled}
        onClick={() => onWeekShiftRequested(-1)}
      >
        이전 주
      </Button>
      <span className="px-1 text-sm font-semibold text-text tabular-nums">
        {weekRelativeLabel !== null && `${weekRelativeLabel} · `}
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
