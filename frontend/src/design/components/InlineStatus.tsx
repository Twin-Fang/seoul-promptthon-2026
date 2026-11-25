import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

export type InlineStatusTone = "info" | "success" | "warning" | "danger";

interface InlineStatusProps {
  tone: InlineStatusTone;
  // 보조 안내면 흐린 글자색
  isMuted?: boolean;
  // 오른쪽 행동 (다시 시도 버튼 등)
  action?: ReactNode;
  children: ReactNode;
}

// 상태 점: info 빈 잉크 원, success 초록, warning 빈 주홍 원, danger 주홍 (글자는 본문색 유지)
const dotClassNameByTone: Record<InlineStatusTone, string> = {
  info: "border border-border-strong",
  success: "bg-verified",
  warning: "border-2 border-accent-text",
  danger: "bg-accent",
};

/** 한 줄 상태 안내: 상태 점 + 본문색 글자 + 선택 행동 (배경·테두리 없음) */
export function InlineStatus({
  tone,
  isMuted = false,
  action,
  children,
}: InlineStatusProps) {
  return (
    <div className="flex animate-fade flex-wrap items-center gap-x-3 gap-y-2">
      <p
        role={tone === "danger" || tone === "warning" ? "alert" : "status"}
        className={joinClassNames(
          "flex min-w-0 items-start gap-2 text-sm",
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
      {action}
    </div>
  );
}
