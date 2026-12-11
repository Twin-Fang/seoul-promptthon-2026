import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { Badge } from "@/design/components/Badge";
import { Icon } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toCleanVideoTitle } from "./toCleanVideoTitle";

interface VideoHeaderProps {
  analysis: AnalysisResponse;
  messages: TravelerMessages;
}

/** 영상 제목: 캡션만 넣었으면 "붙여 넣은 캡션", 영상이면 해시태그를 뺀 제목 */
export function toVideoTitle(
  analysis: AnalysisResponse,
  messages: TravelerMessages,
): string {
  return analysis.video.platform === "INSTAGRAM_CAPTION"
    ? messages.pastedCaptionTitle
    : (toCleanVideoTitle(analysis.video.title) ?? messages.untitledVideoTitle);
}

/** 결과 머리글: 찾은 장소 수 > 영상 메타 (응답에 있는 값만) */
export function VideoHeader({ analysis, messages }: VideoHeaderProps) {
  const { video, places } = analysis;
  const isFromVideo = video.platform === "YOUTUBE";

  return (
    <header className="flex animate-rise flex-col gap-3">
      <h1 className="font-display text-feature font-bold tracking-tight break-keep text-text lg:text-display">
        {places.length === 0
          ? messages.noPlaceTitle
          : getResultMessages(messages.uiLanguage).formatFoundTitle(places.length, isFromVideo)}
      </h1>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-text-muted">
        {isFromVideo && <Icon name="video" className="size-5 text-brand" />}
        {/* 제목을 누르면 원본 영상 */}
        <span title={video.title ?? undefined} className="break-words text-text">
          {video.url ? (
            <a href={toSafeExternalUrl(video.url) ?? undefined} target="_blank" rel="noopener noreferrer" className="hover:text-brand">
              {toVideoTitle(analysis, messages)}
            </a>
          ) : (
            toVideoTitle(analysis, messages)
          )}
        </span>
        {video.channelTitle && (
          <span className="border-l border-border pl-3">{video.channelTitle}</span>
        )}
        {analysis.isCachedResult === true && (
          <Badge tone="neutral">{messages.savedResultBadge}</Badge>
        )}
      </p>
    </header>
  );
}
