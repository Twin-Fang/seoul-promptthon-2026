import type { MatchCandidate, RetrievalMode } from "@/api/seoulitApiTypes";
import { formatPercent } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { Collapsible } from "@/design/components/Collapsible";
import { MeterBar } from "@/design/components/MeterBar";
import { StatusSeal } from "@/design/components/StatusSeal";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface MatchDecisionProps {
  matchCandidates: MatchCandidate[];
  retrievalMode: RetrievalMode | undefined;
  messages: TravelerMessages;
}

/** AI 판정 과정: 판정 단계에 넘긴 후보 목록(찾은 방법, 유사도 막대, 선택 여부)과 검색 방식 */
export function MatchDecision({
  matchCandidates,
  retrievalMode,
  messages,
}: MatchDecisionProps) {
  const hasChosenCandidate = matchCandidates.some(
    (candidate) => candidate.isChosen,
  );

  return (
    <Collapsible
      summary={
        <span className="flex flex-wrap items-center gap-2">
          {messages.matchDecisionTitle}
          {retrievalMode && (
            <Badge tone="neutral">
              {messages.retrievalModeText[retrievalMode] ?? retrievalMode}
            </Badge>
          )}
        </span>
      }
    >
      <ul className="flex flex-col pt-2">
        {matchCandidates.map((candidate) => (
          <li
            key={candidate.contentId}
            className="grid grid-cols-1 items-center gap-x-4 gap-y-1 border-b border-border py-2.5 text-sm last:border-b-0 sm:grid-cols-[1fr_auto_9rem]"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold break-words text-text">
                {candidate.title}
                {candidate.isChosen && (
                  <StatusSeal tone="verified" label={messages.candidateChosenBadge} />
                )}
              </p>
              {candidate.address && (
                <p className="text-xs break-words text-text-muted">
                  {candidate.address}
                </p>
              )}
            </div>
            <Badge tone={candidate.source === "KEYWORD" ? "outline" : "ink"}>
              {messages.candidateSourceText[candidate.source] ?? candidate.source}
            </Badge>
            {candidate.similarity === null ? (
              <span className="text-xs text-text-muted">
                {messages.noSimilarityText}
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <MeterBar
                  fillRatio={candidate.similarity}
                  label={`${messages.similarityLabel} ${formatPercent(candidate.similarity)}`}
                />
                <span className="w-9 shrink-0 text-right font-mono text-xs font-semibold text-text tabular-nums">
                  {formatPercent(candidate.similarity)}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!hasChosenCandidate && (
        <p className="pt-3 text-sm text-text-muted">
          {messages.noCandidateChosenText}
        </p>
      )}
    </Collapsible>
  );
}
