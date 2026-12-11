import type { AnalyzedPlace, RetrievalMode } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import { Card } from "@/design/components/Card";
import { PlaceStamp } from "@/design/components/PlaceStamp";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { VideoTimeline } from "@/api/seoulitTimelineApiTypes";
import { FoundationInfoPanel } from "./FoundationInfoPanel";
import { LocatedPlaceFacts } from "./LocatedPlaceFacts";
import { MatchDecision } from "./MatchDecision";
import { NearbyPanel } from "./NearbyPanel";
import { OfficialPlaceFacts } from "./OfficialPlaceFacts";
import { PlaceAppearances } from "./PlaceAppearances";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { RealtimeStatus } from "./RealtimeStatus";
import { toStampTopLabel } from "./toStampTopLabel";

interface PlaceCardProps {
  place: AnalyzedPlace;
  // 카드 순번 (1부터)
  cardNumber: number;
  retrievalMode: RetrievalMode | undefined;
  messages: TravelerMessages;
  // 영상 속 등장 구간 (타임라인에 없는 장소는 undefined)
  videoAppearance?: VideoTimeline["places"][number];
  onSeekRequested: (seconds: number) => void;
}

// 도장 기울기 (도): 카드마다 번갈아 다르게
const STAMP_ROTATION_DEGREES = [-7, 5, -3];

/** 장소 카드: 대조 상태 도장 + 공식 확인 카드(공식 정보·지도·실시간) 또는 미확인 카드(지어낸 정보 없음), 근거, AI 판정 과정 */
export function PlaceCard({
  place,
  cardNumber,
  retrievalMode,
  messages,
  videoAppearance,
  onSeekRequested,
}: PlaceCardProps) {
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const locatedPlace = isVerified ? null : (place.locatedPlace ?? null);
  const isFound = isVerified || locatedPlace !== null;
  // 주변 조회 기준 좌표 (공식 장소 또는 위치 확인 가게)
  const latitude = (isVerified ? place.official?.latitude : locatedPlace?.latitude) ?? null;
  const longitude = (isVerified ? place.official?.longitude : locatedPlace?.longitude) ?? null;
  const isFoundInVideo = videoAppearance?.isFoundInVideo === true;
  const hasDifferentOriginalName = place.nameOriginal !== place.displayName;
  const matchCandidates = place.matchCandidates ?? [];
  const categoryName = place.category
    ? messages.toCategoryName(place.category)
    : null;

  return (
    <Card entranceOrder={cardNumber - 1}>
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
        <PlaceStamp
          tone={isFound ? "verified" : "missing"}
          topLabel={toStampTopLabel(
            place.official?.address ?? locatedPlace?.address ?? null,
            categoryName,
            messages.stampFallbackTopLabel,
          )}
          name={place.displayName}
          statusText={
            isVerified
              ? messages.stampVerifiedText
              : locatedPlace
                ? messages.locatedStampText
                : messages.stampMissingText
          }
          rotationDegrees={
            STAMP_ROTATION_DEGREES[(cardNumber - 1) % STAMP_ROTATION_DEGREES.length]
          }
          isPressed
          pressOrder={cardNumber + 1}
        />

        <div className="grid min-w-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-[1fr_17rem]">
          <div className="flex min-w-0 flex-col gap-5">
            <header>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-accent-text tabular-nums">
                  {String(cardNumber).padStart(2, "0")}
                </span>
                <Badge tone={isFound ? "verified" : "alert"}>
                  {isVerified
                    ? messages.verifiedBadge
                    : locatedPlace
                      ? messages.locatedBadgeText[locatedPlace.source]
                      : messages.unverifiedBadge}
                </Badge>
                {categoryName && <Badge tone="neutral">{categoryName}</Badge>}
                {isFoundInVideo && (
                  <Badge tone="ink">{messages.videoTimeline.foundInVideoBadge}</Badge>
                )}
              </div>
              <h3 className="mt-2.5 font-display text-title break-words text-text">
                {place.displayName}
              </h3>
              {hasDifferentOriginalName && (
                <p className="mt-1 text-sm text-text-muted">{place.nameOriginal}</p>
              )}
            </header>

            {videoAppearance && (
              <PlaceAppearances
                label={getTimelineMessages(messages.uiLanguage).appearsAtLabel}
                appearances={videoAppearance.appearances}
                onSeekRequested={onSeekRequested}
              />
            )}

            {isVerified && place.official !== null ? (
              <>
                <OfficialPlaceFacts official={place.official} messages={messages} />
                {place.official.contentId && (
                  <FoundationInfoPanel
                    contentId={place.official.contentId}
                    messages={messages}
                  />
                )}
              </>
            ) : locatedPlace ? (
              <LocatedPlaceFacts locatedPlace={locatedPlace} messages={messages} />
            ) : (
              <p className="text-base text-text-muted">{messages.unverifiedBody}</p>
            )}

            {isFound && place.mapLinks && (
              <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />
            )}

            {latitude !== null && longitude !== null && (
              <NearbyPanel latitude={latitude} longitude={longitude} messages={messages} />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            {place.evidence && (
              <figure>
                <figcaption className="label-caps">
                  {messages.evidenceLabel}
                  {isFoundInVideo
                    ? ` · ${messages.videoTimeline.videoEvidenceSourceText}`
                    : place.evidenceSource &&
                      ` · ${messages.evidenceSourceText[place.evidenceSource] ?? place.evidenceSource}`}
                </figcaption>
                <blockquote className="mt-1.5 font-display text-base break-words text-text italic">
                  “{place.evidence}”
                </blockquote>
                {place.confidence && (
                  <p className="mt-1.5 text-xs text-text-muted">
                    {messages.confidenceLabel}:{" "}
                    {messages.confidenceLevelText[place.confidence] ??
                      place.confidence}
                  </p>
                )}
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
      </div>

      {matchCandidates.length > 0 && locatedPlace === null && (
        <div className="perforation-top mt-6 pt-4">
          <MatchDecision
            matchCandidates={matchCandidates}
            retrievalMode={retrievalMode}
            chosenOfficialTitle={isVerified ? (place.official?.title ?? null) : null}
            messages={messages}
          />
        </div>
      )}
    </Card>
  );
}
