/** 프롬프트 원문 표시 (줄바꿈 유지, 길면 안에서 스크롤) */
export function PromptText({ text }: { text: string }) {
  return (
    <pre className="mt-2 max-h-80 overflow-auto rounded-panel border border-border bg-surface-muted p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-text">
      {text}
    </pre>
  );
}
