import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { WaitingMessages } from "@/i18n/WaitingMessages";
import { toWaitingProgress, type WaitingStage, type WaitingStageStatus } from "./waitingStages";

interface WaitingProgressProps {
  stages: WaitingStage[];
  // 지금 진행 중인 단계에 머문 초 (막대가 끝 값에 서서히 다가감)
  activeSeconds: number;
  messages: WaitingMessages;
}

// 단계 이름 정렬: 막대 아래 왼쪽·가운데·오른쪽 (2단계면 왼쪽·오른쪽)
const STAGE_ALIGN_CLASS_NAMES = ["justify-start", "justify-center", "justify-end"];

function toStageAlignClassName(stageIndex: number, stageCount: number): string {
  return stageIndex === stageCount - 1
    ? "justify-end"
    : STAGE_ALIGN_CLASS_NAMES[stageIndex];
}

/** 단계 표시: 끝남 체크, 진행 중 깜빡이는 점, 대기는 표시 없음 */
function StageMark({ status }: { status: WaitingStageStatus }) {
  if (status === "done") {
    return <Icon name="check" className="size-4 text-brand" />;
  }
  if (status === "active") {
    return <span className="size-2 animate-pulse-dot rounded-full bg-accent" />;
  }
  return null;
}

/** 대기 화면의 진행 막대와 단계 줄 (막대는 추정값, 응답 전에는 끝까지 차지 않음) */
export function WaitingProgress({ stages, activeSeconds, messages }: WaitingProgressProps) {
  const progressRatio = toWaitingProgress(stages, activeSeconds);
  return (
    <div className="flex flex-col gap-2.5">
      <div
        role="progressbar"
        aria-label={messages.progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progressRatio * 100)}
        className="h-2.5 overflow-hidden rounded-full bg-surface-strong"
      >
        <span
          className="block size-full origin-left rounded-full bg-accent transition-transform duration-(--seoulit-duration-slow) ease-out"
          style={{ transform: `scaleX(${progressRatio})` }}
        />
      </div>
      <ol
        className={joinClassNames(
          "grid gap-2 text-sm",
          stages.length === 3 ? "grid-cols-3" : "grid-cols-2",
        )}
      >
        {stages.map((stage, stageIndex) => (
          <li
            key={stage.key}
            aria-current={stage.status === "active" ? "step" : undefined}
            className={joinClassNames(
              "flex items-center gap-1.5 break-keep",
              toStageAlignClassName(stageIndex, stages.length),
              stage.status === "active" && "font-bold text-text",
              stage.status === "done" && "text-text-muted",
              stage.status === "pending" && "text-text-faint",
            )}
          >
            <span aria-hidden className="flex shrink-0">
              <StageMark status={stage.status} />
            </span>
            {messages.stageLabels[stage.key]}
          </li>
        ))}
      </ol>
    </div>
  );
}
