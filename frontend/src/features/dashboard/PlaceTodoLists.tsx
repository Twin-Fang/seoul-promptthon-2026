import type { ReactNode } from "react";
import type {
  LanguageGapPlace,
  MissingFromVisitSeoulPlace,
} from "@/api/seoulitApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { Badge } from "@/design/components/Badge";
import { Card } from "@/design/components/Card";

interface PlaceTodoListsProps {
  missingFromVisitSeoul: MissingFromVisitSeoulPlace[];
  languageGaps: LanguageGapPlace[];
}

interface TodoListCardProps {
  title: string;
  nextAction: string;
  description: string;
  placeCount: number;
  children: ReactNode;
}

/** 할 일 카드 1개: 제목, 다음 행동, 건수, 목록 */
function TodoListCard({
  title,
  nextAction,
  description,
  placeCount,
  children,
}: TodoListCardProps) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-text">{title}</h3>
          <p className="text-sm font-semibold text-accent">→ {nextAction}</p>
        </div>
        <Badge tone="accent">{placeCount}곳</Badge>
      </div>
      <p className="mt-2 text-xs text-text-muted">{description}</p>
      {placeCount === 0 ? (
        <p className="mt-4 text-sm text-text-subtle">이번 주에는 해당하는 곳이 없습니다</p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-border">{children}</ul>
      )}
    </Card>
  );
}

/** 할 일 목록 2개: 자동 대조에서 찾지 못한 곳, 관심 높은데 언어판이 빈 곳 */
export function PlaceTodoLists({
  missingFromVisitSeoul,
  languageGaps,
}: PlaceTodoListsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <TodoListCard
        title="자동 대조에서 찾지 못한 곳"
        nextAction="신규 콘텐츠 후보"
        description="비짓서울에 없다는 뜻이 아니라 자동 대조가 실패했을 수 있습니다. 실무자 확인이 필요합니다."
        placeCount={missingFromVisitSeoul.length}
      >
        {missingFromVisitSeoul.map((place) => (
          <li
            key={place.placeKey}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <span className="min-w-0 text-sm font-semibold break-words text-text">
              {place.displayName}
            </span>
            <span className="shrink-0 text-xs text-text-muted tabular-nums">
              관심점수 {place.interestScore.toFixed(1)} · 영상{" "}
              {place.videoCount}건
            </span>
          </li>
        ))}
      </TodoListCard>

      <TodoListCard
        title="관심 높은데 언어판이 빈 곳"
        nextAction="번역 우선순위"
        description="외국인 관심은 확인됐지만 비짓서울 공식 페이지가 없는 언어입니다."
        placeCount={languageGaps.length}
      >
        {languageGaps.map((place) => (
          <li
            key={place.placeKey}
            className="flex flex-wrap items-center justify-between gap-2 py-2.5"
          >
            <span className="min-w-0 text-sm font-semibold break-words text-text">
              {place.displayName}
              <span className="ml-2 text-xs font-normal text-text-muted tabular-nums">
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
      </TodoListCard>
    </div>
  );
}
