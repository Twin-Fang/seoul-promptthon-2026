import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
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

/** 영상 정보 줄 칸 사이 세로선 (높이 12) */
function MetaDivider() {
  return <span aria-hidden className="h-3 w-px bg-border-strong" />;
}

/** 결과 머리글: 찾은 장소 수 > 영상 메타 (응답에 있는 값만, 시안 간격 24) */
export function VideoHeader({ analysis, messages }: VideoHeaderProps) {
  const { video, places } = analysis;
  const isFromVideo = video.platform === "YOUTUBE";

  return (
    <header className="flex animate-rise flex-col gap-6">
      <h1 className="font-display text-feature font-bold! tracking-heading break-keep text-text lg:text-section">
        {places.length === 0
          ? messages.noPlaceTitle
          : getResultMessages(messages.uiLanguage).formatFoundTitle(places.length, isFromVideo)}
      </h1>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base leading-4 tracking-compact text-text-subtitle">
        {isFromVideo && (
          // 유튜브 로고 (20x14)
          <svg aria-hidden viewBox="0 0 20 14" className="mr-0 h-3.5 w-5 shrink-0">
            <rect width="20" height="14" rx="3.5" className="fill-youtube" />
            <path d="M8 4l5.2 3L8 10z" className="fill-on-photo" />
          </svg>
        )}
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
          <>
            <MetaDivider />
            <span>{video.channelTitle}</span>
          </>
        )}
        {analysis.isCachedResult === true && (
          <>
            <MetaDivider />
            <span>{messages.savedResultBadge}</span>
          </>
        )}
      </p>
    </header>
  );
}
