"use client";

import { useEffect, type ReactNode } from "react";
import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import {
  officialLanguageEditionCodes,
  toKoreanLanguageName,
} from "@/core/languageLabels";
import { formatCount } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { BarList } from "@/design/components/BarList";
import { Button } from "@/design/components/Button";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Icon } from "@/design/components/Icon";
import { RelatedContentList, SameContentNote } from "./RelatedContentSection";
import type { TodoListKind } from "./todoFilter";
import { todoListLabelByKind } from "./todoLabels";
import { useRelatedContent } from "./useRelatedContent";

interface TodoDetailPanelProps {
  kind: TodoListKind;
  item: TodoItem;
  onCloseRequested: () => void;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h3 className="label-caps mb-2">{title}</h3>
      {children}
    </section>
  );
}

/** 비짓서울 언어판 9개: 빠진 언어는 주홍 점선 배지, 있는 언어는 보조 글자 */
function EditionLanguages({
  missingLanguages,
}: {
  missingLanguages: string[];
}) {
  return (
    <ul className="flex flex-col">
      {officialLanguageEditionCodes.map((languageCode) => (
        <li
          key={languageCode}
          className="flex items-center justify-between border-b border-border py-1.5 text-sm"
        >
          {toKoreanLanguageName(languageCode)}
          {missingLanguages.includes(languageCode) ? (
            <Badge tone="alert">없음</Badge>
          ) : (
            <span className="text-text-muted">있음</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 근거 영상 목록: 제목(링크)·채널, 조회수·언어·게시일, 근거 구절 */
function EvidenceVideos({ item }: { item: TodoItem }) {
  return (
    <ul className="flex flex-col">
      {item.videos.map((video, videoIndex) => (
        <li
          key={`${video.url ?? video.title}-${videoIndex}`}
          className="border-b border-border py-3"
        >
          <p className="font-semibold break-words text-text">
            <ExternalLink externalUrl={video.url}>
              {video.title ?? "제목 없음"}
            </ExternalLink>
          </p>
          <p className="text-xs text-text-muted">
            {video.channelTitle && `${video.channelTitle} · `}
            {video.viewCount !== null &&
              `조회수 ${formatCount(video.viewCount)} · `}
            {video.language !== null &&
              `${toKoreanLanguageName(video.language)} · `}
            <span className="tabular-nums">{video.publishedOn}</span>
          </p>
          {video.evidence && (
            <blockquote className="mt-2 text-sm break-words text-text">
              “{video.evidence}”
            </blockquote>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 할 일 상세 패널: 이유, 수치, 영상 언어, (번역 보강은 언어판), 근거 영상, (새로 만들 콘텐츠는 관련 콘텐츠). Esc 로 닫음 */
export function TodoDetailPanel({
  kind,
  item,
  onCloseRequested,
}: TodoDetailPanelProps) {
  useEffect(() => {
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape") {
        onCloseRequested();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCloseRequested]);

  // 관련 콘텐츠는 새로 만들 콘텐츠 목록에서 연 항목만 조회
  const relatedContentView = useRelatedContent(
    kind === "newContent" ? item.displayName : null,
  );
  const subText = [
    item.areaHint,
    item.category === null ? null : toCategoryName(item.category, "ko"),
  ]
    .filter(Boolean)
    .join(" · ");
  const languageBarItems = Object.entries(item.videoCountByLanguage).map(
    ([languageCode, videoCount]) => ({
      itemKey: languageCode,
      label: toKoreanLanguageName(languageCode),
      value: videoCount,
      valueText: `${videoCount}개`,
    }),
  );

  return (
    <aside
      aria-label={`${item.displayName} 상세`}
      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sheet flex-col bg-surface shadow-float lg:sticky lg:inset-auto lg:top-20 lg:z-auto lg:max-h-[calc(100dvh-6rem)] lg:w-96 lg:max-w-none lg:shrink-0 lg:rounded-panel lg:border lg:border-border lg:shadow-none"
    >
      <header className="flex items-start gap-3 border-b border-border p-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-text-muted">
            {todoListLabelByKind[kind]}
            {subText !== "" && ` · ${subText}`}
          </p>
          <h2 className="mt-1 font-display text-lead font-semibold break-words text-text">
            {item.displayName}
          </h2>
          {item.isRegistered && (
            <div className="mt-2">
              <Badge tone="verified">등록됨</Badge>
            </div>
          )}
        </div>
        <Button
          variant="outline"
          size="small"
          aria-label="상세 닫기"
          onClick={onCloseRequested}
        >
          <Icon name="close" />
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5">
        <SameContentNote relatedContentView={relatedContentView} />
        <DetailSection title="왜 올라왔나요">
          <p className="text-base leading-relaxed font-semibold break-words text-text">
            {item.why}
          </p>
        </DetailSection>
        <dl className="grid grid-cols-3 border-y border-border">
          <div className="py-2.5">
            <dt className="text-xs text-text-muted">조회수</dt>
            <dd className="font-mono font-semibold tabular-nums">
              {formatCount(item.viewCount)}
            </dd>
          </div>
          <div className="border-l border-border py-2.5 pl-3">
            <dt className="text-xs text-text-muted">나온 영상</dt>
            <dd className="font-mono font-semibold tabular-nums">
              {item.videoCount}개
            </dd>
          </div>
          {item.lastUpdatedOn !== null && (
            <div className="border-l border-border py-2.5 pl-3">
              <dt className="text-xs text-text-muted">마지막 수정일</dt>
              <dd className="font-mono font-semibold tabular-nums">
                {item.lastUpdatedOn}
              </dd>
            </div>
          )}
        </dl>
        {item.visitSeoulUrl !== null && (
          <p className="text-sm">
            <ExternalLink externalUrl={item.visitSeoulUrl}>
              비짓서울에서 보기
            </ExternalLink>
          </p>
        )}
        {languageBarItems.length > 0 && (
          <DetailSection title="영상 언어">
            <BarList
              items={languageBarItems}
              chartLabel="영상 언어별 영상 수"
            />
          </DetailSection>
        )}
        {kind === "translate" && (
          <DetailSection title="비짓서울 언어판">
            <EditionLanguages missingLanguages={item.missingLanguages} />
          </DetailSection>
        )}
        <DetailSection title={`근거 영상 · ${item.videos.length}개`}>
          <EvidenceVideos item={item} />
        </DetailSection>
        <RelatedContentList relatedContentView={relatedContentView} />
      </div>
    </aside>
  );
}
