import { Button } from "./Button";
import { InlineStatus } from "./InlineStatus";

interface ErrorStateProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetryRequested?: () => void;
}

/** 오류 상태: 한 줄 안내(무엇이 안 됐는지 · 원인)와 다시 시도 버튼 */
export function ErrorState({
  title,
  message,
  retryLabel,
  onRetryRequested,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <InlineStatus tone="danger">
        {title} · <span className="text-text-muted">{message}</span>
      </InlineStatus>
      {retryLabel && onRetryRequested && (
        <Button variant="secondary" size="small" onClick={onRetryRequested}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
