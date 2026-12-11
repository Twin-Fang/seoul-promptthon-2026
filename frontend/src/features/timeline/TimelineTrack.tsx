import { formatClockText, toPercentOfDuration } from "@/core/timelineMath";
import { toSceneImageSource } from "@/core/toSceneImageSource";
import type { TimelineTrackData } from "@/core/videoTimelineData";
import { PlaceFlower, toPlaceColorVariable } from "@/design/components/PlaceFlower";
import { joinClassNames } from "@/design/joinClassNames";

interface TimelineTrackProps {
  timeline: TimelineTrackData;
  currentSeconds: number;
  activeSegmentIndex: number;
  scenesLabel: string;
  onSeekRequested: (seconds: number) => void;
}

// 눈금 간격: 짧은 영상은 촘촘히
function pickRulerStepSeconds(durationSeconds: number): number {
  if (durationSeconds <= 30) {
    return 5;
  }
  return durationSeconds <= 90 ? 10 : 15;
}

/** 지금 재생 위치 세로선 */
function PlayheadLine({ percent }: { percent: number }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-accent"
      style={{ left: `${percent}%` }}
    />
  );
}

/**
 * 타임라인 판: 눈금 > 장면 필름(구간 대표 화면) > 장소별 줄(나오는 구간 막대)
 * 어디를 눌러도 그 시각으로 이동, 세로선이 지금 위치
 */
export function TimelineTrack({
  timeline,
  currentSeconds,
  activeSegmentIndex,
  scenesLabel,
  onSeekRequested,
}: TimelineTrackProps) {
  const durationSeconds = timeline.durationSeconds;
  const playheadPercent = toPercentOfDuration(currentSeconds, durationSeconds);
  const rulerStepSeconds = pickRulerStepSeconds(durationSeconds);
  const rulerMarkSeconds = Array.from(
    { length: Math.floor(durationSeconds / rulerStepSeconds) + 1 },
    (_, markIndex) => markIndex * rulerStepSeconds,
  );

  return (
    <div className="flex flex-col gap-2 overflow-x-auto">
      <div className="grid min-w-176 grid-cols-[9rem_1fr] items-center gap-x-3 gap-y-2">
        <span />
        <div className="relative h-5 text-xs text-text-muted">
          {rulerMarkSeconds.map((markSeconds) => (
            <span
              key={markSeconds}
              className="absolute top-0 -translate-x-1/2 tabular-nums"
              style={{
                left: `${toPercentOfDuration(markSeconds, durationSeconds)}%`,
              }}
            >
              {formatClockText(markSeconds)}
            </span>
          ))}
        </div>

        <span className="label-caps text-text-muted">{scenesLabel}</span>
        <div className="relative flex h-20 overflow-hidden rounded-panel bg-surface-muted">
          {timeline.segments.map((segment, segmentIndex) => (
            <button
              key={segment.startSeconds}
              type="button"
              aria-label={formatClockText(segment.startSeconds)}
              onClick={() => onSeekRequested(segment.startSeconds)}
              className={joinClassNames(
                "relative h-full min-w-0 overflow-hidden border-r border-canvas",
                segmentIndex === activeSegmentIndex &&
                  "outline-2 -outline-offset-2 outline-accent",
              )}
              style={{
                width: `${toPercentOfDuration(segment.endSeconds - segment.startSeconds, durationSeconds)}%`,
              }}
            >
              {/* 캡처가 없는 예전 결과는 번갈아 칠한 칸으로 */}
              {toSceneImageSource(segment) !== null ? (
                // 서버가 보낸 작은 장면 캡처라 최적화 대상이 아님
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt=""
                  src={toSceneImageSource(segment) ?? undefined}
                  className="size-full object-cover"
                />
              ) : (
                <span
                  className={joinClassNames(
                    "block size-full",
                    segmentIndex % 2 === 0 ? "bg-surface-muted" : "bg-border",
                  )}
                />
              )}
            </button>
          ))}
          <PlayheadLine percent={playheadPercent} />
        </div>

        {timeline.places.map((place, placeIndex) => (
          <PlaceLane
            key={place.placeKey}
            place={place}
            placeIndex={placeIndex}
            durationSeconds={durationSeconds}
            playheadPercent={playheadPercent}
            onSeekRequested={onSeekRequested}
          />
        ))}
      </div>
    </div>
  );
}

function PlaceLane({
  place,
  placeIndex,
  durationSeconds,
  playheadPercent,
  onSeekRequested,
}: {
  place: TimelineTrackData["places"][number];
  placeIndex: number;
  durationSeconds: number;
  playheadPercent: number;
  onSeekRequested: (seconds: number) => void;
}) {
  const isMatched = place.matchStatus === "MATCHED";
  return (
    <>
      <span
        className="flex items-center gap-2 truncate text-sm font-semibold text-text"
        title={place.displayName}
      >
        <PlaceFlower placeKey={place.placeKey} variantNumber={placeIndex} sizePixels={24} />
        <span className="truncate">{place.displayName}</span>
      </span>
      <div className="relative h-7 overflow-hidden rounded-full bg-surface-muted">
        {place.appearances.map((appearance) => (
          <button
            key={appearance.startSeconds}
            type="button"
            aria-label={`${place.displayName} ${formatClockText(appearance.startSeconds)}`}
            onClick={() => onSeekRequested(appearance.startSeconds)}
            className={joinClassNames(
              "absolute inset-y-1 rounded-full transition-opacity duration-(--seoulit-duration-fast) hover:opacity-80",
              // 공식 데이터 없는 장소는 점선 막대 (색이 아닌 모양으로 구분)
              !isMatched && "border-2 border-dashed border-border-strong",
            )}
            style={{
              // 꽃과 같은 색 (공식 데이터 있는 장소만 면을 채움)
              backgroundColor: isMatched ? toPlaceColorVariable(place.placeKey, placeIndex) : undefined,
              left: `${toPercentOfDuration(appearance.startSeconds, durationSeconds)}%`,
              width: `${toPercentOfDuration(appearance.endSeconds - appearance.startSeconds, durationSeconds)}%`,
            }}
          />
        ))}
        <PlayheadLine percent={playheadPercent} />
      </div>
    </>
  );
}
