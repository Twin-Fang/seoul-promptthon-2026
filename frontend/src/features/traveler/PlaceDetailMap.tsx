"use client";

import { useMemo, useState } from "react";
import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { PlaceDotMap, type PlaceDot } from "@/design/components/PlaceDotMap";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { UiLanguage } from "@/core/uiLanguages";
import { toLocalizedPlaceName } from "./toLocalizedPlaceName";
import { toPlaceDotClassName } from "./toPlaceSource";

interface PlaceDetailMapProps {
  // 카드 줄 순서의 전체 장소
  places: AnalyzedPlace[];
  selectedPlaceId: number;
  onPlaceSelected: (placeMentionId: number) => void;
  messages: TravelerMessages;
}

/** 지도에 찍을 좌표: 공식·인허가 데이터만 (카카오 검색 좌표는 다른 지도에 찍지 않음) */
function toPlaceDot(place: AnalyzedPlace, placeIndex: number, uiLanguage?: UiLanguage): PlaceDot[] {
  const source =
    place.official ?? (place.locatedPlace?.source === "publicData" ? place.locatedPlace : null);
  if (!source || source.latitude === null || source.longitude === null) {
    return [];
  }
  return [
    {
      id: place.placeMentionId,
      latitude: source.latitude,
      longitude: source.longitude,
      label: uiLanguage ? toLocalizedPlaceName(place, uiLanguage) : place.displayName,
      colorClassName: toPlaceDotClassName(placeIndex),
    },
  ];
}

/** 지도에 찍을 좌표가 하나라도 있는지 (없으면 지도 칸 자체를 숨김) */
export const hasPlaceDots = (places: AnalyzedPlace[]) => places.flatMap((place, placeIndex) => toPlaceDot(place, placeIndex)).length > 0;

/** 장소 지도: 타임라인과 같은 색 점, 선택 연동 */
export function PlaceDetailMap({ places, selectedPlaceId, onPlaceSelected, messages }: PlaceDetailMapProps) {
  const [isMapUnavailable, setIsMapUnavailable] = useState(false);
  const dots = useMemo(() => places.flatMap((place, placeIndex) => toPlaceDot(place, placeIndex, messages.uiLanguage)), [places, messages.uiLanguage]);
  const hasSelectedDot = dots.some((dot) => dot.id === selectedPlaceId);

  if (isMapUnavailable) {
    return (
      <p className="flex min-h-40 items-center justify-center rounded-field bg-surface-muted p-6 text-center text-sm text-text-muted">
        {messages.mapUnavailableText}
      </p>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <PlaceDotMap
        dots={dots}
        selectedId={selectedPlaceId}
        onDotSelected={onPlaceSelected}
        mapLabel={messages.mapLabel}
        language={messages.uiLanguage}
        onMapUnavailable={() => setIsMapUnavailable(true)}
      />
      {!hasSelectedDot && (
        <p className="text-sm text-text-muted">{getResultMessages(messages.uiLanguage).noMapText}</p>
      )}
    </div>
  );
}
