"use client";

import { toLocalizedPlaceName } from "./toLocalizedPlaceName";
import { Fragment } from "react";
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
import { McpCallTrail } from "./McpCallTrail";
import { toPlaceMcpTools } from "./mcpToolSources";
import { McpToolMark } from "@/features/shared/McpToolMark";
import { getMcpMessages } from "@/i18n/mcpMessages";
import { OfficialPlaceExtraFacts, OfficialPlaceFacts } from "./OfficialPlaceFacts";
import { OpenStatusLine } from "./OpenStatusLine";
import { hasPlaceDots, PlaceDetailMap } from "./PlaceDetailMap";
import { PlaceFeedback } from "./PlaceFeedback";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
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
  const placeName = toLocalizedPlaceName(place, messages.uiLanguage);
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
  // 이 장소 값을 채운 MCP 도구 (예전 저장 결과는 빈 목록 > 판정 과정만 자세한 정보에)
  const mcpTools = toPlaceMcpTools(place, foundationInfo !== null);
  const matchDecision = hasCandidates ? (
    <MatchDecision
      matchCandidates={matchCandidates}
      retrievalMode={retrievalMode}
      placeName={place.nameOriginal}
      chosenOfficialTitle={isVerified ? (place.official?.title ?? null) : null}
      messages={messages}
    />
  ) : null;
  const subtitles = [
    place.nameOriginal !== placeName ? place.nameOriginal : null,
    messages.toCategoryName(toAnalyzedPlaceKind(place)),
  ].filter(Boolean);

  return (
    <article className={joinClassNames("grid items-start gap-6", hasMap && "lg:grid-cols-[minmax(0,32.375rem)_1fr] lg:gap-4")}>
      <div
        key={place.placeMentionId}
        className={joinClassNames("flex min-w-0 animate-rise flex-col gap-4", !hasMap && "max-w-lg")}
      >
        {/* 시안 간격: 이름 > 16 > 원어 이름·분류 > 12 > 일치 줄 > 24 > 공식 정보 */}
        <header className="relative mb-2 flex flex-col pr-16">
          <h2 className="font-display text-feature font-bold! tracking-heading break-words text-text lg:text-section">
            {placeName}
          </h2>
          <SaveButton
            placeName={placeName}
            category={["restaurant", "cafe"].includes(place.category ?? "") ? "RESTAURANT" : "ATTRACTION"}
            label={resultMessages.savePlaceLabel}
            details={{
              label: messages.toCategoryName(toAnalyzedPlaceKind(place)),
              labelLanguage: messages.uiLanguage,
              // 결과 화면이 보여 주는 사진과 같은 값: 재단 정보 첫 사진, 없으면 공식 장소 사진
              imageUrl: foundationInfo?.images[0] ?? place.official?.extras?.imageUrl ?? null,
              source: null,
              placeMentionId: place.placeMentionId,
              placeOriginKind: "VIDEO",
            }}
            className="absolute top-0 right-0"
          />
          {subtitles.length > 0 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-base leading-4 tracking-compact">
              {subtitles.map((subtitle, subtitleIndex) => (
                <Fragment key={subtitle}>
                  {subtitleIndex > 0 && <span aria-hidden className="h-3 w-px bg-border-strong" />}
                  <span className={subtitleIndex === subtitles.length - 1 ? "text-text-subtitle" : "text-text"}>{subtitle}</span>
                </Fragment>
              ))}
            </p>
          )}
          {isVerified ? (
            <p className="mt-3 flex items-center gap-1.5 text-sm leading-3.5 font-bold tracking-compact text-tag-teal">
              <Icon name="check" className="size-3.5" />
              {resultMessages.officialMatchText}
            </p>
          ) : (
            <p className="mt-3">
              <Badge tone={locatedPlace ? "verified" : "alert"}>
                {locatedPlace ? messages.locatedBadgeText[locatedPlace.source] : messages.unverifiedBadge}
              </Badge>
            </p>
          )}
          <McpToolMark toolNames={mcpTools} label={getMcpMessages(messages.uiLanguage).toolMarkLabel} className="mt-2.5" />
          {contentId && (
            <div className="mt-2">
              <OpenStatusLine contentId={contentId} messages={messages} />
            </div>
          )}
        </header>

        <section className="flex flex-col gap-6 rounded-field bg-surface-muted p-6">
          {isVerified && place.official !== null ? (
            <OfficialPlaceFacts
              official={place.official}
              foundationSubwayInfo={foundationInfo?.subwayInfo}
              messages={messages}
            />
          ) : locatedPlace ? (
            <>
              <h3 className="text-lg leading-none font-semibold tracking-compact text-text-panel-title">{resultMessages.locatedPanelTitle}</h3>
              <LocatedPlaceFacts locatedPlace={locatedPlace} messages={messages} />
            </>
          ) : (
            <p className="text-base text-text-muted">{messages.unverifiedBody}</p>
          )}
          {(mapUrl || officialPageUrl) && (
            // 시안 버튼 154x48, 모서리 8, 간격 8
            <div className="mt-3 flex flex-wrap gap-2">
              {mapUrl && (
                <LinkButton href={mapUrl} isExternal variant="primary" className="h-12! min-w-38.5 rounded-control! bg-brand! text-lg! tracking-heading">
                  {resultMessages.openMapButton}
                </LinkButton>
              )}
              {officialPageUrl && (
                <LinkButton href={officialPageUrl} isExternal variant="outline" className="h-12! min-w-38.5 rounded-control! border-text/30! bg-surface! text-lg! tracking-heading">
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

        {/* 값을 채운 MCP 도구와 AI 판정 과정 (펼쳐 봄) */}
        {mcpTools.length > 0 && (
          <McpCallTrail place={place} toolNames={mcpTools} matchDecision={matchDecision} messages={messages} />
        )}

        {/* 재단 공식 정보와 판정 과정은 필요할 때만 펼쳐 본다. */}
        <Collapsible summary={resultMessages.moreInfoTitle}>
            <div className="flex flex-col gap-4 pt-4">
              {/* 시안 표에 없는 공식 값 (사진, 소개, 전체 역 등)과 지도 링크 */}
              {isVerified && place.official !== null && (
                <OfficialPlaceExtraFacts official={place.official} foundationSubwayInfo={foundationInfo?.subwayInfo} messages={messages} />
              )}
              {place.mapLinks && <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />}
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
              {/* MCP 확인 과정이 없는 예전 결과만 판정 과정을 여기에 */}
              {mcpTools.length === 0 && matchDecision}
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
