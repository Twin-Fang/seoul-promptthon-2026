import { AiBadge } from "@/design/components/AiBadge";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Skeleton } from "@/design/components/Skeleton";
import type { RelatedItem } from "@/api/seoulitOperatorApiTypes";
import type { RelatedContentView } from "./relatedContentQueue";
import { DetailSection } from "./DetailSection";

// 같은 콘텐츠로 판정된 항목의 관계 값
const SAME_RELATION = "same";

interface RelatedContentViewProps {
  relatedContentView: RelatedContentView;
}

function findSameItem(view: RelatedContentView): RelatedItem | undefined {
  return view.phase === "ready"
    ? view.items.find((item) => item.relation === SAME_RELATION)
    : undefined;
}

/** 표의 "비짓서울" 칸: 확인 중 / 같은 것 같음(주홍) / 관련 콘텐츠 제목 / 없음 / 확인하지 못함 */
export function RelatedContentCell({
  relatedContentView,
}: RelatedContentViewProps) {
  const sameItem = findSameItem(relatedContentView);
  if (sameItem !== undefined) {
    return (
      <span className="inline-block text-xs leading-snug font-bold text-accent-text">
        비짓서울에 있는 것 같음
        <span className="block font-medium">확인해 주세요</span>
      </span>
    );
  }
  switch (relatedContentView.phase) {
    case "loading":
      return <span className="text-text-muted">확인 중</span>;
    case "ready":
      return (
        <>
          <span className="block text-xs text-text-muted">관련 콘텐츠</span>
          <span className="break-words">{relatedContentView.items[0].title}</span>
        </>
      );
    case "empty":
      return <span className="text-text-muted">관련 콘텐츠 없음</span>;
    case "hidden":
      return <span className="text-text-muted">확인하지 못함</span>;
  }
}

/** "비짓서울에 있는 것 같음" 안내: 같은 콘텐츠로 판정된 항목이 있을 때만 (목록에서 빼지 않고 확인을 부탁, 색 면 없이 선만) */
export function SameContentNote({
  relatedContentView,
}: RelatedContentViewProps) {
  const sameItem = findSameItem(relatedContentView);
  if (sameItem === undefined) {
    return null;
  }
  return (
    <p
      role="note"
      className="mt-5 rounded-input border-2 border-accent px-3.5 py-3 text-sm text-text"
    >
      <strong className="block text-accent-text">
        비짓서울에 있는 것 같음, 확인해 주세요
      </strong>
      {sameItem.title}
    </p>
  );
}

/** 관련 비짓서울 콘텐츠 목록: 찾는 중이면 뼈대, 없으면 한 줄, 확인하지 못했으면 칸을 숨김 */
export function RelatedContentList({
  relatedContentView,
}: RelatedContentViewProps) {
  if (relatedContentView.phase === "hidden") {
    return null;
  }
  return (
    <DetailSection title="비슷한 비짓서울 콘텐츠">
      <AiBadge label="AI 추천" sparkleState="idle" className="mb-2" />
      <p className="mb-2 text-xs text-text-muted">
        같은 곳이라고 단정하지 않습니다. 담당자가 직접 확인해 주세요.
      </p>
      {relatedContentView.phase === "loading" && (
        <div
          role="status"
          aria-label="관련 콘텐츠 찾는 중"
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
        </div>
      )}
      {relatedContentView.phase === "empty" && (
        <p className="text-sm text-text-muted">
          관련된 콘텐츠를 찾지 못했습니다.
        </p>
      )}
      {relatedContentView.phase === "ready" && (
        <ul className="flex flex-col gap-2">
          {relatedContentView.items.map((item) => (
            <li
              key={item.id}
              className="rounded-input border border-border px-3.5 py-3"
            >
              <p className="font-bold break-words text-text">
                <ExternalLink externalUrl={item.url}>{item.title}</ExternalLink>
              </p>
              <p className="text-xs text-text-muted">{item.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </DetailSection>
  );
}
