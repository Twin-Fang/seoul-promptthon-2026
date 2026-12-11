"use client";

import { useState } from "react";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { GOOGLE_MAPS_API_KEY } from "@/design/maps/loadGoogleMaps";
import { AreaBubbleMapGoogle } from "./AreaBubbleMapGoogle";
import { AreaBubbleMapLeaflet } from "./AreaBubbleMapLeaflet";

export interface AreaBubbleMapProps {
  // 영상이 1개 이상인 지역만 넘김
  areas: TrendArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
  // compact: 첫 화면의 작은 지도, large: 뜨는 지역 화면의 큰 지도
  size: "compact" | "large";
}

/** 지역 원 지도: 원 크기 = 영상 수, 떠오르는 곳은 강조색. 구글 지도, 키가 없거나 실패하면 OpenStreetMap */
export function AreaBubbleMap(props: AreaBubbleMapProps) {
  const [hasGoogleFailed, setHasGoogleFailed] = useState(false);
  return GOOGLE_MAPS_API_KEY && !hasGoogleFailed ? (
    <AreaBubbleMapGoogle
      {...props}
      apiKey={GOOGLE_MAPS_API_KEY}
      onMapUnavailable={() => setHasGoogleFailed(true)}
    />
  ) : (
    <AreaBubbleMapLeaflet {...props} />
  );
}
