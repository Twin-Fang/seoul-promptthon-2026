"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";

export interface NumberedRoutePoint {
  // 마커에 적을 순번
  order: number;
  latitude: number;
  longitude: number;
  // 마커 도움말 (글자로만 사용)
  label: string;
}

interface NumberedRouteMapProps {
  points: NumberedRoutePoint[];
  mapLabel: string;
}

// OpenStreetMap 타일과 출처 표기 (ODbL: 출처 필수)
const TILE_URL_TEMPLATE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const MAXIMUM_ZOOM_LEVEL = 19;
// 마커 지름, 경로 선 굵기, 지도 가장자리 여백 (픽셀)
const MARKER_SIZE_PIXELS = 30;
const ROUTE_LINE_WEIGHT_PIXELS = 4;
const BOUNDS_PADDING_PIXELS = 40;

/** 번호 지도: Leaflet 직접 사용, 순번 마커와 경로 선 (래퍼 라이브러리 없음) */
export function NumberedRouteMap({ points, mapLabel }: NumberedRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Leaflet 은 window 가 필요 > 브라우저에서만 동적 로드
  useEffect(() => {
    let isDisposed = false;
    let leafletMap: LeafletMap | null = null;

    import("leaflet").then((leafletModule) => {
      const leaflet = leafletModule.default ?? leafletModule;
      const mapContainer = mapContainerRef.current;
      if (isDisposed || mapContainer === null || points.length === 0) {
        return;
      }

      // 지도와 타일
      leafletMap = leaflet.map(mapContainer, { scrollWheelZoom: false });
      leaflet
        .tileLayer(TILE_URL_TEMPLATE, {
          attribution: TILE_ATTRIBUTION,
          maxZoom: MAXIMUM_ZOOM_LEVEL,
        })
        .addTo(leafletMap);

      // 경로 선 (색은 routeMap.css 의 토큰)
      const coordinates = points.map(
        (point) => [point.latitude, point.longitude] as [number, number],
      );
      leaflet
        .polyline(coordinates, {
          className: "seoulit-route-line",
          weight: ROUTE_LINE_WEIGHT_PIXELS,
        })
        .addTo(leafletMap);

      // 순번 마커 (html 에는 숫자만 넣음)
      for (const point of points) {
        leaflet
          .marker([point.latitude, point.longitude], {
            title: point.label,
            icon: leaflet.divIcon({
              className: "seoulit-route-marker",
              html: String(Number(point.order)),
              iconSize: [MARKER_SIZE_PIXELS, MARKER_SIZE_PIXELS],
            }),
          })
          .addTo(leafletMap);
      }

      leafletMap.fitBounds(leaflet.latLngBounds(coordinates), {
        padding: [BOUNDS_PADDING_PIXELS, BOUNDS_PADDING_PIXELS],
      });
    });

    return () => {
      isDisposed = true;
      leafletMap?.remove();
    };
  }, [points]);

  return (
    <div className="seoulit-route-map isolate overflow-hidden rounded-lg border border-border">
      <div
        ref={mapContainerRef}
        role="application"
        aria-label={mapLabel}
        className="h-80 w-full sm:h-96"
      />
    </div>
  );
}
