/** 분석 대기 화면의 최소 표시 시간 */
export const MINIMUM_LOADING_MILLISECONDS = 10_000;

type PacedStatus = "pending" | "active" | "done" | "failed" | "skipped";

/** 지난 시간만큼만 단계를 끝난 것으로 표시: 결과가 먼저 와도 최소 표시 시간에 걸쳐 차례로 켜짐 */
export function paceSteps<Step extends { status: PacedStatus }>(
  steps: Step[],
  elapsedMilliseconds: number,
): Step[] {
  const millisecondsPerStep = MINIMUM_LOADING_MILLISECONDS / Math.max(steps.length, 1);
  const openStepCount = Math.floor(elapsedMilliseconds / millisecondsPerStep);
  return steps.map((step, index) => {
    if (index < openStepCount || step.status === "pending") {
      return step;
    }
    return { ...step, status: index === openStepCount ? "active" : "pending" };
  });
}
