import type { AnalyzedPlace, RetrievalMode } from "@/api/seoulitApiTypes";
import type { VideoTimeline } from "@/api/seoulitTimelineApiTypes";
import { Badge } from "@/design/components/Badge";
import { Icon } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { EvidenceChecklist } from "./EvidenceChecklist";
import { FoundationInfoPanel } from "./FoundationInfoPanel";
import { LocatedPlaceFacts } from "./LocatedPlaceFacts";
import { MatchDecision } from "./MatchDecision";
import { OfficialPlaceFacts } from "./OfficialPlaceFacts";
import { OpenStatusLine } from "./OpenStatusLine";
import { PlaceAppearances } from "./PlaceAppearances";
import { PlaceDetailMap } from "./PlaceDetailMap";
import { PlaceFeedback } from "./PlaceFeedback";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { PlaceSceneEvidence } from "./PlaceSceneEvidence";
import type { PlaceMoment } from "./toPlaceMoment";
import { toAnalyzedPlaceKind } from "./toAnalyzedPlaceKind";

interface PlaceDetailProps {
  place: AnalyzedPlace;
  // 카드 줄 순서의 전체 장소 (지도)
  places: AnalyzedPlace[];
  onPlaceSelected: (placeMentionId: number) => void;
  // 의견 저장용 (없으면 질문 생략)
  shareId: string | null | undefined;
  retrievalMode: RetrievalMode | undefined;
  messages: TravelerMessages;
  // 영상 속 등장 구간 (타임라인에 없는 장소는 undefined)
  videoAppearance?: VideoTimeline["places"][number];
  // 처음 나온 장면 (캡처·글자·말)
  moment?: PlaceMoment;
  onSeekRequested: (seconds: number) => void;
}

/** 선택한 장소 상세: 왼쪽(이름, 공식 정보, 지도 링크, 교차 확인) + 오른쪽(지도, 판정 과정) */
export function PlaceDetail({
  place,
  places,
  onPlaceSelected,
  shareId,
  retrievalMode,
  messages,
  videoAppearance,
  moment,
  onSeekRequested,
}: PlaceDetailProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const locatedPlace = isVerified ? null : (place.locatedPlace ?? null);
  const matchCandidates = place.matchCandidates ?? [];
  const subtitles = [
    place.nameOriginal !== place.displayName ? place.nameOriginal : null,
    messages.toCategoryName(toAnalyzedPlaceKind(place)),
  ].filter(Boolean);

  return (
    <article className="grid items-start gap-6 lg:grid-cols-[minmax(0,32rem)_1fr]">
      <div key={place.placeMentionId} className="flex min-w-0 animate-rise flex-col gap-4">
        <header className="flex flex-col gap-2">
          <h2 className="font-display text-feature font-bold tracking-tight break-words text-text lg:text-display">
            {place.displayName}
          </h2>
          {subtitles.length > 0 && (
            <p className="text-base text-text-muted">{subtitles.join(" | ")}</p>
          )}
          {isVerified ? (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-verified">
              <Icon name="check" />
              {resultMessages.officialMatchText}
            </p>
          ) : (
            <p>
              <Badge tone={locatedPlace ? "verified" : "alert"}>
                {locatedPlace ? messages.locatedBadgeText[locatedPlace.source] : messages.unverifiedBadge}
              </Badge>
            </p>
          )}
          {isVerified && place.official?.contentId && (
            <OpenStatusLine contentId={place.official.contentId} messages={messages} />
          )}
        </header>

        {videoAppearance && (
          <PlaceAppearances
            label={getTimelineMessages(messages.uiLanguage).appearsAtLabel}
            appearances={videoAppearance.appearances}
            onSeekRequested={onSeekRequested}
          />
        )}

        {moment && <PlaceSceneEvidence moment={moment} messages={messages} />}

        <section className="flex flex-col gap-5 rounded-field bg-surface-muted p-6">
          {isVerified && place.official !== null ? (
            <OfficialPlaceFacts official={place.official} messages={messages} />
          ) : locatedPlace ? (
            <>
              <h3 className="text-lg font-semibold text-text-muted">{resultMessages.locatedPanelTitle}</h3>
              <LocatedPlaceFacts locatedPlace={locatedPlace} messages={messages} />
            </>
          ) : (
            <p className="text-base text-text-muted">{messages.unverifiedBody}</p>
          )}
          {(isVerified || locatedPlace !== null) && place.mapLinks && (
            <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />
          )}
          {isVerified && place.official?.contentId && (
            <FoundationInfoPanel contentId={place.official.contentId} messages={messages} />
          )}
        </section>

        <EvidenceChecklist
          place={place}
          isFoundInVideo={videoAppearance?.isFoundInVideo === true}
          messages={messages}
        />
        {shareId && (
          <PlaceFeedback shareId={shareId} placeMentionId={place.placeMentionId} messages={messages} />
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <PlaceDetailMap
          places={places}
          selectedPlaceId={place.placeMentionId}
          onPlaceSelected={onPlaceSelected}
          messages={messages}
        />
        {matchCandidates.length > 0 && locatedPlace === null && (
          <MatchDecision
            matchCandidates={matchCandidates}
            retrievalMode={retrievalMode}
            chosenOfficialTitle={isVerified ? (place.official?.title ?? null) : null}
            messages={messages}
          />
        )}
      </div>
    </article>
  );
}
