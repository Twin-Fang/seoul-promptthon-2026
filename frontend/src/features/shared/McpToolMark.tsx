import { joinClassNames } from "@/design/joinClassNames";
import type { SeoulitDataToolName } from "@/i18n/mcpMessages";

interface McpToolMarkProps {
  toolNames: SeoulitDataToolName[];
  // 읽기 도구용 이름 ("MCP 도구")
  label: string;
  className?: string;
}

/** 작은 출처 표시: "MCP" 알약 + 도구 이름 (도구가 없으면 그리지 않음) */
export function McpToolMark({ toolNames, label, className }: McpToolMarkProps) {
  if (toolNames.length === 0) {
    return null;
  }
  return (
    <span className={joinClassNames("inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-none text-text-subtle", className)}>
      <span className="sr-only">{label}</span>
      <span aria-hidden className="rounded-full bg-tag-teal/10 px-1.5 py-0.5 font-bold tracking-compact text-tag-teal">
        MCP
      </span>
      {toolNames.map((toolName) => (
        <code key={toolName} className="font-mono">
          {toolName}
        </code>
      ))}
    </span>
  );
}
