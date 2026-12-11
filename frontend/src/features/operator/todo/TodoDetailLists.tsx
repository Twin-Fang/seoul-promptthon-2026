import type { TodoVideo } from "@/api/seoulitOperatorApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { ExternalLink } from "@/design/components/ExternalLink";
import { Icon } from "@/design/components/Icon";
import { formatCompactViewCount, toDottedDate } from "./todoFormatters";

/** 영상 언어별 영상 수: 언어 이름, 잉크 막대(가장 많은 언어 기준), 개수 */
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
              className="block h-2 rounded-full bg-text"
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

/** 근거 영상 카드 목록: 재생 표식, 제목(링크), 채널, 조회수·언어·게시일, 근거 구절 */
export function EvidenceVideos({ videos }: { videos: TodoVideo[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {videos.map((video, videoIndex) => {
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
            <span
              aria-hidden
              className="grid h-13 w-8.5 shrink-0 place-items-center rounded-control bg-inverse text-on-inverse"
            >
              <Icon name="play" className="size-3.5" />
            </span>
            <div className="min-w-0">
              <p className="font-bold break-words text-text">
                <ExternalLink externalUrl={video.url}>
                  {video.title ?? "제목 없음"}
                </ExternalLink>
              </p>
              {video.channelTitle && (
                <p className="text-xs text-text-muted">{video.channelTitle}</p>
              )}
              <p className="text-xs text-text-muted tabular-nums">{metaText}</p>
              {video.evidence && (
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
