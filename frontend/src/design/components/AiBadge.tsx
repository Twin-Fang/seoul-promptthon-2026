import { Icon } from "./Icon";
import { joinClassNames } from "../joinClassNames";

interface AiBadgeProps {
  // AI 가 만든 결과의 종류 (예: "AI 요약", "AI 추천")
  label: string;
  className?: string;
}

/** AI 가 만든 결과 앞에 붙는 표식: 반짝임 아이콘 + 짧은 이름, 옅은 강조색 바탕 (AI 결과는 모두 이 표식으로 통일) */
export function AiBadge({ label, className }: AiBadgeProps) {
  return (
    <span
      className={joinClassNames(
        "inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap text-accent-text",
        className,
      )}
    >
      <Icon name="sparkles" className="size-3.5" />
      {label}
    </span>
  );
}
