import type { AnalyzedPlace, RetrievalMode } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import { Card } from "@/design/components/Card";
import { Icon } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { MatchDecision } from "./MatchDecision";
import { OfficialPlaceFacts } from "./OfficialPlaceFacts";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { RealtimeStatus } from "./RealtimeStatus";

interface PlaceCardProps {
  place: AnalyzedPlace;
  // 카드 순번 (1부터)
  cardNumber: number;
  retrievalMode: RetrievalMode | undefined;
  messages: TravelerMessages;
}

/** 장소 카드: 공식 확인 카드(공식 정보·지도·실시간) 또는 미확인 카드(지어낸 정보 없음), 근거, AI 판정 과정 */
export function PlaceCard({
  place,
  cardNumber,
  retrievalMode,
  messages,
}: PlaceCardProps) {
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const hasDifferentOriginalName = place.nameOriginal !== place.displayName;
  const matchCandidates = place.matchCandidates ?? [];

  return (
    <Card entranceOrder={cardNumber - 1}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={isVerified ? "green" : "orange"}>
                <Icon
                  name={isVerified ? "check" : "warning"}
                  className="size-3.5"
                />
                {isVerified ? messages.verifiedBadge : messages.unverifiedBadge}
              </Badge>
              {place.category && (
                <Badge tone="neutral">
                  {messages.toCategoryName(place.category)}
                </Badge>
              )}
            </div>
            <h3 className="mt-3 text-title break-words text-text">
              <span className="mr-2 text-accent-text tabular-nums">
                {cardNumber}
              </span>
              {place.displayName}
            </h3>
            {hasDifferentOriginalName && (
              <p className="mt-1 text-sm text-text-muted">{place.nameOriginal}</p>
            )}
          </header>

          {isVerified && place.official !== null ? (
            <OfficialPlaceFacts official={place.official} messages={messages} />
          ) : (
            <p className="text-base text-text-muted">{messages.unverifiedBody}</p>
          )}

          {isVerified && place.mapLinks && (
            <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {place.evidence && (
            <figure>
              <figcaption className="text-sm font-semibold text-link">
                {messages.evidenceLabel}
                <span className="font-medium text-text-muted">
                  {place.evidenceSource &&
                    ` · ${messages.evidenceSourceText[place.evidenceSource] ?? place.evidenceSource}`}
                  {place.confidence &&
                    ` · ${messages.confidenceLabel}: ${messages.confidenceLevelText[place.confidence] ?? place.confidence}`}
                </span>
              </figcaption>
              <blockquote className="mt-1 text-base break-words text-text">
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
      </div>

      {matchCandidates.length > 0 && (
        <div className="mt-6 border-t border-border pt-4">
          <MatchDecision
            matchCandidates={matchCandidates}
            retrievalMode={retrievalMode}
            messages={messages}
          />
        </div>
      )}
    </Card>
  );
}
