import type { ReactNode } from "react";
import { Icon } from "@/design/components/Icon";

interface OperatorPageHeaderProps {
  title: string;
  // 제목 아래 한 줄 (기간 · 분석한 영상 수 등)
  subtitle?: ReactNode;
  // 오른쪽 단추 자리
  actions?: ReactNode;
}

/** 운영자 화면 머리: 제목 + 한 줄 설명, 조작은 넓은 화면(lg 이상)에서만 오른쪽, 좁으면 아래 (가로 넘침 방지) */
export function OperatorPageHeader({
  title,
  subtitle,
  actions,
}: OperatorPageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-18 flex-col gap-2 border-b border-border bg-surface px-4 py-3 sm:px-7 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
      <div className="min-w-0">
        <h1 className="text-input font-extrabold! whitespace-nowrap text-text">
          {title}
        </h1>
        {subtitle !== undefined && (
          <p className="truncate text-xs text-text-muted">{subtitle}</p>
        )}
      </div>
      {actions !== undefined && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 lg:shrink-0">{actions}</div>
      )}
    </header>
  );
}

interface DownloadButtonProps {
  label: string;
  isDisabled: boolean;
  onDownloadRequested: () => void;
}

/** 내려받기 단추: 아래 화살표 + 형식 이름 (작은 둥근 네모, 선만) */
export function DownloadButton({
  label,
  isDisabled,
  onDownloadRequested,
}: DownloadButtonProps) {
  return (
    <button
      type="button"
      disabled={isDisabled}
      title={isDisabled ? "내려받을 목록이 없습니다" : "지금 보는 목록을 내려받습니다"}
      onClick={onDownloadRequested}
      className="inline-flex h-9 items-center gap-1.5 rounded-notice border border-border bg-surface px-3.25 text-[0.8125rem] font-bold whitespace-nowrap text-text transition-[border-color,transform] duration-(--seoulit-duration-fast) not-disabled:hover:border-text not-disabled:active:translate-y-px disabled:cursor-default disabled:opacity-40"
    >
      <Icon name="download" className="size-3.75" />
      {label}
    </button>
  );
}
