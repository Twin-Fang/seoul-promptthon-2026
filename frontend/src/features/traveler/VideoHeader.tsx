import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { ExampleTag } from "@/design/components/ExampleTag";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Icon } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { getResultExamples } from "./resultExamples";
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

/** 결과 머리글: 찾은 장소 수 > 영상 메타 (응답에 있는 값만) > 확인 요약 */
export function VideoHeader({ analysis, messages }: VideoHeaderProps) {
  const { video, places } = analysis;
  const isFromVideo = video.platform === "YOUTUBE";
  const verifiedPlaceCount = places.filter(
    (place) => place.matchStatus === "MATCHED" && place.official !== null,
  ).length;

  return (
    <header className="flex animate-rise flex-col gap-3">
      <h1 className="font-display text-feature font-bold tracking-tight break-keep text-text lg:text-display">
        {places.length === 0
          ? messages.noPlaceTitle
          : getResultMessages(messages.uiLanguage).formatFoundTitle(places.length, isFromVideo)}
      </h1>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-text-muted">
        {isFromVideo && <Icon name="video" className="size-5 text-brand" />}
        <span title={video.title ?? undefined} className="break-words text-text">
          {toVideoTitle(analysis, messages)}
        </span>
        {video.channelTitle && (
          <span className="border-l border-border pl-3">{video.channelTitle}</span>
        )}
        {video.url && (
          <span className="border-l border-border pl-3">
            <ExternalLink externalUrl={video.url}>{messages.openVideoLabel}</ExternalLink>
          </span>
        )}
        {isFromVideo && (
          <span className="flex flex-wrap items-center gap-x-3 border-l border-border pl-3">
            {getResultExamples(messages.uiLanguage).videoFacts.join(" · ")}
            <ExampleTag label={getResultMessages(messages.uiLanguage).exampleLabel} />
          </span>
        )}
        {analysis.isCachedResult === true && (
          <Badge tone="neutral">{messages.savedResultBadge}</Badge>
        )}
      </p>
      {places.length > 0 && (
        <p className="text-sm text-text-muted">
          {messages.formatResultSummary(
            places.length,
            formatDuration(analysis.elapsedMilliseconds),
            verifiedPlaceCount,
            places.length - verifiedPlaceCount,
          )}
        </p>
      )}
    </header>
  );
}
