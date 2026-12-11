import type { TodoVideo } from "@/api/seoulitOperatorApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { toLanguageColor } from "@/core/languageColors";
import { ExternalLink } from "@/design/components/ExternalLink";
import { joinClassNames } from "@/design/joinClassNames";
import { EvidenceVideoThumbnail } from "./EvidenceVideoThumbnail";
import { toEvidenceVideoHeading } from "./evidenceVideoHeading";
import { formatCompactViewCount, toDottedDate } from "./todoFormatters";

/** 영상 언어별 영상 수: 언어 이름, 언어 색 막대(가장 많은 언어 기준), 개수 */
export function LanguageBars({
  videoCountByLanguage,
}: {
  videoCountByLanguage: Record<string, number>;
}) {
  const entries = Object.entries(videoCountByLanguage);
  const highestCount = Math.max(...entries.map(([, videoCount]) => videoCount), 1);
  return (
    <ul aria-label="영상 언어별 영상 수" className="flex flex-col">
      {entries.map(([languageCode, videoCount]) => (
        <li
          key={languageCode}
          className="grid grid-cols-[3.5rem_1fr_2rem] items-center gap-2.5 py-0.75 text-[0.8125rem]"
        >
          <span className="truncate">{toKoreanLanguageName(languageCode)}</span>
          <span aria-hidden>
            <span
              className={joinClassNames(
                "block h-2 rounded-full",
                toLanguageColor(languageCode).backgroundClassName,
              )}
              style={{ width: `${(videoCount / highestCount) * 100}%` }}
            />
          </span>
          <span className="text-right text-text-muted tabular-nums">
            {videoCount}개
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 근거 영상 카드 목록: 썸네일, 제목(링크, 없으면 근거 구절·채널 이름), 채널, 조회수·언어·게시일, 근거 구절 */
export function EvidenceVideos({ videos }: { videos: TodoVideo[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {videos.map((video, videoIndex) => {
        const heading = toEvidenceVideoHeading(video);
        const metaText = [
          video.viewCount === null
            ? null
            : `조회수 ${formatCompactViewCount(video.viewCount)}`,
          video.language === null ? null : toKoreanLanguageName(video.language),
          toDottedDate(video.publishedOn),
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li
            key={`${video.url ?? video.title}-${videoIndex}`}
            className="flex items-start gap-3 rounded-input border border-border px-3.25 py-2.75"
          >
            <EvidenceVideoThumbnail videoUrl={video.url} />
            <div className="min-w-0">
              <p className="font-bold break-words text-text">
                <ExternalLink externalUrl={video.url}>{heading.headingText}</ExternalLink>
              </p>
              {video.channelTitle && !heading.isChannelShownAsHeading && (
                <p className="text-xs text-text-muted">{video.channelTitle}</p>
              )}
              <p className="text-xs text-text-muted tabular-nums">{metaText}</p>
              {video.evidence && !heading.isEvidenceShownAsHeading && (
                <blockquote className="mt-1.5 text-[0.8125rem] break-words text-text">
                  “{video.evidence}”
                </blockquote>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
