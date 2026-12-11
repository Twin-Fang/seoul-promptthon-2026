"use client";

import { useEffect, useRef } from "react";
import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import {
  officialLanguageEditionCodes,
  toKoreanLanguageName,
} from "@/core/languageLabels";
import { Badge } from "@/design/components/Badge";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Icon } from "@/design/components/Icon";
import { DetailSection } from "./DetailSection";
import type { RelatedContentView } from "./relatedContentQueue";
import { RelatedContentList, SameContentNote } from "./RelatedContentSection";
import { EvidenceVideos, LanguageBars } from "./TodoDetailLists";
import type { TodoListKind } from "./todoFilter";
import { formatCompactViewCount, toDottedDate } from "./todoFormatters";
import { todoListLabelByKind } from "./todoLabels";

interface TodoDetailPanelProps {
  kind: TodoListKind;
  item: TodoItem;
  // 새로 만들 콘텐츠만: 표와 같은 관련 콘텐츠 답 (다시 묻지 않음), 그 밖은 null
  relatedContentView: RelatedContentView | null;
  onCloseRequested: () => void;
}

/** 글을 쓰는 중인 칸에서 누른 키인지 (검색칸에서 Esc 는 패널을 닫지 않음) */
function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

/** 비짓서울 언어판 9개: 빠진 언어는 주홍 면 배지, 있는 언어는 보조 글자 */
function EditionLanguages({ missingLanguages }: { missingLanguages: string[] }) {
  return (
    <ul className="flex flex-col">
      {officialLanguageEditionCodes.map((languageCode) => (
        <li
          key={languageCode}
          className="flex items-center justify-between border-b border-border py-1.75 text-sm"
        >
          {toKoreanLanguageName(languageCode)}
          {missingLanguages.includes(languageCode) ? (
            <Badge tone="alertSolid">없음</Badge>
          ) : (
            <span className="text-text-muted">있음</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 수치 한 칸: 작은 이름 + 큰 굵은 값 */
function DetailFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 py-2.5 not-first:border-l not-first:border-border not-first:pl-4">
      <dt className="text-xs text-text-muted">{label}</dt>
      <dd className="text-lg font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

/** 할 일 상세 패널(오른쪽에 붙음): 같은 콘텐츠 안내, 이유, 수치, 영상 언어, (번역 보강은 언어판), 근거 영상, 관련 콘텐츠. Esc 로 닫음 */
export function TodoDetailPanel({
  kind,
  item,
  relatedContentView,
  onCloseRequested,
}: TodoDetailPanelProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // 열리면 닫기 단추로 초점 (키보드로 바로 닫거나 안을 읽을 수 있게)
  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape" && !isTypingTarget(keyboardEvent.target)) {
        onCloseRequested();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCloseRequested]);

  const subText = [
    item.areaHint,
    item.category === null ? null : toCategoryName(item.category, "ko"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <aside
      aria-label={`${item.displayName} 상세`}
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sheet flex-col border-l border-border bg-surface shadow-float lg:w-102 lg:max-w-none lg:shadow-none"
    >
      <header className="flex items-start gap-3 border-b border-border px-5.5 pt-4.5 pb-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-text-muted">
            {todoListLabelByKind[kind]}
            {subText !== "" && ` · ${subText}`}
          </p>
          <h2 className="text-lead leading-snug font-black! break-words text-text">
            {item.displayName}
          </h2>
          {item.isRegistered && (
            <div className="mt-2">
              <Badge tone="verified">등록됨</Badge>
            </div>
          )}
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
        <DetailSection title="왜 올라왔나요">
          <p className="text-[0.96875rem] leading-relaxed font-semibold break-words text-text">
            {item.why}
          </p>
        </DetailSection>
        <dl className="mt-4.5 flex border-y border-border">
          <DetailFact label="조회수" value={formatCompactViewCount(item.viewCount)} />
          <DetailFact label="나온 영상" value={`${item.videoCount}개`} />
          {item.lastUpdatedOn !== null && (
            <DetailFact
              label="마지막 수정일"
              value={toDottedDate(item.lastUpdatedOn)}
            />
          )}
        </dl>
        {item.visitSeoulUrl !== null && (
          <p className="mt-3 text-sm">
            <ExternalLink externalUrl={item.visitSeoulUrl}>
              비짓서울에서 보기
            </ExternalLink>
          </p>
        )}
        {Object.keys(item.videoCountByLanguage).length > 0 && (
          <DetailSection title="영상 언어">
            <LanguageBars videoCountByLanguage={item.videoCountByLanguage} />
          </DetailSection>
        )}
        {kind === "translate" && (
          <DetailSection title="비짓서울 언어판">
            <EditionLanguages missingLanguages={item.missingLanguages} />
          </DetailSection>
        )}
        <DetailSection
          title={`근거 영상 · 전체 ${item.videoCount}개 중 ${item.videos.length}개`}
        >
          <EvidenceVideos videos={item.videos} />
        </DetailSection>
        {relatedContentView !== null && (
          <RelatedContentList relatedContentView={relatedContentView} />
        )}
      </div>
    </aside>
  );
}
