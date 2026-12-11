"use client";

import { useState } from "react";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { GOOGLE_MAPS_API_KEY } from "@/design/maps/loadGoogleMaps";
import { AreaBubbleMapGoogle } from "./AreaBubbleMapGoogle";
import { AreaBubbleMapLeaflet } from "./AreaBubbleMapLeaflet";

export interface AreaBubbleMapProps {
  // 쇼츠가 1개 이상인 지역만 넘김
  areas: TrendArea[];
  selectedName: string | null;
  // 고른 분류 (null 이면 전체): 원 크기·숫자가 그 분류의 쇼츠 수로 바뀜
  categoryName: string | null;
  onAreaSelected: (name: string) => void;
}

/** 지역 원 지도: 원 크기 = 쇼츠 수, 급상승은 진한 분홍, 늘어난 곳은 연한 분홍. 구글 지도, 키가 없거나 실패하면 OpenStreetMap */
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
