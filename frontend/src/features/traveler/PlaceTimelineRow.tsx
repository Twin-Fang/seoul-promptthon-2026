import type { AnalysisResponse, AnalyzedPlace } from "@/api/seoulitApiTypes";
import { formatTimestampText } from "@/core/timelineMath";
import { Button } from "@/design/components/Button";
import { HorizontalScroller } from "@/design/components/HorizontalScroller";
import { Icon, type IconName } from "@/design/components/Icon";
import { InlineStatus } from "@/design/components/InlineStatus";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { EstimatedTimelineProgress } from "./EstimatedTimelineProgress";
import { PlaceMomentDot } from "./PlaceMomentDot";
import { toPlaceMoment } from "./toPlaceMoment";
import { toPlaceDotClassName, toPlaceSource } from "./toPlaceSource";
import type { VideoTimelineStatus } from "./useVideoTimeline";

// 장소 분류 코드 > 아이콘 (모르는 분류는 지도 핀)
const ICON_NAME_BY_CATEGORY: Record<string, IconName> = {
  attraction: "landmark",
  restaurant: "cutlery",
  shopping: "store",
  festival: "ticket",
};

// 넓은 화면에서 한 줄에 다 들어가는 장소 수
const MAXIMUM_FITTING_PLACE_COUNT = 4;

interface PlaceTimelineRowProps {
  analysis: AnalysisResponse;
  // 영상 등장 순
  places: AnalyzedPlace[];
  selectedPlaceId: number | undefined;
  onPlaceSelected: (placeMentionId: number) => void;
  status: VideoTimelineStatus | null;
  messages: TravelerMessages;
}

/** 색 점 타임라인 + 장소 카드 가로 줄: 넓은 화면 4개, 넘치면 좌우 스크롤 (분석 대기 중에는 같은 자리에서 진행 표시) */
export function PlaceTimelineRow({
  analysis,
  places,
  selectedPlaceId,
  onPlaceSelected,
  status,
  messages,
}: PlaceTimelineRowProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const timelineMessages = getTimelineMessages(messages.uiLanguage);
  const durationSeconds = analysis.timeline?.durationSeconds;
  const isPending = status?.isPending === true;

  return (
    <section aria-label={resultMessages.placeRowLabel} className="flex flex-col gap-4">
      {isPending && <EstimatedTimelineProgress messages={messages.videoTimeline} />}
      {status !== null && status.errorCode !== null && (
        <InlineStatus
          tone="danger"
          action={
            <Button variant="outline" size="small" onClick={status.retry}>
              {messages.retryLabel}
            </Button>
          }
        >
          {messages.videoTimeline.failedTitle} ·{" "}
          <span className="text-text-muted">
            {timelineMessages.errorTextByCode[status.errorCode] ?? timelineMessages.unknownErrorText}
          </span>
        </InlineStatus>
      )}
      {durationSeconds !== undefined && (
        <p className="text-right text-base font-medium text-text-muted tabular-nums">
          {formatTimestampText(durationSeconds)}
        </p>
      )}
      {places.length > 0 && (
        <HorizontalScroller
          previousLabel={resultMessages.previousPlacesLabel}
          nextLabel={resultMessages.nextPlacesLabel}
          focusedIndex={places.findIndex((place) => place.placeMentionId === selectedPlaceId)}
        >
          {places.map((place, placeIndex) => {
            const isSelected = place.placeMentionId === selectedPlaceId;
            const dotClassName = toPlaceDotClassName(placeIndex);
            const source = toPlaceSource(place, resultMessages);
            const moment = toPlaceMoment(place, analysis.timeline);
            const isFoundInVideo = analysis.timeline?.places.find(
              (item) => item.placeMentionId === place.placeMentionId,
            )?.isFoundInVideo;
            return (
              <li
                key={place.placeMentionId}
                className={joinClassNames(
                  "flex w-60 shrink-0 snap-start flex-col gap-1 sm:w-80",
                  places.length > MAXIMUM_FITTING_PLACE_COUNT && "lg:w-[calc((100%-6rem)/4.3)]",
                )}
              >
                <PlaceMomentDot
                  placeName={place.displayName}
                  moment={moment}
                  dotClassName={dotClassName}
                  isSelected={isSelected}
                  isPending={isPending}
                  reasonTitle={resultMessages.momentReasonTitle}
                  onSelected={() => onPlaceSelected(place.placeMentionId)}
                />
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onPlaceSelected(place.placeMentionId)}
                  className={joinClassNames(
                    "relative flex flex-1 cursor-pointer flex-col items-start rounded-field border-2 p-5.5 text-left transition-all duration-(--seoulit-duration-base)",
                    isSelected
                      ? "border-brand bg-surface shadow-float"
                      : "border-transparent bg-surface-muted hover:border-border",
                  )}
                >
                  {moment.startSeconds !== null && (
                    <span className="absolute top-5.5 right-5.5 text-base font-medium text-text-muted tabular-nums">
                      {formatTimestampText(moment.startSeconds)}
                    </span>
                  )}
                  <span
                    className={joinClassNames(
                      "flex items-center gap-2 rounded-full px-5.5 py-3 text-base font-semibold text-text",
                      isSelected ? "bg-surface-muted" : "bg-surface",
                    )}
                  >
                    <Icon name={ICON_NAME_BY_CATEGORY[place.category ?? ""] ?? "mapPin"} className="size-4.5 text-brand" />
                    {place.category ? messages.toCategoryName(place.category) : resultMessages.placeRowLabel}
                  </span>
                  <span className="mt-4 font-display text-lead font-semibold break-words text-text">
                    {place.displayName}
                  </span>
                  <span className={joinClassNames("mt-1 text-sm font-bold", source.textClassName)}>
                    {source.text}
                    {isFoundInVideo && (
                      <span className="font-normal text-text-muted"> · {messages.videoTimeline.foundInVideoBadge}</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </HorizontalScroller>
      )}
    </section>
  );
}
