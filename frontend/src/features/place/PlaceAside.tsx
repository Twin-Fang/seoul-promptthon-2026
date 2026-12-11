"use client";

import { useMemo, useState } from "react";
import type { NearbyBasicPlace } from "@/api/seoulitApiTypes";
import { PlaceDotMap, type PlaceDot } from "@/design/components/PlaceDotMap";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toPlaceDotClassName } from "@/features/traveler/toPlaceSource";

// 지도에 찍는 점 번호 (장소 1곳)
const PLACE_DOT_ID = 0;
const NO_OP = () => {};

/** 장소에 보여 줄 오른쪽 칸 구성: 열리는 사진, 쓸 수 있는 지도 (둘 다 없으면 칸 자체가 없음) */
export function usePlaceAside(place: NearbyBasicPlace) {
  const [isPhotoFailed, setIsPhotoFailed] = useState(false);
  const [isMapFailed, setIsMapFailed] = useState(false);
  const hasPhoto = place.imageUrl !== null && !isPhotoFailed;
  const hasMap = place.latitude !== null && place.longitude !== null && !isMapFailed;
  return {
    hasPhoto,
    hasMap,
    hasAside: hasPhoto || hasMap,
    onPhotoFailed: () => setIsPhotoFailed(true),
    onMapFailed: () => setIsMapFailed(true),
  };
}

interface PlaceAsideProps {
  place: NearbyBasicPlace;
  aside: ReturnType<typeof usePlaceAside>;
  messages: TravelerMessages;
}

/** 오른쪽 칸: 사진 > 지도 (사진이 없거나 안 열리면 지도가 자리를 채움, 좌표가 없으면 사진만) */
export function PlaceAside({ place, aside, messages }: PlaceAsideProps) {
  const dots = useMemo<PlaceDot[]>(
    () =>
      place.latitude === null || place.longitude === null
        ? []
        : [{ id: PLACE_DOT_ID, latitude: place.latitude, longitude: place.longitude, label: place.title, colorClassName: toPlaceDotClassName(0) }],
    [place.latitude, place.longitude, place.title],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {aside.hasPhoto && place.imageUrl !== null && (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
        <img
          src={place.imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={aside.onPhotoFailed}
          className="aspect-[23/15] w-full rounded-field object-cover"
        />
      )}
      {aside.hasMap && (
        <PlaceDotMap
          dots={dots}
          selectedId={PLACE_DOT_ID}
          onDotSelected={NO_OP}
          mapLabel={messages.mapLabel}
          language={messages.uiLanguage}
          onMapUnavailable={aside.onMapFailed}
          heightClassName={aside.hasPhoto ? "h-80 lg:h-90" : "h-96 lg:h-120"}
        />
      )}
    </div>
  );
}
