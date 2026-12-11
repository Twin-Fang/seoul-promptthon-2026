"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import type { BubbleElement } from "./areaBubbleElement";
import type { AreaBubbleMapProps } from "./AreaBubbleMap";
import { applyBubbleStates, createBubbleElements } from "./areaBubbleStates";
import { pickCoreAreas } from "./pickCoreAreas";

// OpenStreetMap 타일과 출처 표기 (ODbL: 출처 필수)
const TILE_URL_TEMPLATE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const BOUNDS_PADDING_PIXELS = 56;
const MAXIMUM_FIT_ZOOM_LEVEL = 14;
// 고른 원을 다른 원 위로 올리는 값
const SELECTED_Z_INDEX_OFFSET = 1000;

/** 지역 원 지도 (Leaflet): 중심 지역에 맞춤, 원 조각을 지도 위에 얹음 */
export function AreaBubbleMapLeaflet({
  areas,
  selectedName,
  categoryName,
  onAreaSelected,
}: AreaBubbleMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  // 직전에 고른 지역 (처음 로드 때는 이동하지 않기 위함)
  const previousSelectedNameRef = useRef(selectedName);
  const [mapState, setMapState] = useState<{
    bubbles: Map<string, BubbleElement>;
    markers: Map<string, Marker>;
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
      if (isDisposed || containerRef.current === null || areas.length === 0) return;
      map = leaflet.map(containerRef.current, { scrollWheelZoom: false, zoomSnap: 0.25 });
      mapRef.current = map;
      leaflet.tileLayer(TILE_URL_TEMPLATE, { attribution: TILE_ATTRIBUTION }).addTo(map);
      // 화면 맞춤이 먼저 (지도 위치가 정해져야 원 기준점 요소가 만들어짐)
      map.fitBounds(
        leaflet.latLngBounds(pickCoreAreas(areas).map((area) => [area.latitude, area.longitude] as [number, number])),
        { padding: [BOUNDS_PADDING_PIXELS, BOUNDS_PADDING_PIXELS], maxZoom: MAXIMUM_FIT_ZOOM_LEVEL },
      );
      const bubbles = createBubbleElements(areas, (name) => onAreaSelectedRef.current(name));
      const markers = new Map<string, Marker>();
      for (const area of areas) {
        // 0 크기 기준점 위에 원 조각을 올림 (원 중심 = 좌표)
        const marker = leaflet
          .marker([area.latitude, area.longitude], {
            icon: leaflet.divIcon({ className: "", iconSize: [0, 0], html: "" }),
            keyboard: false,
          })
          .addTo(map);
        const anchor = marker.getElement();
        const bubble = bubbles.get(area.name);
        if (anchor !== undefined && bubble !== undefined) anchor.append(bubble.root);
        markers.set(area.name, marker);
      }
      setMapState({ bubbles, markers });
    });
    return () => {
      isDisposed = true;
      mapRef.current = null;
      setMapState(null);
      map?.remove();
    };
  }, [areas]);

  // 고른 지역이 화면 밖이면 그곳으로 이동 (보이는 지역·첫 로드는 그대로)
  useEffect(() => {
    if (previousSelectedNameRef.current === selectedName) return;
    previousSelectedNameRef.current = selectedName;
    const selectedArea = areas.find((area) => area.name === selectedName);
    const map = mapRef.current;
    if (selectedArea === undefined || map === null) return;
    const position: [number, number] = [selectedArea.latitude, selectedArea.longitude];
    if (!map.getBounds().contains(position)) map.panTo(position);
  }, [areas, selectedName]);

  // 분류·선택 반영: 지도는 다시 만들지 않고 원 모양만 바꿈
  useEffect(() => {
    if (mapState === null) return;
    applyBubbleStates(mapState.bubbles, { areas, selectedName, categoryName });
    mapState.markers.forEach((marker, name) =>
      marker.setZIndexOffset(name === selectedName ? SELECTED_Z_INDEX_OFFSET : 0),
    );
  }, [mapState, areas, selectedName, categoryName]);

  return (
    <div className="seoulit-route-map isolate overflow-hidden rounded-notice border border-border">
      <div
        ref={containerRef}
        role="application"
        aria-label="떠오르는 지역 지도"
        className="h-96 w-full lg:h-[40rem]"
      />
    </div>
  );
}
