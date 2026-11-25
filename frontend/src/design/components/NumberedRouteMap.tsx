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
  // 지도 타일을 한 장도 못 받았을 때 (목록만 남기고 지도를 내리는 용도)
  onMapUnavailable?: () => void;
}

// OpenStreetMap 타일과 출처 표기 (ODbL: 출처 필수)
const TILE_URL_TEMPLATE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const MAXIMUM_ZOOM_LEVEL = 19;
// 마커 지름, 경로 선 굵기, 지도 가장자리 여백 (픽셀)
const MARKER_SIZE_PIXELS = 30;
const ROUTE_LINE_WEIGHT_PIXELS = 4;
const BOUNDS_PADDING_PIXELS = 48;
// 타일 실패가 이만큼 쌓이고 성공이 0 이면 지도 사용 불가로 판단
const TILE_ERROR_COUNT_BEFORE_UNAVAILABLE = 4;

/** 번호 지도: Leaflet 직접 사용, 순번 마커(좌표 중심)와 그려지는 경로 선 */
export function NumberedRouteMap({
  points,
  mapLabel,
  onMapUnavailable,
}: NumberedRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const onMapUnavailableRef = useRef(onMapUnavailable);
  useEffect(() => {
    onMapUnavailableRef.current = onMapUnavailable;
  }, [onMapUnavailable]);

  // Leaflet 은 window 가 필요 > 브라우저에서만 동적 로드
  useEffect(() => {
    let isDisposed = false;
    let leafletMap: LeafletMap | null = null;

    import("leaflet")
      .then((leafletModule) => {
        const leaflet = leafletModule.default ?? leafletModule;
        const mapContainer = mapContainerRef.current;
        if (isDisposed || mapContainer === null || points.length === 0) {
          return;
        }

        // 지도와 타일 (타일 실패 감시)
        leafletMap = leaflet.map(mapContainer, { scrollWheelZoom: false });
        const tileLayer = leaflet.tileLayer(TILE_URL_TEMPLATE, {
          attribution: TILE_ATTRIBUTION,
          maxZoom: MAXIMUM_ZOOM_LEVEL,
        });
        let loadedTileCount = 0;
        let failedTileCount = 0;
        tileLayer.on("tileload", () => {
          loadedTileCount += 1;
        });
        tileLayer.on("tileerror", () => {
          failedTileCount += 1;
          if (
            loadedTileCount === 0 &&
            failedTileCount === TILE_ERROR_COUNT_BEFORE_UNAVAILABLE
          ) {
            onMapUnavailableRef.current?.();
          }
        });
        tileLayer.addTo(leafletMap);

        // 경로 선 (색·그리기 움직임은 routeMap.css, 길이 1 로 맞춤)
        const coordinates = points.map(
          (point) => [point.latitude, point.longitude] as [number, number],
        );
        const routeLine = leaflet
          .polyline(coordinates, {
            className: "seoulit-route-line",
            weight: ROUTE_LINE_WEIGHT_PIXELS,
          })
          .addTo(leafletMap);
        routeLine.getElement()?.setAttribute("pathLength", "1");

        // 순번 마커 (html 에는 숫자만, 좌표가 원의 중심)
        for (const point of points) {
          leaflet
            .marker([point.latitude, point.longitude], {
              title: point.label,
              icon: leaflet.divIcon({
                className: "seoulit-route-marker",
                html: String(Number(point.order)),
                iconSize: [MARKER_SIZE_PIXELS, MARKER_SIZE_PIXELS],
                iconAnchor: [MARKER_SIZE_PIXELS / 2, MARKER_SIZE_PIXELS / 2],
              }),
            })
            .addTo(leafletMap);
        }

        leafletMap.fitBounds(leaflet.latLngBounds(coordinates), {
          padding: [BOUNDS_PADDING_PIXELS, BOUNDS_PADDING_PIXELS],
        });
      })
      .catch(() => onMapUnavailableRef.current?.());

    return () => {
      isDisposed = true;
      leafletMap?.remove();
    };
  }, [points]);

  return (
    // 옆 목록이 더 길면 테두리 상자가 늘어남 > 지도도 상자 높이를 끝까지 채움
    <div className="seoulit-route-map isolate flex flex-col overflow-hidden rounded-sm border border-text">
      <div
        ref={mapContainerRef}
        role="application"
        aria-label={mapLabel}
        className="min-h-80 w-full flex-1 sm:min-h-96"
      />
    </div>
  );
}
