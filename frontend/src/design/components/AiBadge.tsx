import { AiSparkle, type AiSparkleState } from "./AiSparkle";
import { Icon } from "./Icon";
import { joinClassNames } from "../joinClassNames";

interface AiBadgeProps {
  // AI 가 만든 결과의 종류 (예: "AI 요약", "AI 추천")
  label: string;
  // 주면 별이 움직임 (idle 대기, generating 생성 중), 안 주면 멈춘 별
  sparkleState?: AiSparkleState;
  className?: string;
}

/** AI 가 만든 결과 앞에 붙는 표식: 반짝임 아이콘 + 짧은 이름, 옅은 강조색 바탕 (AI 결과는 모두 이 표식으로 통일) */
export function AiBadge({ label, sparkleState, className }: AiBadgeProps) {
  return (
    <span
      className={joinClassNames(
        "inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap text-accent-text",
        className,
      )}
    >
      {sparkleState === undefined ? <Icon name="sparkles" className="size-3.5" /> : <AiSparkle size="sm" state={sparkleState} />}
      {label}
    </span>
  );
}
