import { formatClockText } from "@/core/timelineMath";
import type { TimelineTrackData } from "@/core/videoTimelineData";
import { Chip } from "@/design/components/Chip";
import type { TimelineMessages } from "@/i18n/TimelineMessages";

interface TimelineNowShowingProps {
  messages: TimelineMessages;
  segment: TimelineTrackData["segments"][number] | undefined;
  placesInSegment: { displayName: string }[];
  // 설명이 화면 언어와 다르면 false
  isSummaryShown: boolean;
}

/** 지금 나오는 장면: 시각 범위, 보이는 것, 화면 글자, 들린 말, 이 장면의 장소 */
export function TimelineNowShowing({
  messages,
  segment,
  placesInSegment,
  isSummaryShown,
}: TimelineNowShowingProps) {
  if (segment === undefined) {
    return null;
  }
  return (
    <section className="flex flex-col gap-3 rounded-panel bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="label-caps text-text-muted">{messages.nowShowingHeading}</h2>
        <span className="text-sm font-semibold tabular-nums text-text">
          {formatClockText(segment.startSeconds)} – {formatClockText(segment.endSeconds)}
        </span>
      </div>
      {isSummaryShown && segment.seenSummary !== "" && (
        <p className="text-base text-text">{segment.seenSummary}</p>
      )}
      {segment.visibleTexts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="label-caps text-text-muted">{messages.onScreenTextLabel}</span>
          {segment.visibleTexts.map((visibleText, textIndex) => (
            <Chip key={`${textIndex}-${visibleText}`} disabled>
              {visibleText}
            </Chip>
          ))}
        </div>
      )}
      {segment.speechText !== "" && (
        <p className="text-sm text-text-muted">
          <span className="label-caps mr-2">{messages.speechLabel}</span>
          {segment.speechText}
        </p>
      )}
      <p className="text-sm font-semibold text-text">
        {placesInSegment.length === 0
          ? messages.noPlaceInSegment
          : placesInSegment.map((place) => place.displayName).join(" · ")}
      </p>
    </section>
  );
}
