import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

export type InlineStatusTone = "info" | "success" | "warning" | "danger";

interface InlineStatusProps {
  tone: InlineStatusTone;
  // 보조 안내면 흐린 글자색
  isMuted?: boolean;
  children: ReactNode;
}

// 상태 점 색 (글자는 본문색 유지)
const dotClassNameByTone: Record<InlineStatusTone, string> = {
  info: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/** 한 줄 상태 안내: 상태 점 + 본문색 글자 (배경·테두리 없음) */
export function InlineStatus({
  tone,
  isMuted = false,
  children,
}: InlineStatusProps) {
  return (
    <p
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
      className={joinClassNames(
        "flex items-start gap-2 text-sm",
        isMuted ? "text-text-muted" : "text-text",
      )}
    >
      <span
        aria-hidden
        className={joinClassNames(
          "mt-1.5 size-2 shrink-0 rounded-full",
          dotClassNameByTone[tone],
        )}
      />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
