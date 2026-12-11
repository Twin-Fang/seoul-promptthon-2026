import { formatClockText } from "@/core/timelineMath";
import { Chip } from "@/design/components/Chip";
import type { TimelineTimeRange } from "@/api/seoulitTimelineApiTypes";

/** 장소 카드의 영상 등장 시각: 누르면 그 시각으로 이동 */
export function PlaceAppearances({
  label,
  appearances,
  onSeekRequested,
}: {
  label: string;
  appearances: TimelineTimeRange[];
  onSeekRequested: (seconds: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="label-caps text-text-muted">{label}</span>
      {appearances.map((appearance) => (
        <Chip
          key={appearance.startSeconds}
          onClick={() => onSeekRequested(appearance.startSeconds)}
        >
          {formatClockText(appearance.startSeconds)}
        </Chip>
      ))}
    </div>
  );
}
