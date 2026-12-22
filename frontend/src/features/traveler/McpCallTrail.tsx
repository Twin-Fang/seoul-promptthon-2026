import type { ReactNode } from "react";
import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Collapsible } from "@/design/components/Collapsible";
import { Icon } from "@/design/components/Icon";
import { getMcpMessages, type SeoulitDataToolName } from "@/i18n/mcpMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toPlaceSource } from "./toPlaceSource";

interface McpCallTrailProps {
  place: AnalyzedPlace;
  // 처리 순서의 도구 (toPlaceMcpTools)
  toolNames: SeoulitDataToolName[];
  // 장소 대조 줄 아래에 펼쳐 볼 AI 판정 과정 (후보가 없으면 null)
  matchDecision: ReactNode;
  messages: TravelerMessages;
}

/** MCP 확인 과정: 접힌 줄(MCP 표시, 도구 수) > 도구별 줄(이름, 서버, 하는 일, 이 장소에서 나온 값) > 장소 대조 줄 아래 AI 판정 과정 */
export function McpCallTrail({ place, toolNames, matchDecision, messages }: McpCallTrailProps) {
  const mcpMessages = getMcpMessages(messages.uiLanguage);
  const resultMessages = getResultMessages(messages.uiLanguage);

  // 응답에 담긴 값만: 대조 결과와 확인한 출처, 공식 데이터 기준 시각, 재단 정보 조회 여부
  const toResultText = (toolName: SeoulitDataToolName): string | null => {
    if (toolName === "match_place") {
      const sourceNames = (place.verifiedSources ?? []).map((source) =>
        source === "visitSeoul" ? "Visit Seoul" : resultMessages.verifiedSourceChecks[source].title,
      );
      return [toPlaceSource(place, resultMessages).text, sourceNames.join(", ")].filter(Boolean).join(" · ");
    }
    if (toolName === "get_place") {
      return place.official?.sourceFetchedAt
        ? messages.formatSourceFetchedAt(formatSeoulDateTime(place.official.sourceFetchedAt))
        : null;
    }
    if (toolName === "get_official_info") {
      return mcpMessages.officialInfoLoadedText;
    }
    return null;
  };

  return (
    <Collapsible
      summary={
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tag-teal/10 text-tag-teal">
            <Icon name="link" className="size-4" />
          </span>
          <span className="shrink-0 whitespace-nowrap">{mcpMessages.trailTitle}</span>
          <span className="ml-auto min-w-0 truncate text-xs font-normal text-text-subtle">
            {mcpMessages.formatTrailToolCount(toolNames.length)}
          </span>
        </span>
      }
    >
      <div className="flex flex-col gap-3 pt-3">
        <p className="text-xs text-text-subtle">{mcpMessages.trailNote}</p>
        <ol className="flex flex-col">
          {toolNames.map((toolName, toolIndex) => {
            const resultText = toResultText(toolName);
            return (
              <li key={toolName} className="relative flex gap-3 pb-4 last:pb-0">
                {/* 줄 사이 세로선 */}
                {toolIndex < toolNames.length - 1 && (
                  <span aria-hidden className="absolute top-7 bottom-0 left-3.5 w-px bg-border" />
                )}
                <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-tag-teal text-xs font-bold text-on-photo">
                  {toolIndex + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <code className="font-mono text-sm font-semibold text-text">{toolName}</code>
                    <span className="text-xs text-text-subtle">{mcpMessages.serverName}</span>
                  </p>
                  <p className="text-sm text-text-muted">{mcpMessages.toolPurposes[toolName]}</p>
                  {resultText && (
                    <p className="flex items-center gap-1.5 text-sm font-medium text-text">
                      <Icon name="check" className="size-3.5 shrink-0 text-tag-teal" />
                      <span className="min-w-0 break-words">{resultText}</span>
                    </p>
                  )}
                  {toolName === "match_place" && matchDecision && (
                    <div className="mt-2 rounded-field bg-surface p-4">{matchDecision}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Collapsible>
  );
}
