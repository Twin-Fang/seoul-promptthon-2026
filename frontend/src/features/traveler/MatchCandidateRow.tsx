import type { MatchCandidate, MatchCandidateSource } from "@/api/seoulitApiTypes";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface MatchCandidateRowProps {
  candidate: MatchCandidate;
  // 화면 언어로 보여 줄 제목
  displayTitle: string;
  messages: TravelerMessages;
}

// 찾은 방법 > 칩 색: 의미=보라, 키워드=청록, 둘 다=분홍
const chipClassNameBySource: Record<MatchCandidateSource, string> = {
  VECTOR: "bg-tag-purple/10 text-tag-purple",
  KEYWORD: "bg-tag-teal/15 text-verified",
  BOTH: "bg-tag-pink/10 text-accent-text",
};

/** 후보 한 줄: 유사도 원형 링, 이름·주소, 찾은 방법 칩 (선택된 후보는 초록 배경) */
export function MatchCandidateRow({
  candidate,
  displayTitle,
  messages,
}: MatchCandidateRowProps) {
  const similarityPercent =
    candidate.similarity === null ? null : Math.round(candidate.similarity * 100);

  return (
    <li
      className={joinClassNames(
        "flex items-center gap-3 border-t border-border px-2 py-2.5 first:border-t-0",
        candidate.isChosen &&
          "rounded-card border-t-transparent bg-verified/10",
      )}
    >
      <span
        role="img"
        aria-label={
          similarityPercent === null
            ? messages.noSimilarityText
            : `${messages.similarityLabel} ${similarityPercent}%`
        }
        // 링 채움 = 유사도 (0~100%)
        style={{
          background: `conic-gradient(var(--color-tag-purple) ${similarityPercent ?? 0}%, var(--color-surface-strong) 0)`,
        }}
        className="relative flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-text tabular-nums"
      >
        <span
          className={joinClassNames(
            "absolute inset-1 flex items-center justify-center rounded-full",
            candidate.isChosen ? "bg-canvas" : "bg-surface",
          )}
        >
          {similarityPercent ?? "-"}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm font-semibold break-words text-text">
          {displayTitle}
          {candidate.isChosen && (
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-verified">
              <Icon name="check" className="size-3" />
              {messages.candidateChosenBadge}
            </span>
          )}
        </p>
        {displayTitle !== candidate.title && (
          <p className="text-xs break-words text-text-muted">{candidate.title}</p>
        )}
        {candidate.address && (
          <p className="text-xs break-words text-text-subtle">{candidate.address}</p>
        )}
      </div>
      <span
        className={joinClassNames(
          "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-bold whitespace-nowrap",
          chipClassNameBySource[candidate.source],
        )}
      >
        {messages.candidateSourceText[candidate.source] ?? candidate.source}
      </span>
    </li>
  );
}
