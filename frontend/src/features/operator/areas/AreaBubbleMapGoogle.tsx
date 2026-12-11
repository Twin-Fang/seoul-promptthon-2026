"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_MAP_STYLES } from "@/design/maps/googleMapStyles";
import {
  loadGoogleMaps,
  subscribeGoogleMapsFailure,
  type GoogleLatLng,
  type GoogleMapsApi,
} from "@/design/maps/loadGoogleMaps";
import type { BubbleElement } from "./areaBubbleElement";
import type { AreaBubbleMapProps } from "./AreaBubbleMap";
import { applyBubbleStates, createBubbleElements } from "./areaBubbleStates";

const BOUNDS_PADDING_PIXELS = 60;
const MAXIMUM_FIT_ZOOM_LEVEL = 14;
// 지도 글자 언어
const MAP_LANGUAGE = "ko";

// 공용 타입에 없는 지도 겹침 기능 (원 조각을 지도 위 좌표에 붙임)
interface GoogleOverlayView {
  getPanes: () => { overlayMouseTarget: HTMLElement } | null;
  getProjection: () => { fromLatLngToDivPixel: (position: unknown) => { x: number; y: number } | null } | undefined;
  setMap: (map: unknown) => void;
  onAdd: () => void;
  draw: () => void;
  onRemove: () => void;
}
interface GoogleMapsWithOverlay extends GoogleMapsApi {
  OverlayView: new () => GoogleOverlayView;
  LatLng: new (latitude: number, longitude: number) => unknown;
}

/** 지역 원 지도 (Google): 원 조각을 지도 위 좌표에 붙임, 원을 누르면 선택 */
export function AreaBubbleMapGoogle({
  apiKey,
  areas,
  selectedName,
  categoryName,
  onAreaSelected,
  onMapUnavailable,
}: AreaBubbleMapProps & { apiKey: string; onMapUnavailable: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [bubbles, setBubbles] = useState<Map<string, BubbleElement> | null>(null);
  const callbacksRef = useRef({ onAreaSelected, onMapUnavailable });
  useEffect(() => {
    callbacksRef.current = { onAreaSelected, onMapUnavailable };
  }, [onAreaSelected, onMapUnavailable]);

  // 키 거부 > 대체 지도
  useEffect(() => subscribeGoogleMapsFailure(() => callbacksRef.current.onMapUnavailable()), []);

  // 지도와 원 만들기
  useEffect(() => {
    let isDisposed = false;
    const overlays: GoogleOverlayView[] = [];
    loadGoogleMaps(apiKey, MAP_LANGUAGE)
      .then((loadedMaps) => {
        if (isDisposed || containerRef.current === null || areas.length === 0) return;
        const maps = loadedMaps as GoogleMapsWithOverlay;
        const map = new maps.Map(containerRef.current, {
          center: { lat: areas[0].latitude, lng: areas[0].longitude },
          zoom: MAXIMUM_FIT_ZOOM_LEVEL,
          styles: GOOGLE_MAP_STYLES,
          clickableIcons: false,
          mapTypeControl: false,
          streetViewControl: false,
          // 페이지 스크롤을 가로채지 않음
          gestureHandling: "cooperative",
        });
        const createdBubbles = createBubbleElements(areas, (name) => callbacksRef.current.onAreaSelected(name));
        for (const area of areas) {
          const bubble = createdBubbles.get(area.name);
          if (bubble === undefined) continue;
          const overlay = new maps.OverlayView();
          overlay.onAdd = () => overlay.getPanes()?.overlayMouseTarget.append(bubble.root);
          overlay.draw = () => {
            const point = overlay.getProjection()?.fromLatLngToDivPixel(new maps.LatLng(area.latitude, area.longitude));
            if (point === null || point === undefined) return;
            bubble.root.style.left = `${point.x}px`;
            bubble.root.style.top = `${point.y}px`;
          };
          overlay.onRemove = () => bubble.root.remove();
          overlay.setMap(map);
          overlays.push(overlay);
        }
        const bounds = new maps.LatLngBounds();
        areas.forEach((area) => bounds.extend({ lat: area.latitude, lng: area.longitude } satisfies GoogleLatLng));
        map.fitBounds(bounds, BOUNDS_PADDING_PIXELS);
        // 지역이 한두 곳이면 너무 확대됨 > 상한 적용
        maps.event.addListenerOnce(map, "idle", () => {
          if ((map.getZoom() ?? 0) > MAXIMUM_FIT_ZOOM_LEVEL) map.setZoom(MAXIMUM_FIT_ZOOM_LEVEL);
        });
        setBubbles(createdBubbles);
      })
      .catch(() => callbacksRef.current.onMapUnavailable());
    return () => {
      isDisposed = true;
      setBubbles(null);
      overlays.forEach((overlay) => overlay.setMap(null));
    };
  }, [apiKey, areas]);

  // 분류·선택 반영: 원 모양만 바꿈
  useEffect(() => {
    if (bubbles !== null) applyBubbleStates(bubbles, { areas, selectedName, categoryName });
  }, [bubbles, areas, selectedName, categoryName]);

  return (
    <div className="isolate overflow-hidden rounded-notice border border-border">
      <div
        ref={containerRef}
        role="application"
        aria-label="떠오르는 지역 지도"
        className="h-96 w-full lg:h-[34rem]"
      />
    </div>
  );
}
