"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AnalysisResponse } from "@/api/seoulitApiTypes";
import type { OfficialInfo } from "@/api/seoulitOfficialInfoApiTypes";
import { Badge } from "@/design/components/Badge";
import { readLinkedPlaceMentionId } from "@/core/resultAddress";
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
import { useScrollToLinkedPlace } from "./useScrollToLinkedPlace";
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
  // 링크(?place=번호)가 가리킨 장소 (결과에 없는 번호면 null: 보통처럼 첫 장소·맨 위)
  const [linkedPlaceId] = useState(() => {
    const linkedId = typeof window === "undefined" ? null : readLinkedPlaceMentionId();
    return analysis.places.some((place) => place.placeMentionId === linkedId) ? linkedId : null;
  });
  // 지도가 매번 다시 만들어지지 않게 고정
  const places = useMemo(() => orderPlacesByAppearance(analysis), [analysis]);
  // 고른 장소 > 링크의 장소, 둘 다 없거나 사라졌으면 첫 장소 (교통 조회는 사용자가 직접 고른 장소만)
  const selectedIndex = Math.max(
    places.findIndex((place) => place.placeMentionId === (chosenPlaceId ?? linkedPlaceId)),
    0,
  );
  const placeDetailRef = useRef<HTMLDivElement>(null);
  useScrollToLinkedPlace(placeDetailRef, linkedPlaceId !== null);
  const selectedPlace = places.at(selectedIndex);
  const isVerifiedSelection = selectedPlace?.matchStatus === "MATCHED" && selectedPlace.official !== null;
  const coordinates = isVerifiedSelection ? selectedPlace.official : selectedPlace?.locatedPlace;
  const placeInfo = usePlaceInfo(
    coordinates?.latitude ?? null,
    coordinates?.longitude ?? null,
    messages.uiLanguage,
    selectedPlace !== undefined && selectedPlace.placeMentionId === chosenPlaceId,
  );
  // 재단 공식 정보 (장소·언어별, 지하철 출구를 가는 방법 카드에도 사용)
  const [foundation, setFoundation] = useState<{ key: string; info: OfficialInfo } | null>(null);
  const foundationKey = `${selectedPlace?.official?.contentId}:${messages.uiLanguage}`;
  const foundationInfo = isVerifiedSelection && foundation?.key === foundationKey ? foundation.info : null;
  const sectionContent = selectedPlace
    ? toResultSectionContent(selectedPlace, placeInfo, messages, foundationInfo?.subwayInfo ?? null)
    : null;
  const menu = (
    <ResultMenu
      availableIds={sectionContent?.availableSectionIds ?? []}
      uiLanguage={messages.uiLanguage}
    />
  );

  return (
    <div className="flex flex-col">
      {menuSlot ? createPortal(menu, menuSlot) : menu}
      <div className="flex flex-col gap-6">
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

      {/* 시안 구역 간격: 타임라인 64, 장소 상세 110, 아래 구역 164 */}
      <div className="mt-10 lg:mt-16">
      <PlaceTimelineRow
        analysis={analysis}
        places={places}
        selectedPlaceId={selectedPlace?.placeMentionId}
        onPlaceSelected={setChosenPlaceId}
        status={timelineStatus}
        messages={messages}
      />
      </div>

      {/* scroll-mt: 고정 머리줄(위 메뉴 줄)에 이름이 가리지 않게 */}
      <div ref={placeDetailRef} className="mt-10 scroll-mt-6 lg:mt-27.5">
      {selectedPlace ? (
        <SavedPlaceOriginContext value={{ shareId: analysis.shareId ?? null, uiLanguage: messages.uiLanguage }}>
          <PlaceDetail
            place={selectedPlace}
            places={places}
            onPlaceSelected={setChosenPlaceId}
            shareId={analysis.shareId}
            retrievalMode={analysis.retrievalMode}
            messages={messages}
            foundationInfo={foundationInfo}
            onFoundationInfoFound={(contentId, info) =>
              setFoundation({ key: `${contentId}:${messages.uiLanguage}`, info })
            }
          />
        </SavedPlaceOriginContext>
      ) : (
        // 영상 장면을 읽는 중에는 "장소 없음"을 아직 말하지 않음
        !timelineStatus?.isPending && (
          <EmptyState title={messages.noPlaceTitle} description={messages.noPlaceDescription} />
        )
      )}
      </div>

      {selectedPlace && sectionContent && (
        <div className="mt-16 lg:mt-41">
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
        </div>
      )}
    </div>
  );
}
