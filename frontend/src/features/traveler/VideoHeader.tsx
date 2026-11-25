import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { formatDuration } from "@/core/seoulitFormatters";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { Badge } from "@/design/components/Badge";
import { ExternalLink } from "@/design/components/ExternalLink";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface VideoHeaderProps {
  analysis: AnalysisResponse;
  messages: TravelerMessages;
}

/** 결과 머리: 영상 썸네일·제목·채널, 찾은 장소 수, 걸린 시간 */
export function VideoHeader({ analysis, messages }: VideoHeaderProps) {
  const { video } = analysis;
  const isCaptionOnly = video.platform === "INSTAGRAM_CAPTION";
  const thumbnailUrl = toSafeExternalUrl(video.thumbnailUrl);
  const videoTitle = isCaptionOnly
    ? messages.pastedCaptionTitle
    : (video.title ?? messages.untitledVideoTitle);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      {thumbnailUrl !== null && (
        // 외부 썸네일 호스트가 정해져 있지 않아 next/image 대신 img 사용
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="aspect-video w-full rounded-md border border-border object-cover sm:w-44"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-2xl font-bold tracking-tight text-text">
          {messages.formatPlaceCount(analysis.places.length)}
        </p>
        <p className="mt-1 truncate text-sm text-text-muted">
          {videoTitle}
          {video.channelTitle && ` · ${video.channelTitle}`}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Badge tone="neutral">
            {messages.formatElapsed(
              formatDuration(analysis.elapsedMilliseconds),
            )}
          </Badge>
          {video.url && (
            <ExternalLink externalUrl={video.url}>
              {messages.openVideoLabel} ↗
            </ExternalLink>
          )}
        </div>
      </div>
    </div>
  );
}
