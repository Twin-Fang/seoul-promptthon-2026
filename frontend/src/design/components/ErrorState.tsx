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
    <InlineStatus
      tone="danger"
      action={
        retryLabel &&
        onRetryRequested && (
          <Button variant="outline" size="small" onClick={onRetryRequested}>
            {retryLabel}
          </Button>
        )
      }
    >
      {title} · <span className="text-text-muted">{message}</span>
    </InlineStatus>
  );
}
