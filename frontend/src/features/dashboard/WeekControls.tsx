import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { CopyButton } from "@/design/components/CopyButton";
import { toSeoulDateText, WEEK_START_QUERY_NAME } from "./dashboardNavigation";
import { WeekNavigation } from "./WeekNavigation";

interface WeekControlsProps {
  // 불러오기 전이면 null (이동 버튼을 숨김)
  report: WeeklyReport | null;
  isFetching: boolean;
  onWeekShiftRequested: (weekOffset: number) => void;
}

/** 화면 머리 오른쪽 주 이동: 이전 주 · 기간 · 다음 주 + 리포트 링크 복사 */
export function WeekControls({
  report,
  isFetching,
  onWeekShiftRequested,
}: WeekControlsProps) {
  if (report === null) {
    return null;
  }
  return (
    <>
      <WeekNavigation
        weekStart={report.weekStart}
        weekEnd={report.weekEnd}
        canMoveToNextWeek={report.weekEnd < toSeoulDateText(new Date())}
        isDisabled={isFetching}
        onWeekShiftRequested={onWeekShiftRequested}
      />
      <span className="hidden sm:inline-flex">
        <CopyButton
          getTextToCopy={() =>
            `${window.location.origin}/admin?${WEEK_START_QUERY_NAME}=${report.weekStart}`
          }
          label="리포트 링크 복사"
          copiedLabel="링크 복사됨"
        />
      </span>
    </>
  );
}
