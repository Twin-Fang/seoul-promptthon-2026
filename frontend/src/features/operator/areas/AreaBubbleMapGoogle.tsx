"use client";

import { useEffect, useRef, useState } from "react";
import {
  loadGoogleMaps,
  subscribeGoogleMapsFailure,
  type GoogleMapsApi,
  type GoogleMarker,
} from "@/design/maps/loadGoogleMaps";
import { joinClassNames } from "@/design/joinClassNames";
import { readAreaMapColors, type AreaMapColors } from "./areaMapColors";
import type { AreaBubbleMapProps } from "./AreaBubbleMap";
import { toBubbleRadius } from "./bubbleRadius";

const BOUNDS_PADDING_PIXELS = 40;
const MAXIMUM_FIT_ZOOM_LEVEL = 14;
const SELECTED_STROKE_WEIGHT = 3;
const REGULAR_STROKE_WEIGHT = 1.5;
// 지도 글자 언어
const MAP_LANGUAGE = "ko";

/** 지역 원 지도 (Google): 영상 수만큼 큰 원, 원을 누르면 선택 */
export function AreaBubbleMapGoogle({
  apiKey,
  areas,
  selectedName,
  onAreaSelected,
  onMapUnavailable,
  size,
}: AreaBubbleMapProps & { apiKey: string; onMapUnavailable: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapState, setMapState] = useState<{
    maps: GoogleMapsApi;
    markers: Map<string, GoogleMarker>;
    colors: AreaMapColors;
  } | null>(null);
  const callbacksRef = useRef({ onAreaSelected, onMapUnavailable });
  useEffect(() => {
    callbacksRef.current = { onAreaSelected, onMapUnavailable };
  }, [onAreaSelected, onMapUnavailable]);

  // 키 거부 > 대체 지도
  useEffect(() => subscribeGoogleMapsFailure(() => callbacksRef.current.onMapUnavailable()), []);

  // 지도와 원 만들기
  useEffect(() => {
    let isDisposed = false;
    let markers = new Map<string, GoogleMarker>();
    loadGoogleMaps(apiKey, MAP_LANGUAGE)
      .then((maps) => {
        if (isDisposed || containerRef.current === null || areas.length === 0) return;
        const map = new maps.Map(containerRef.current, {
          center: { lat: areas[0].latitude, lng: areas[0].longitude },
          zoom: MAXIMUM_FIT_ZOOM_LEVEL,
          mapTypeControl: false,
          streetViewControl: false,
          // 페이지 스크롤을 가로채지 않음
          gestureHandling: "cooperative",
        });
        markers = new Map(
          areas.map((area) => {
            const marker = new maps.Marker({
              map,
              position: { lat: area.latitude, lng: area.longitude },
              title: `${area.name} · 영상 ${area.videoCount}개`,
              // 이름 글자: 큰 지도는 모든 지역, 작은 지도는 떠오르는 곳만
              label: size === "large" || area.isRising ? { text: area.name, className: "seoulit-area-label" } : undefined,
            });
            marker.addListener("click", () => callbacksRef.current.onAreaSelected(area.name));
            return [area.name, marker];
          }),
        );
        const bounds = new maps.LatLngBounds();
        areas.forEach((area) => bounds.extend({ lat: area.latitude, lng: area.longitude }));
        map.fitBounds(bounds, BOUNDS_PADDING_PIXELS);
        // 지역이 한두 곳이면 너무 확대됨 > 상한 적용
        maps.event.addListenerOnce(map, "idle", () => {
          if ((map.getZoom() ?? 0) > MAXIMUM_FIT_ZOOM_LEVEL) map.setZoom(MAXIMUM_FIT_ZOOM_LEVEL);
        });
        setMapState({ maps, markers, colors: readAreaMapColors() });
      })
      .catch(() => callbacksRef.current.onMapUnavailable());
    return () => {
      isDisposed = true;
      setMapState(null);
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [apiKey, areas, size]);

  // 크기·색·선택 반영: 원 모양만 바꿈
  useEffect(() => {
    if (mapState === null) return;
    const maximumVideoCount = Math.max(...areas.map((area) => area.videoCount));
    for (const area of areas) {
      const isSelected = area.name === selectedName;
      const marker = mapState.markers.get(area.name);
      marker?.setIcon({
        path: mapState.maps.SymbolPath.CIRCLE,
        scale: toBubbleRadius(area.videoCount, maximumVideoCount),
        fillColor: area.isRising ? mapState.colors.risingFill : mapState.colors.regularFill,
        fillOpacity: 0.85,
        strokeColor: isSelected
          ? mapState.colors.selectedStroke
          : area.isRising ? mapState.colors.risingFill : mapState.colors.regularStroke,
        strokeWeight: isSelected ? SELECTED_STROKE_WEIGHT : REGULAR_STROKE_WEIGHT,
      });
      marker?.setZIndex(isSelected ? 1000 : area.isRising ? 100 : 1);
    }
  }, [mapState, areas, selectedName]);

  return (
    <div className="overflow-hidden rounded-notice border border-border">
      <div
        ref={containerRef}
        role="application"
        aria-label="떠오르는 지역 지도"
        className={joinClassNames("w-full", size === "large" ? "h-96 lg:h-[40rem]" : "h-64")}
      />
    </div>
  );
}
