import type { CSSProperties } from "react";
import { joinClassNames } from "../joinClassNames";

export type AiSparkleSize = "sm" | "md" | "lg";
// idle: 대기(느리게), generating: AI 가 만드는 중(빠르게)
export type AiSparkleState = "idle" | "generating";

interface AiSparkleProps {
  size?: AiSparkleSize;
  state?: AiSparkleState;
  className?: string;
}

const sizeClassBySize: Record<AiSparkleSize, string> = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-6",
};

// 별 3개: 큰 별 + 작은 별 2개 (Icon sparkles 와 같은 모양), phase = 한 바퀴 중 앞서 시작하는 비율
const sparkleParts = [
  { pathData: "M9 4l1.8 4.7L15.5 10.5l-4.7 1.8L9 17l-1.8-4.7L2.5 10.5l4.7-1.8z", phase: 0 },
  { pathData: "M18 4v5M15.5 6.5h5", phase: 0.33 },
  { pathData: "M17 15v5M14.5 17.5h5", phase: 0.66 },
] as const;

/** AI 표식 별: 커졌다 작아지며 도는 반짝임 (별마다 위상이 다름, 움직임 줄이기면 멈춤) */
export function AiSparkle({ size = "md", state = "idle", className }: AiSparkleProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      data-state={state}
      className={joinClassNames("seoulit-ai-sparkle shrink-0", sizeClassBySize[size], className)}
    >
      {sparkleParts.map((part) => (
        <path
          key={part.pathData}
          d={part.pathData}
          className="seoulit-ai-sparkle-part"
          style={{ "--seoulit-sparkle-phase": part.phase } as CSSProperties}
        />
      ))}
    </svg>
  );
}
