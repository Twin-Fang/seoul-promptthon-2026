"use client";

import { useState } from "react";
import type { AnalyzedPlace, RetrievalMode } from "@/api/seoulitApiTypes";
import type { VideoTimeline } from "@/api/seoulitTimelineApiTypes";
import { formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { Collapsible } from "@/design/components/Collapsible";
import { Icon } from "@/design/components/Icon";
import { LinkButton } from "@/design/components/LinkButton";
import { joinClassNames } from "@/design/joinClassNames";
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
import { hasPlaceDots, PlaceDetailMap } from "./PlaceDetailMap";
import { PlaceFeedback } from "./PlaceFeedback";
import { SaveButton } from "./PlaceCards";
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
  onSeekRequested: (seconds: number) => void;
}

/** 선택한 장소 상세: 왼쪽(이름·저장, 공식 정보, 교차 확인, 의견, 접힌 자세한 정보) + 오른쪽 지도 (좌표 없으면 지도 칸 없음) */
export function PlaceDetail({
  place,
  places,
  onPlaceSelected,
  shareId,
  retrievalMode,
  messages,
  videoAppearance,
  onSeekRequested,
}: PlaceDetailProps) {
  // 재단 공식 정보 조회에서 받은 안내 페이지 주소 (장소별)
  const [officialPage, setOfficialPage] = useState<{ contentId: string; url: string } | null>(null);
  const resultMessages = getResultMessages(messages.uiLanguage);
  const isVerified = place.matchStatus === "MATCHED" && place.official !== null;
  const locatedPlace = isVerified ? null : (place.locatedPlace ?? null);
  const matchCandidates = place.matchCandidates ?? [];
  const contentId = isVerified ? (place.official?.contentId ?? null) : null;
  const officialPageUrl = officialPage?.contentId === contentId ? officialPage?.url : null;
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
            <OfficialPlaceFacts official={place.official} messages={messages} />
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

        {/* 시안에 없는 정보는 접어 둠 (등장 시각, 재단 공식 정보, 판정 과정) */}
        {(videoAppearance || contentId || hasCandidates) && (
          <Collapsible summary={resultMessages.moreInfoTitle}>
            <div className="flex flex-col gap-4 pt-4">
              {videoAppearance && (
                <PlaceAppearances
                  label={getTimelineMessages(messages.uiLanguage).appearsAtLabel}
                  appearances={videoAppearance.appearances}
                  onSeekRequested={onSeekRequested}
                />
              )}
              {contentId && (
                <FoundationInfoPanel
                  contentId={contentId}
                  messages={messages}
                  onOfficialPageFound={(url) => setOfficialPage({ contentId, url })}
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
            </div>
          </Collapsible>
        )}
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
