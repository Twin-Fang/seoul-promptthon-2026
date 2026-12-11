import { ExternalLink } from "@/design/components/ExternalLink";
import { Skeleton } from "@/design/components/Skeleton";
import type { RelatedContentView } from "./useRelatedContent";

// 같은 콘텐츠로 판정된 항목의 관계 값
const SAME_RELATION = "same";

interface RelatedContentViewProps {
  relatedContentView: RelatedContentView;
}

/** "비짓서울에 있는 것 같음" 안내: 같은 콘텐츠로 판정된 항목이 있을 때만 (목록에서 빼지 않고 확인을 부탁) */
export function SameContentNote({
  relatedContentView,
}: RelatedContentViewProps) {
  if (relatedContentView.phase !== "ready") {
    return null;
  }
  const sameItem = relatedContentView.items.find(
    (item) => item.relation === SAME_RELATION,
  );
  if (sameItem === undefined) {
    return null;
  }
  return (
    <p
      role="note"
      className="rounded-field border border-accent-text p-3 text-sm text-text"
    >
      <strong className="block text-accent-text">
        비짓서울에 있는 것 같음, 확인해 주세요
      </strong>
      {sameItem.title}
    </p>
  );
}

/** 관련 비짓서울 콘텐츠 목록: 찾는 중이면 뼈대, 없음·조회 불가·시간 초과면 칸을 숨김 */
export function RelatedContentList({
  relatedContentView,
}: RelatedContentViewProps) {
  if (relatedContentView.phase === "hidden") {
    return null;
  }
  return (
    <section>
      <h3 className="label-caps mb-2">관련 비짓서울 콘텐츠</h3>
      {relatedContentView.phase === "loading" ? (
        <div
          role="status"
          aria-label="관련 콘텐츠 찾는 중"
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
        </div>
      ) : (
        <ul className="flex flex-col">
          {relatedContentView.items.map((item) => (
            <li key={item.id} className="border-b border-border py-2.5">
              <p className="font-semibold break-words text-text">
                <ExternalLink externalUrl={item.url}>{item.title}</ExternalLink>
              </p>
              <p className="text-sm text-text-muted">{item.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
