"use client";

import { useEffect, useRef, useState } from "react";
import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { DetailSection } from "./DetailSection";
import { toKoreanNeighborhoodName } from "./neighborhoodLabel";
import type { RelatedContentView } from "./relatedContentQueue";
import { RelatedContentList, SameContentNote } from "./RelatedContentSection";
import { VisitSeoulStatusBadge } from "../VisitSeoulStatusBadge";
import { EvidenceVideos, LanguageBars } from "./TodoDetailLists";
import { toDottedDate, toTodoViewCountText } from "./todoFormatters";
import { findLatestPublishedOn } from "./todoMetrics";
import type { TodoListKind } from "./todoFilter";
import type { TodoStatus } from "./todoStatus";
import { TodoResolveForm } from "./TodoResolveForm";

interface TodoDrawerProps {
  // 열어 본 장소 (null 이면 닫힘, 닫히는 동안은 마지막 내용을 유지)
  item: TodoItem | null;
  status: TodoStatus;
  // 새로 만들기만: 표와 같은 후보 조회 답 (다시 묻지 않음), 그 밖은 null
  relatedContentView: RelatedContentView | null;
  // 처리 구역이 보내는 목록 종류 (같은 장소가 다른 목록에도 있어 종류별로 처리)
  kind: TodoListKind;
  // 처리를 마치면 호출 (목록을 다시 불러오고 서랍을 닫음)
  onResolved: () => void;
  onCloseRequested: () => void;
}

/** 글을 쓰는 중인 칸에서 누른 키인지 (검색칸에서 Esc 는 서랍을 닫지 않음) */
function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

/** 수치 한 칸: 작은 이름 + 굵은 값 */
function DetailFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 py-2.5 not-first:border-l not-first:border-border not-first:pl-4">
      <dt className="text-xs text-text-muted">{label}</dt>
      <dd className="text-lg font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

/** 오른쪽 서랍: 오른쪽에서 슬라이드 인/아웃, 닫기 단추와 Esc 로 닫음 (사실 목록, 근거 영상, 비슷한 비짓서울 콘텐츠) */
export function TodoDrawer({
  item,
  status,
  relatedContentView,
  kind,
  onResolved,
  onCloseRequested,
}: TodoDrawerProps) {
  const isOpen = item !== null;
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // 닫히는 동안에도 내용이 사라지지 않게 마지막 값을 들고 있음
  const [shownItem, setShownItem] = useState<TodoItem | null>(item);
  if (item !== null && item !== shownItem) {
    setShownItem(item);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    closeButtonRef.current?.focus({ preventScroll: true });
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape" && !isTypingTarget(keyboardEvent.target)) {
        onCloseRequested();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onCloseRequested]);

  const content = item ?? shownItem;
  const latestPublishedOn = content === null ? null : findLatestPublishedOn(content);
  return (
    <aside
      aria-label={content === null ? "상세" : `${content.displayName} 상세`}
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={joinClassNames(
        "fixed inset-y-0 right-0 z-40 flex w-full max-w-sheet flex-col border-l border-border bg-surface shadow-float transition-transform duration-(--seoulit-duration-slow) ease-out",
        isOpen ? "translate-x-0" : "translate-x-full",
      )}
    >
      {content !== null && (
        <>
          <header className="flex items-start gap-3 border-b border-border px-5.5 pt-4.5 pb-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-text-muted">
                {[
                  content.areaHint === null ? null : toKoreanNeighborhoodName(content.areaHint),
                  content.category === null
                    ? null
                    : toCategoryName(content.category, "ko"),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <h2 className="text-lead leading-snug font-black! break-words text-text">
                {content.displayName}
              </h2>
              <div className="mt-2">
                <VisitSeoulStatusBadge status={status} />
              </div>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="상세 닫기"
              onClick={onCloseRequested}
              className="grid size-8 shrink-0 place-items-center rounded-control border border-border text-text transition-colors duration-(--seoulit-duration-fast) hover:border-text"
            >
              <Icon name="close" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5.5 pb-8 text-sm">
            {relatedContentView !== null && (
              <SameContentNote relatedContentView={relatedContentView} />
            )}
            <DetailSection title="왜 할 일인가요">
              <p className="text-[0.96875rem] leading-relaxed font-semibold break-words text-text">
                {content.why}
              </p>
            </DetailSection>
            <dl className="mt-4.5 flex border-y border-border">
              <DetailFact
                label="총 조회수"
                value={toTodoViewCountText(content)}
              />
              <DetailFact label="나온 영상" value={`${content.videoCount}개`} />
              {latestPublishedOn !== null && (
                <DetailFact
                  label="최근 영상"
                  value={toDottedDate(latestPublishedOn)}
                />
              )}
            </dl>
            {content.visitSeoulUrl !== null && (
              <p className="mt-3 text-sm">
                <ExternalLink externalUrl={content.visitSeoulUrl}>
                  비짓서울에서 보기
                </ExternalLink>
              </p>
            )}
            {Object.keys(content.videoCountByLanguage).length > 0 && (
              <DetailSection title="영상 언어별 수">
                <LanguageBars videoCountByLanguage={content.videoCountByLanguage} />
              </DetailSection>
            )}
            <DetailSection
              title={`근거 영상 · 전체 ${content.videoCount}개 중 ${content.videos.length}개`}
            >
              <EvidenceVideos videos={content.videos} />
            </DetailSection>
            {relatedContentView !== null && (
              <RelatedContentList relatedContentView={relatedContentView} />
            )}
          </div>
          <TodoResolveForm key={`${kind}-${content.placeKey}`} item={content} kind={kind} onResolved={onResolved} />
        </>
      )}
    </aside>
  );
}
