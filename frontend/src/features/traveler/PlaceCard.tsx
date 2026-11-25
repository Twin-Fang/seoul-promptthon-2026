import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import { Card } from "@/design/components/Card";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { OfficialPlaceFacts } from "./OfficialPlaceFacts";
import { RealtimeStatus } from "./RealtimeStatus";

interface PlaceCardProps {
  place: AnalyzedPlace;
  // 카드 순번 (1부터)
  cardNumber: number;
  messages: TravelerMessages;
}

/** 장소 카드: 공식 확인 카드(공식 정보·실시간) 또는 미확인 카드(주소 없음) */
export function PlaceCard({ place, cardNumber, messages }: PlaceCardProps) {
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const hasDifferentOriginalName = place.nameOriginal !== place.displayName;

  return (
    <Card isMuted={!isVerified} className="animate-fade-in">
      <div className="flex flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-bold text-text-muted"
            >
              {cardNumber}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-bold break-words text-text">
                {place.displayName}
              </h3>
              <p className="text-sm text-text-muted">
                {hasDifferentOriginalName && place.nameOriginal}
                {hasDifferentOriginalName && place.category && " · "}
                {place.category && messages.toCategoryName(place.category)}
              </p>
            </div>
          </div>
          <Badge tone={isVerified ? "success" : "warning"}>
            {isVerified ? messages.verifiedBadge : messages.unverifiedBadge}
          </Badge>
        </header>

        {isVerified && place.official !== null ? (
          <OfficialPlaceFacts official={place.official} messages={messages} />
        ) : (
          <p className="text-sm text-text-muted">{messages.unverifiedBody}</p>
        )}

        {place.evidence && (
          <figure className="border-l-2 border-border-strong pl-4">
            <figcaption className="text-xs font-semibold text-text-muted">
              {messages.evidenceLabel}
              {place.confidence &&
                ` · ${messages.confidenceLabel}: ${messages.confidenceLevelText[place.confidence] ?? place.confidence}`}
            </figcaption>
            <blockquote className="mt-1 text-sm break-words text-text">
              “{place.evidence}”
            </blockquote>
          </figure>
        )}

        {isVerified && (
          <RealtimeStatus
            realtime={place.realtime}
            unavailableReason={place.realtimeUnavailableReason}
            messages={messages}
          />
        )}
      </div>
    </Card>
  );
}
