import type { ReactNode } from "react";
import type {
  LanguageGapPlace,
  MissingFromVisitSeoulPlace,
} from "@/api/seoulitApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { Badge } from "@/design/components/Badge";
import { StatusSeal } from "@/design/components/StatusSeal";

interface PlaceTodoListsProps {
  missingFromVisitSeoul: MissingFromVisitSeoulPlace[];
  languageGaps: LanguageGapPlace[];
}

interface TodoListProps {
  title: string;
  nextAction: string;
  description: string;
  placeCount: number;
  children: ReactNode;
}

/** 할 일 목록 1개: 제목 + 건수, 다음 행동, 목록 (행 아래 실선) */
function TodoList({
  title,
  nextAction,
  description,
  placeCount,
  children,
}: TodoListProps) {
  return (
    <div>
      <h3 className="flex flex-wrap items-baseline gap-2 font-display text-lg font-semibold text-text">
        {title}
        <span className="font-mono text-base text-accent-text tabular-nums">
          {placeCount}곳
        </span>
      </h3>
      <p className="label-caps mt-1.5">{nextAction}</p>
      <p className="mt-1 text-sm text-text-muted">{description}</p>
      {placeCount === 0 ? (
        <p className="mt-4 text-sm text-text-muted">
          이번 주에는 해당하는 곳이 없습니다
        </p>
      ) : (
        <ul className="mt-3 flex flex-col border-t border-text">
          {children}
        </ul>
      )}
    </div>
  );
}

/** 할 일 목록 2개: 자동 대조에서 찾지 못한 곳(검수 필요 인장), 관심 높은데 언어판이 빈 곳 */
export function PlaceTodoLists({
  missingFromVisitSeoul,
  languageGaps,
}: PlaceTodoListsProps) {
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      <TodoList
        title="자동 대조에서 찾지 못한 곳"
        nextAction="신규 콘텐츠 후보"
        description="비짓서울에 없다는 뜻이 아니라 자동 대조가 실패했을 수 있습니다. 실무자 확인이 필요합니다."
        placeCount={missingFromVisitSeoul.length}
      >
        {missingFromVisitSeoul.map((place) => (
          <li
            key={place.placeKey}
            className="flex min-h-12 items-center justify-between gap-3 border-b border-border py-2"
          >
            <span className="min-w-0 text-sm font-semibold break-words text-text">
              {place.displayName}
            </span>
            <span className="flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
              <span className="font-mono text-xs text-text-muted tabular-nums">
                관심점수 {place.interestScore.toFixed(1)} · 영상{" "}
                {place.videoCount}건
              </span>
              <StatusSeal tone="review" label="검수 필요" />
            </span>
          </li>
        ))}
      </TodoList>

      <TodoList
        title="관심 높은데 언어판이 빈 곳"
        nextAction="번역 우선순위"
        description="외국인 관심은 확인됐지만 비짓서울 공식 페이지가 없는 언어입니다."
        placeCount={languageGaps.length}
      >
        {languageGaps.map((place) => (
          <li
            key={place.placeKey}
            className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border py-2"
          >
            <span className="min-w-0 text-sm font-semibold break-words text-text">
              {place.displayName}
              <span className="ml-2 font-medium text-text-muted tabular-nums">
                관심점수 {place.interestScore.toFixed(1)}
              </span>
            </span>
            <span className="flex flex-wrap gap-1">
              {place.missingLanguages.map((languageCode) => (
                <Badge key={languageCode} tone="outline" title={languageCode}>
                  {toKoreanLanguageName(languageCode)}
                </Badge>
              ))}
            </span>
          </li>
        ))}
      </TodoList>
    </div>
  );
}
