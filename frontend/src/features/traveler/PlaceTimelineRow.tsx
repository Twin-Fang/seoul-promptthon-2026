import type { AnalysisResponse, AnalyzedPlace } from "@/api/seoulitApiTypes";
import { toLocalizedPlaceName } from "./toLocalizedPlaceName";
import { formatTimestampText } from "@/core/timelineMath";
import { Button } from "@/design/components/Button";
import { HorizontalScroller } from "@/design/components/HorizontalScroller";
import { Icon } from "@/design/components/Icon";
import { InlineStatus } from "@/design/components/InlineStatus";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { EstimatedTimelineProgress } from "./EstimatedTimelineProgress";
import { PlaceMomentDot } from "./PlaceMomentDot";
import { ICON_NAME_BY_PLACE_KIND } from "@/design/placeKindIcons";
import { toAnalyzedPlaceKind } from "./toAnalyzedPlaceKind";
import { toPlaceMoment } from "./toPlaceMoment";
import { toPlaceDotClassName, toPlaceSource } from "./toPlaceSource";
import { toPlaceMcpTools } from "./mcpToolSources";
import { McpToolMark } from "@/features/shared/McpToolMark";
import { getMcpMessages } from "@/i18n/mcpMessages";
import type { VideoTimelineStatus } from "./useVideoTimeline";

// 시안 폭(1760)에서 카드 320 이 한 줄에 다 들어가는 장소 수
const MAXIMUM_FITTING_PLACE_COUNT = 5;

interface PlaceTimelineRowProps {
  analysis: AnalysisResponse;
  // 영상 등장 순
  places: AnalyzedPlace[];
  selectedPlaceId: number | undefined;
  onPlaceSelected: (placeMentionId: number) => void;
  status: VideoTimelineStatus | null;
  messages: TravelerMessages;
}

/** 색 점 타임라인 + 장소 카드 가로 줄: 넓은 화면 5개, 넘치면 좌우 스크롤 (분석 대기 중에는 같은 자리에서 진행 표시) */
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
      {/* 영상 길이: 넓은 화면에서 5곳까지는 점 시각과 같은 줄, 그 밖에는 윗줄 */}
      <div className="relative flex flex-col gap-4">
      {durationSeconds !== undefined && (
        <p
          className={joinClassNames(
            "text-right text-base leading-4 tracking-compact text-text-subtitle tabular-nums",
            places.length <= MAXIMUM_FITTING_PLACE_COUNT && "lg:absolute lg:top-0 lg:right-0",
          )}
        >
          {formatTimestampText(durationSeconds)}
        </p>
      )}
      {places.length > 0 && (
        <div className="relative">
        {/* 점 높이를 지나는 전체 폭 선, 양끝 흐림 (시안 137:6514) */}
        <span aria-hidden className="absolute inset-x-0 top-9.75 h-1 lg:-inset-x-9 -translate-y-1/2 bg-border [mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]" />
        <HorizontalScroller
          previousLabel={resultMessages.previousPlacesLabel}
          nextLabel={resultMessages.nextPlacesLabel}
          focusedIndex={places.findIndex((place) => place.placeMentionId === selectedPlaceId)}
        >
          {places.map((place, placeIndex) => {
            const isSelected = place.placeMentionId === selectedPlaceId;
            const dotClassName = toPlaceDotClassName(placeIndex);
            const placeKind = toAnalyzedPlaceKind(place);
            const placeName = toLocalizedPlaceName(place, messages.uiLanguage);
            const source = toPlaceSource(place, resultMessages);
            const moment = toPlaceMoment(place, analysis.timeline);
            const isFoundInVideo = analysis.timeline?.places.find(
              (item) => item.placeMentionId === place.placeMentionId,
            )?.isFoundInVideo;
            return (
              <li
                key={place.placeMentionId}
                // 시안 카드 폭 320 (좁은 화면은 240 까지 줄고 넘치면 가로 스크롤)
                className="flex w-60 shrink-0 snap-start flex-col gap-6 sm:w-80 lg:w-[clamp(15rem,calc((100%-6rem)/5),20rem)]"
              >
                <PlaceMomentDot
                  placeName={placeName}
                  moment={moment}
                  dotClassName={dotClassName}
                  isSelected={isSelected}
                  isPending={isPending}
                  messages={messages}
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
                  {/* 분류 칩 + 시간: 칩이 길면 글자를 줄바꿈하고, 시간과 한 줄에 못 담기면 시간이 아랫줄로 (잘림·겹침 없음) */}
                  <div className="flex w-full flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <span
                      className={joinClassNames(
                        "flex min-h-11.75 max-w-full items-center gap-2 rounded-full px-4.5 py-3 text-base leading-tight font-semibold tracking-compact text-text",
                        isSelected ? "bg-surface-muted" : "bg-surface",
                      )}
                    >
                      <Icon name={ICON_NAME_BY_PLACE_KIND[placeKind]} className="size-4.5 shrink-0 text-brand" />
                      {/* 긴 한 단어는 언어별 하이픈으로, 그래도 안 되면 글자 단위로 꺾음 */}
                      <span lang={messages.uiLanguage} className="min-w-0 [overflow-wrap:anywhere] hyphens-auto">
                        {messages.toCategoryName(placeKind)}
                      </span>
                    </span>
                    {moment.startSeconds !== null && (
                      <span className="ml-auto shrink-0 text-base leading-4 font-medium tracking-compact text-text-timestamp tabular-nums">
                        {formatTimestampText(moment.startSeconds)}
                      </span>
                    )}
                  </div>
                  <span className="mt-4 font-display text-subhead leading-6! font-semibold tracking-heading break-words text-text">
                    {placeName}
                  </span>
                  <span className={joinClassNames("mt-2 text-sm leading-3.5 font-bold tracking-compact", source.textClassName)}>
                    {source.text}
                    {isFoundInVideo && (
                      <span className="font-normal text-text-muted"> · {messages.videoTimeline.foundInVideoBadge}</span>
                    )}
                  </span>
                  {/* 이 카드 값을 확인한 MCP 도구 (재단 안내 조회 전 기준) */}
                  <McpToolMark
                    toolNames={toPlaceMcpTools(place, false)}
                    label={getMcpMessages(messages.uiLanguage).toolMarkLabel}
                    className="mt-3"
                  />
                </button>
              </li>
            );
          })}
        </HorizontalScroller>
        </div>
      )}
      </div>
    </section>
  );
}
