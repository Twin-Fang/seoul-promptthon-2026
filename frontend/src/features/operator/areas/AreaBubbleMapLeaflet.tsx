"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import { joinClassNames } from "@/design/joinClassNames";
import { readAreaMapColors, type AreaMapColors } from "./areaMapColors";
import type { AreaBubbleMapProps } from "./AreaBubbleMap";
import { toBubbleRadius } from "./bubbleRadius";

// OpenStreetMap 타일과 출처 표기 (ODbL: 출처 필수)
const TILE_URL_TEMPLATE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const BOUNDS_PADDING_PIXELS = 40;
const MAXIMUM_FIT_ZOOM_LEVEL = 14;
// 고른 지역의 테두리 굵기, 보통 지역의 테두리 굵기 (픽셀)
const SELECTED_STROKE_WEIGHT = 3;
const REGULAR_STROKE_WEIGHT = 1.5;

/** 지역 원 지도 (Leaflet): 전체 지역이 보이게 맞춤, 원을 누르면 선택 */
export function AreaBubbleMapLeaflet({
  areas,
  selectedName,
  onAreaSelected,
  size,
}: AreaBubbleMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapState, setMapState] = useState<{
    circles: Map<string, CircleMarker>;
    colors: AreaMapColors;
  } | null>(null);
  const onAreaSelectedRef = useRef(onAreaSelected);
  useEffect(() => {
    onAreaSelectedRef.current = onAreaSelected;
  }, [onAreaSelected]);

  // 지도와 원 만들기 (Leaflet 은 window 가 필요 > 동적 로드)
  useEffect(() => {
    let isDisposed = false;
    let map: LeafletMap | null = null;
    import("leaflet").then((leafletModule) => {
      const leaflet = leafletModule.default ?? leafletModule;
      if (isDisposed || containerRef.current === null || areas.length === 0) {
        return;
      }
      const colors = readAreaMapColors();
      const maximumVideoCount = Math.max(...areas.map((area) => area.videoCount));
      map = leaflet.map(containerRef.current, { scrollWheelZoom: false });
      leaflet.tileLayer(TILE_URL_TEMPLATE, { attribution: TILE_ATTRIBUTION }).addTo(map);
      const leafletMap = map;
      const circles = new Map(
        areas.map((area) => [
          area.name,
          leaflet
            .circleMarker([area.latitude, area.longitude], {
              radius: toBubbleRadius(area.videoCount, maximumVideoCount),
              fillOpacity: 0.85,
            })
            // 이름 글자: 큰 지도는 모든 지역, 작은 지도는 떠오르는 곳만
            .bindTooltip(`${area.name}${area.isRising ? ` ${area.multiple.toFixed(1)}배` : ""}`, {
              permanent: size === "large" || area.isRising,
              direction: "right",
              offset: [toBubbleRadius(area.videoCount, maximumVideoCount), 0],
              className: "seoulit-area-label",
            })
            .on("click", () => onAreaSelectedRef.current(area.name))
            .addTo(leafletMap),
        ]),
      );
      map.fitBounds(
        leaflet.latLngBounds(areas.map((area) => [area.latitude, area.longitude] as [number, number])),
        { padding: [BOUNDS_PADDING_PIXELS, BOUNDS_PADDING_PIXELS], maxZoom: MAXIMUM_FIT_ZOOM_LEVEL },
      );
      setMapState({ circles, colors });
    });
    return () => {
      isDisposed = true;
      setMapState(null);
      map?.remove();
    };
  }, [areas, size]);

  // 색·선택 반영: 지도는 다시 만들지 않고 원 모양만 바꿈
  useEffect(() => {
    if (mapState === null) return;
    for (const area of areas) {
      const isSelected = area.name === selectedName;
      mapState.circles.get(area.name)?.setStyle({
        fillColor: area.isRising ? mapState.colors.risingFill : mapState.colors.regularFill,
        color: isSelected ? mapState.colors.selectedStroke : area.isRising ? mapState.colors.risingFill : mapState.colors.regularStroke,
        weight: isSelected ? SELECTED_STROKE_WEIGHT : REGULAR_STROKE_WEIGHT,
      });
      if (isSelected) mapState.circles.get(area.name)?.bringToFront();
    }
  }, [mapState, areas, selectedName]);

  return (
    <div className="seoulit-route-map isolate overflow-hidden rounded-notice border border-border">
      <div
        ref={containerRef}
        role="application"
        aria-label="떠오르는 지역 지도"
        className={joinClassNames("w-full", size === "large" ? "h-96 lg:h-[40rem]" : "h-64")}
      />
    </div>
  );
}
