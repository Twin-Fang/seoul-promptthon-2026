"use client";

import { useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import { SavedPlaceOriginContext } from "@/core/savedPlaceOrigin";
import { EmptyState } from "@/design/components/EmptyState";
import { Icon } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { orderPlacesByAppearance } from "./orderPlacesByAppearance";
import { PlaceDetail } from "./PlaceDetail";
import { PlaceTimelineRow } from "./PlaceTimelineRow";
import { ResultMenu } from "./ResultMenu";
import { ResultSections } from "./ResultSections";
import { toResultSectionContent } from "./toResultSectionContent";
import { toSuspiciousSignalText } from "./toSuspiciousSignalText";
import { usePlaceInfo } from "./usePlaceInfo";
import { VideoHeader } from "./VideoHeader";
import type { VideoTimelineStatus } from "./useVideoTimeline";

interface AnalysisResultCardsProps {
  analysis: AnalysisResponse;
  messages: TravelerMessages;
  // 머리글 아래 내 정보 상자
  profileBox?: ReactNode;
  // 머리줄의 메뉴 자리 (없으면 결과 위에 붙임)
  menuSlot?: HTMLElement | null;
  // 타임라인 분석 중·실패 상태 (대상이 아니면 null)
  timelineStatus?: VideoTimelineStatus | null;
}

/** 결과 시안에 맞춰 장소 타임라인과 실제 장소 정보만 조합한다. */
export function AnalysisResultCards({
  analysis,
  messages,
  profileBox,
  menuSlot,
  timelineStatus = null,
}: AnalysisResultCardsProps) {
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
  const sectionContent = selectedPlace ? toResultSectionContent(selectedPlace, placeInfo, messages) : null;
  const menu = (
    <ResultMenu
      availableIds={sectionContent?.availableSectionIds ?? []}
      uiLanguage={messages.uiLanguage}
    />
  );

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
        <SavedPlaceOriginContext value={{ shareId: analysis.shareId ?? null, uiLanguage: messages.uiLanguage }}>
          <PlaceDetail
            place={selectedPlace}
            places={places}
            onPlaceSelected={setChosenPlaceId}
            shareId={analysis.shareId}
            retrievalMode={analysis.retrievalMode}
            messages={messages}
          />
        </SavedPlaceOriginContext>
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
            currentVideoId={analysis.video.platform === "YOUTUBE" ? analysis.video.externalVideoId : null}
            messages={messages}
          />
        </SavedPlaceOriginContext>
      )}

    </div>
  );
}
