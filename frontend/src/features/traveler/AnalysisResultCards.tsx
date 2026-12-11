"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import { SavedPlaceOriginContext } from "@/core/savedPlaceOrigin";
import { EmptyState } from "@/design/components/EmptyState";
import { Icon } from "@/design/components/Icon";
import { InlineStatus } from "@/design/components/InlineStatus";
import { SectionHeading } from "@/design/components/SectionHeading";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { InsightBlock } from "./InsightBlock";
import { toPlaceMoment } from "./toPlaceMoment";
import { orderPlacesByAppearance } from "./orderPlacesByAppearance";
import { PlaceDetail } from "./PlaceDetail";
import { PlaceTimelineRow } from "./PlaceTimelineRow";
import { ResultMenu } from "./ResultMenu";
import { ResultSections } from "./ResultSections";
import { RouteSection } from "./RouteSection";
import { toResultSectionContent } from "./toResultSectionContent";
import { toSuspiciousSignalText } from "./toSuspiciousSignalText";
import { usePlaceInfo } from "./usePlaceInfo";
import { VideoHeader } from "./VideoHeader";
import { VideoTimelineSection, type VideoPlayback } from "./VideoTimelineSection";
import type { VideoTimelineStatus } from "./useVideoTimeline";

// 코스에 필요한 최소 장소 수 (서버도 2곳 미만이면 INVALID_INPUT)
const MINIMUM_ROUTE_PLACE_COUNT = 2;

interface AnalysisResultCardsProps {
  analysis: AnalysisResponse;
  // 캡션을 같이 보냈으면 캡션 붙여넣기 안내 생략
  hasSubmittedCaption: boolean;
  messages: TravelerMessages;
  // 공유, JSON 보기
  headerActions?: ReactNode;
  // 머리글 아래 내 정보 상자
  profileBox?: ReactNode;
  // 머리줄의 메뉴 자리 (없으면 결과 위에 붙임)
  menuSlot?: HTMLElement | null;
  // 읽기 전용(공유 페이지)이면 코스 구역 생략
  isReadOnly?: boolean;
  // 타임라인 분석 중·실패 상태 (대상이 아니면 null)
  timelineStatus?: VideoTimelineStatus | null;
}

/** 분석 결과: 머리글 > 내 정보 > 타임라인·장소 줄 > 선택한 장소 > 영상 > 코스 > 요약·공유 (여행자·공유 화면 공용) */
export function AnalysisResultCards({
  analysis,
  hasSubmittedCaption,
  messages,
  headerActions,
  profileBox,
  menuSlot,
  isReadOnly = false,
  timelineStatus = null,
}: AnalysisResultCardsProps) {
  const playbackRef = useRef<VideoPlayback>(null);
  const [chosenPlaceId, setChosenPlaceId] = useState<number | null>(null);
  // 지도가 매번 다시 만들어지지 않게 고정
  const places = useMemo(() => orderPlacesByAppearance(analysis), [analysis]);
  // 고른 장소가 없거나 사라졌으면 첫 장소
  const selectedIndex = Math.max(
    places.findIndex((place) => place.placeMentionId === chosenPlaceId),
    0,
  );
  const selectedPlace = places.at(selectedIndex);
  const isVerifiedSelection = selectedPlace?.matchStatus === "MATCHED" && selectedPlace.official !== null;
  const coordinates = isVerifiedSelection ? selectedPlace.official : selectedPlace?.locatedPlace;
  const placeInfo = usePlaceInfo(
    coordinates?.latitude ?? null,
    coordinates?.longitude ?? null,
    messages.uiLanguage,
    selectedPlace !== undefined && selectedPlace.placeMentionId === chosenPlaceId,
  );
  const hasRouteSection = !isReadOnly && analysis.places.length > 0;
  const sectionContent = selectedPlace ? toResultSectionContent(selectedPlace, placeInfo, messages) : null;
  const menu = (
    <ResultMenu
      availableIds={sectionContent?.availableSectionIds ?? []}
      uiLanguage={messages.uiLanguage}
    />
  );
  const placesWithCoordinatesCount = analysis.places.filter(
    (place) =>
      place.matchStatus === "MATCHED" &&
      place.official !== null &&
      place.official.latitude !== null &&
      place.official.longitude !== null,
  ).length;
  const hasCrowdForecast = analysis.places.some(
    (place) => (place.realtime?.forecasts.length ?? 0) > 0,
  );
  const isLiveCrowdDataConnected = !analysis.places.some(
    (place) => place.realtimeUnavailableReason === "KEY_NOT_CONFIGURED",
  );
  const shouldShowMetadataHint =
    !isReadOnly && !analysis.video.hasFullMetadata && !hasSubmittedCaption;

  return (
    <div className="flex flex-col gap-10">
      {menuSlot ? createPortal(menu, menuSlot) : menu}
      <div className="flex flex-col gap-5">
        <VideoHeader analysis={analysis} messages={messages} />
        {analysis.hasSuspiciousInstruction && (
          <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-text">
            <Badge tone="alert">
              <Icon name="warning" className="size-3.5" />
              {messages.suspiciousInstructionBadge}
            </Badge>
            {messages.suspiciousInstructionBody}
            {toSuspiciousSignalText(analysis.suspiciousInstructionSignals, messages)}
          </p>
        )}
        {shouldShowMetadataHint && (
          <InlineStatus tone="info" isMuted>
            {messages.metadataHint}
          </InlineStatus>
        )}
        {profileBox}
      </div>

      <PlaceTimelineRow
        analysis={analysis}
        places={places}
        selectedPlaceId={selectedPlace?.placeMentionId}
        onPlaceSelected={setChosenPlaceId}
        status={timelineStatus}
        messages={messages}
      />

      {selectedPlace ? (
        <PlaceDetail
          place={selectedPlace}
          places={places}
          onPlaceSelected={setChosenPlaceId}
          shareId={analysis.shareId}
          retrievalMode={analysis.retrievalMode}
          messages={messages}
          moment={toPlaceMoment(selectedPlace, analysis.timeline)}
          videoAppearance={analysis.timeline?.places.find(
            (item) => item.placeMentionId === selectedPlace.placeMentionId,
          )}
          onSeekRequested={(seconds) => playbackRef.current?.seekTo(seconds)}
        />
      ) : (
        // 영상 장면을 읽는 중에는 "장소 없음"을 아직 말하지 않음
        !timelineStatus?.isPending && (
          <EmptyState title={messages.noPlaceTitle} description={messages.noPlaceDescription} />
        )
      )}

      {selectedPlace && sectionContent && (
        <SavedPlaceOriginContext value={{ shareId: analysis.shareId ?? null, uiLanguage: messages.uiLanguage }}>
          <ResultSections
            place={selectedPlace}
            content={sectionContent}
            isLoading={placeInfo.isLoading}
            hasFailed={placeInfo.hasFailed}
            messages={messages}
          />
        </SavedPlaceOriginContext>
      )}

      {analysis.timeline && (
        <VideoTimelineSection
          key={analysis.shareId}
          analysis={analysis}
          messages={messages}
          playbackRef={playbackRef}
        />
      )}

      {hasRouteSection && (
        <RouteSection
          key={analysis.analysisId}
          analysisId={analysis.analysisId}
          canMakeRoute={placesWithCoordinatesCount >= MINIMUM_ROUTE_PLACE_COUNT}
          hasCrowdForecast={hasCrowdForecast}
          isLiveCrowdDataConnected={isLiveCrowdDataConnected}
          messages={messages}
        />
      )}

      {(analysis.insight || headerActions) && (
        <section className="flex flex-col gap-5">
          <SectionHeading size="heading" title={getResultMessages(messages.uiLanguage).summarySectionTitle} />
          {analysis.insight && <InsightBlock insight={analysis.insight} messages={messages} />}
          {headerActions && <div className="flex flex-wrap gap-2">{headerActions}</div>}
        </section>
      )}
    </div>
  );
}
