"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_MAP_STYLES } from "../maps/googleMapStyles";
import { loadGoogleMaps, subscribeGoogleMapsFailure, type GoogleMap, type GoogleMapsApi, type GoogleMarker } from "../maps/loadGoogleMaps";
import type { PlaceDotMapProps } from "./PlaceDotMap";

// 점 반지름, 지도 가장자리 여백 (픽셀), 확대 상한
const DOT_RADIUS_PIXELS = 11;
const SELECTED_DOT_RADIUS_PIXELS = 16;
const BOUNDS_PADDING_PIXELS = 56;
const MAXIMUM_FIT_ZOOM_LEVEL = 16;

/** 색 클래스(bg-tag-*) > 실제 색 값 (지도 마커는 클래스를 못 씀) */
function readBackgroundColor(className: string): string {
  const probe = document.createElement("span");
  probe.className = className;
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

/** 장소 색 점 지도 (Google): 전체 장소가 보이게 맞춤, 선택한 점 강조, 점을 누르면 선택 */
export function GooglePlaceDotMap({
  apiKey,
  dots,
  selectedId,
  onDotSelected,
  mapLabel,
  language,
  onMapUnavailable,
}: PlaceDotMapProps & { apiKey: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapState, setMapState] = useState<{ maps: GoogleMapsApi; markers: Map<number, GoogleMarker> } | null>(null);
  const callbacksRef = useRef({ onDotSelected, onMapUnavailable });
  useEffect(() => {
    callbacksRef.current = { onDotSelected, onMapUnavailable };
  }, [onDotSelected, onMapUnavailable]);

  // 키 거부 > 대체 지도
  useEffect(() => subscribeGoogleMapsFailure(() => callbacksRef.current.onMapUnavailable()), []);

  // 지도와 마커 만들기
  useEffect(() => {
    let isDisposed = false;
    let markers = new Map<number, GoogleMarker>();
    loadGoogleMaps(apiKey, language)
      .then((maps) => {
        if (isDisposed || containerRef.current === null || dots.length === 0) return;
        const map: GoogleMap = new maps.Map(containerRef.current, {
          center: { lat: dots[0].latitude, lng: dots[0].longitude },
          zoom: MAXIMUM_FIT_ZOOM_LEVEL,
          styles: GOOGLE_MAP_STYLES,
          clickableIcons: false,
          mapTypeControl: false,
          streetViewControl: false,
          // 페이지 스크롤을 가로채지 않음
          gestureHandling: "cooperative",
        });
        markers = new Map(
          dots.map((dot) => {
            const marker = new maps.Marker({
              map,
              position: { lat: dot.latitude, lng: dot.longitude },
              title: dot.label,
            });
            marker.addListener("click", () => callbacksRef.current.onDotSelected(dot.id));
            return [dot.id, marker];
          }),
        );
        if (dots.length > 1) {
          const bounds = new maps.LatLngBounds();
          dots.forEach((dot) => bounds.extend({ lat: dot.latitude, lng: dot.longitude }));
          map.fitBounds(bounds, BOUNDS_PADDING_PIXELS);
          // 가까운 장소끼리면 너무 확대됨 > 상한 적용
          maps.event.addListenerOnce(map, "idle", () => {
            if ((map.getZoom() ?? 0) > MAXIMUM_FIT_ZOOM_LEVEL) map.setZoom(MAXIMUM_FIT_ZOOM_LEVEL);
          });
        }
        setMapState({ maps, markers });
      })
      .catch(() => callbacksRef.current.onMapUnavailable());
    return () => {
      isDisposed = true;
      setMapState(null);
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [apiKey, language, dots]);

  // 선택 반영: 점 모양만 바꿈
  useEffect(() => {
    if (mapState === null) return;
    for (const dot of dots) {
      const marker = mapState.markers.get(dot.id);
      const isSelected = dot.id === selectedId;
      marker?.setIcon({
        path: mapState.maps.SymbolPath.CIRCLE,
        scale: isSelected ? SELECTED_DOT_RADIUS_PIXELS : DOT_RADIUS_PIXELS,
        fillColor: readBackgroundColor(dot.colorClassName),
        fillOpacity: 1,
        strokeColor: "white",
        strokeWeight: isSelected ? 4 : 2,
      });
      marker?.setZIndex(isSelected ? 1000 : 1);
    }
  }, [mapState, dots, selectedId]);

  return (
    <div className="overflow-hidden rounded-field">
      <div ref={containerRef} role="application" aria-label={mapLabel} className="h-80 w-full sm:h-96 lg:h-211" />
    </div>
  );
}
