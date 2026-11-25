import type { ReactNode } from "react";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { Badge } from "@/design/components/Badge";
import { ExternalLink } from "@/design/components/ExternalLink";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { InsightBlock } from "./InsightBlock";
import { toCleanVideoTitle } from "./toCleanVideoTitle";

interface VideoHeaderProps {
  analysis: AnalysisResponse;
  messages: TravelerMessages;
  // 공유·JSON 보기 등 행동 자리
  actions?: ReactNode;
}

/** 영상 제목: 캡션만 넣었으면 "붙여 넣은 캡션", 영상이면 해시태그를 뺀 제목 (화면에 한 번만 표시) */
export function toVideoTitle(
  analysis: AnalysisResponse,
  messages: TravelerMessages,
): string {
  return analysis.video.platform === "INSTAGRAM_CAPTION"
    ? messages.pastedCaptionTitle
    : (toCleanVideoTitle(analysis.video.title) ?? messages.untitledVideoTitle);
}

/** 결과 머리: 썸네일·제목·채널, 찾은 장소 수·걸린 시간, 영상 요약, 행동 */
export function VideoHeader({ analysis, messages, actions }: VideoHeaderProps) {
  const { video } = analysis;
  const thumbnailUrl = toSafeExternalUrl(video.thumbnailUrl);

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      {thumbnailUrl !== null && (
        // 외부 썸네일 호스트가 정해져 있지 않아 next/image 대신 img 사용
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="aspect-video w-full rounded-sm border border-border object-cover md:w-64"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1
            title={video.title ?? undefined}
            className="font-display text-title break-words text-text"
          >
            {toVideoTitle(analysis, messages)}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
            {video.channelTitle && <span>{video.channelTitle}</span>}
            <span>{messages.formatPlaceCount(analysis.places.length)}</span>
            <span>
              {messages.formatElapsed(
                formatDuration(analysis.elapsedMilliseconds),
              )}
            </span>
            {analysis.isCachedResult === true && (
              <Badge tone="neutral">{messages.savedResultBadge}</Badge>
            )}
            {video.url && (
              <ExternalLink externalUrl={video.url}>
                {messages.openVideoLabel}
              </ExternalLink>
            )}
          </p>
        </div>
        {analysis.insight && (
          <InsightBlock insight={analysis.insight} messages={messages} />
        )}
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
