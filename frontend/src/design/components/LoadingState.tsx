interface LoadingStateProps {
  message: string;
}

/** 로딩 상태: 점 3개와 한 줄 문구 */
export function LoadingState({ message }: LoadingStateProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <div aria-hidden className="flex gap-2">
        <span className="size-2.5 rounded-full bg-accent animate-progress-pulse" />
        <span className="size-2.5 rounded-full bg-accent animate-progress-pulse [animation-delay:200ms]" />
        <span className="size-2.5 rounded-full bg-accent animate-progress-pulse [animation-delay:400ms]" />
      </div>
      <p className="text-sm text-text-muted">{message}</p>
    </div>
  );
}
