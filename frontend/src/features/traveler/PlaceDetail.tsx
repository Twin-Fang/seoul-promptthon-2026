"use client";

import type { AnalyzedPlace, RetrievalMode } from "@/api/seoulitApiTypes";
import type { OfficialInfo } from "@/api/seoulitOfficialInfoApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { Badge } from "@/design/components/Badge";
import { Collapsible } from "@/design/components/Collapsible";
import { Icon } from "@/design/components/Icon";
import { LinkButton } from "@/design/components/LinkButton";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { EvidenceChecklist } from "./EvidenceChecklist";
import { FoundationInfoPanel } from "./FoundationInfoPanel";
import { LocatedPlaceFacts } from "./LocatedPlaceFacts";
import { MatchDecision } from "./MatchDecision";
import { OfficialPlaceFacts } from "./OfficialPlaceFacts";
import { OpenStatusLine } from "./OpenStatusLine";
import { hasPlaceDots, PlaceDetailMap } from "./PlaceDetailMap";
import { PlaceFeedback } from "./PlaceFeedback";
import { RawDataList } from "./RawDataList";
import { SaveButton } from "@/features/shared/SaveButton";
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
  // 이 장소의 재단 공식 정보 (아직 없으면 null)
  foundationInfo: OfficialInfo | null;
  onFoundationInfoFound: (contentId: string, info: OfficialInfo) => void;
}

/** 선택한 장소 상세: 왼쪽(이름·저장, 공식 정보, 교차 확인, 의견, 접힌 자세한 정보) + 오른쪽 지도 (좌표 없으면 지도 칸 없음) */
export function PlaceDetail({
  place,
  places,
  onPlaceSelected,
  shareId,
  retrievalMode,
  messages,
  foundationInfo,
  onFoundationInfoFound,
}: PlaceDetailProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const locatedPlace = isVerified ? null : (place.locatedPlace ?? null);
  const matchCandidates = place.matchCandidates ?? [];
  const contentId = isVerified ? (place.official?.contentId ?? null) : null;
  const officialPageUrl = toSafeExternalUrl(foundationInfo?.officialPageUrl ?? null);
  // 지도 버튼 1개: 한국어는 카카오, 그 외는 Google (없으면 있는 것)
  const preferredMapUrl =
    (messages.uiLanguage === "ko" ? place.mapLinks?.kakaoMap : place.mapLinks?.googleMaps) ??
    place.mapLinks?.googleMaps ??
    place.mapLinks?.naverMap ??
    place.mapLinks?.kakaoMap;
  const mapUrl = isVerified || locatedPlace !== null ? preferredMapUrl : null;
  const hasMap = hasPlaceDots(places);
  const hasCandidates = matchCandidates.length > 0 && locatedPlace === null;
  const subtitles = [
    place.nameOriginal !== place.displayName ? place.nameOriginal : null,
    messages.toCategoryName(toAnalyzedPlaceKind(place)),
  ].filter(Boolean);

  return (
    <article className={joinClassNames("grid items-start gap-6", hasMap && "lg:grid-cols-[minmax(0,32rem)_1fr]")}>
      <div
        key={place.placeMentionId}
        className={joinClassNames("flex min-w-0 animate-rise flex-col gap-4", !hasMap && "max-w-lg")}
      >
        <header className="relative flex flex-col gap-2 pr-16">
          <h2 className="font-display text-feature font-bold tracking-tight break-words text-text lg:text-display">
            {place.displayName}
          </h2>
          <SaveButton
            placeName={place.displayName}
            category={["restaurant", "cafe"].includes(place.category ?? "") ? "RESTAURANT" : "ATTRACTION"}
            label={resultMessages.savePlaceLabel}
            details={{
              label: messages.toCategoryName(toAnalyzedPlaceKind(place)),
              labelLanguage: messages.uiLanguage,
              imageUrl: foundationInfo?.images[0] ?? null,
              source: null,
            }}
            className="absolute top-0 right-0"
          />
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
          {contentId && <OpenStatusLine contentId={contentId} messages={messages} />}
        </header>

        <section className="flex flex-col gap-5 rounded-field bg-surface-muted p-6">
          {isVerified && place.official !== null ? (
            <OfficialPlaceFacts
              official={place.official}
              foundationSubwayInfo={foundationInfo?.subwayInfo}
              messages={messages}
            />
          ) : locatedPlace ? (
            <>
              <h3 className="text-lg font-semibold text-text-muted">{resultMessages.locatedPanelTitle}</h3>
              <LocatedPlaceFacts locatedPlace={locatedPlace} messages={messages} />
            </>
          ) : (
            <p className="text-base text-text-muted">{messages.unverifiedBody}</p>
          )}
          {(mapUrl || officialPageUrl) && (
            <div className="flex flex-wrap gap-2">
              {mapUrl && (
                <LinkButton href={mapUrl} isExternal variant="primary">
                  {resultMessages.openMapButton}
                </LinkButton>
              )}
              {officialPageUrl && (
                <LinkButton href={officialPageUrl} isExternal variant="outline">
                  {resultMessages.officialPageButton}
                </LinkButton>
              )}
            </div>
          )}
        </section>

        <EvidenceChecklist place={place} messages={messages} />
        {shareId && (
          <PlaceFeedback shareId={shareId} placeMentionId={place.placeMentionId} messages={messages} />
        )}

        {/* 재단 공식 정보와 판정 과정은 필요할 때만 펼쳐 본다. */}
        <Collapsible summary={resultMessages.moreInfoTitle}>
            <div className="flex flex-col gap-4 pt-4">
              {contentId && (
                <FoundationInfoPanel
                  contentId={contentId}
                  messages={messages}
                  onInfoFound={(info) => onFoundationInfoFound(contentId, info)}
                />
              )}
              {isVerified && place.official?.sourceFetchedAt && (
                <p className="text-xs text-text-muted">
                  {messages.formatSourceFetchedAt(formatSeoulDateTime(place.official.sourceFetchedAt))}
                </p>
              )}
              {hasCandidates && (
                <MatchDecision
                  matchCandidates={matchCandidates}
                  retrievalMode={retrievalMode}
                  chosenOfficialTitle={isVerified ? (place.official?.title ?? null) : null}
                  messages={messages}
                />
              )}
              {/* 분석 결과(공식 정보, 대조 응답, 후보)와 재단 응답 원본 */}
              <RawDataList data={{ place, foundation: foundationInfo?.raw ?? foundationInfo }} messages={messages} />
            </div>
          </Collapsible>
      </div>

      {hasMap && (
        <PlaceDetailMap
          places={places}
          selectedPlaceId={place.placeMentionId}
          onPlaceSelected={onPlaceSelected}
          messages={messages}
        />
      )}
    </article>
  );
}
