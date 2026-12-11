import type { TimelineResponse } from "@/api/seoulitTimelineApiTypes";
import { formatClockText } from "@/core/timelineMath";
import { Badge } from "@/design/components/Badge";
import { Chip } from "@/design/components/Chip";
import { PlaceFlower } from "@/design/components/PlaceFlower";
import type { TimelineMessages } from "@/i18n/TimelineMessages";

interface TimelinePlaceListProps {
  messages: TimelineMessages;
  places: TimelineResponse["places"];
  onSeekRequested: (seconds: number) => void;
}

/** 영상 속 장소 목록: 장소 꽃, 이름, 공식 데이터 여부, 주소, 나오는 시각(누르면 이동) */
export function TimelinePlaceList({
  messages,
  places,
  onSeekRequested,
}: TimelinePlaceListProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="label-caps text-text-muted">{messages.placesHeading}</h2>
      {places.length === 0 && (
        <p className="text-sm text-text-muted">{messages.noPlacesFound}</p>
      )}
      <ul className="flex flex-col gap-3">
        {places.map((place, placeIndex) => (
          <li
            key={place.placeKey}
            className="flex flex-col gap-2 rounded-panel bg-surface p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-3 text-lg font-bold text-text">
                <PlaceFlower placeKey={place.placeKey} variantNumber={placeIndex} sizePixels={36} />
                {place.displayName}
              </span>
              <Badge
                tone={place.matchStatus === "MATCHED" || place.locatedPlace ? "verified" : "outline"}
              >
                {place.matchStatus === "MATCHED"
                  ? messages.officialBadge
                  : place.locatedPlace
                    ? messages.locatedBadge
                    : messages.unverifiedBadge}
              </Badge>
            </div>
            {(place.official?.address ?? place.locatedPlace?.address) != null && (
              <p className="text-sm text-text-muted">
                {place.official?.address ?? place.locatedPlace?.address}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="label-caps text-text-muted">{messages.appearsAtLabel}</span>
              {place.appearances.map((appearance) => (
                <Chip
                  key={appearance.startSeconds}
                  onClick={() => onSeekRequested(appearance.startSeconds)}
                >
                  {formatClockText(appearance.startSeconds)}
                </Chip>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
