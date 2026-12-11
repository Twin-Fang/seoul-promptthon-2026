import type { MatchCandidate, RetrievalMode } from "@/api/seoulitApiTypes";
import { Collapsible } from "@/design/components/Collapsible";
import { Icon } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { MatchCandidateRow } from "./MatchCandidateRow";
import { MatchDecisionSteps } from "./MatchDecisionSteps";
import { toMatchDecisionStepFacts } from "./toMatchDecisionStepFacts";

interface MatchDecisionProps {
  matchCandidates: MatchCandidate[];
  retrievalMode: RetrievalMode | undefined;
  // 영상에서 읽은 장소 이름 (4단계 줄 첫 칸)
  placeName: string;
  // 고른 후보의 화면 언어 공식 제목 (대조된 장소만, 없으면 후보 제목 그대로)
  chosenOfficialTitle: string | null;
  messages: TravelerMessages;
}

/** AI 판정 과정: 접힌 줄(별 아이콘, 검색 방식) > 4단계 줄 > 후보 목록 */
export function MatchDecision({
  matchCandidates,
  retrievalMode,
  placeName,
  chosenOfficialTitle,
  messages,
}: MatchDecisionProps) {
  // 후보 제목은 검색한 언어 그대로 옴 > 고른 후보만 화면 언어 제목을 알 수 있음
  const toCandidateTitle = (candidate: MatchCandidate) =>
    candidate.isChosen && chosenOfficialTitle !== null
      ? chosenOfficialTitle
      : candidate.title;
  const stepFacts = toMatchDecisionStepFacts(matchCandidates);

  return (
    <Collapsible
      summary={
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-brand ring-1 ring-border">
            <Icon name="star" isFilled className="size-4" />
          </span>
          <span className="shrink-0 whitespace-nowrap">{messages.matchDecisionTitle}</span>
          {retrievalMode && (
            <span className="ml-auto min-w-0 truncate text-xs font-normal text-text-subtle">
              {messages.retrievalModeText[retrievalMode] ?? retrievalMode}
            </span>
          )}
        </span>
      }
    >
      <div className="pt-3">
        <MatchDecisionSteps
          placeName={placeName}
          stepFacts={stepFacts}
          messages={messages}
        />
        <ul className="flex flex-col">
          {matchCandidates.map((candidate) => (
            <MatchCandidateRow
              key={candidate.contentId}
              candidate={candidate}
              displayTitle={toCandidateTitle(candidate)}
              messages={messages}
            />
          ))}
        </ul>
        {!stepFacts.hasChosen && (
          <p className="pt-3 text-sm text-text-muted">
            {messages.noCandidateChosenText}
          </p>
        )}
      </div>
    </Collapsible>
  );
}
