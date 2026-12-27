"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import { joinClassNames } from "../joinClassNames";
import { GOOGLE_MAPS_API_KEY } from "../maps/loadGoogleMaps";
import { createPlaceDotElement, setPlaceDotLabel, setPlaceDotSelected, syncPlaceDotGlowPhase, toPlaceDotGeometryKey } from "../maps/placeDotElement";
import { GooglePlaceDotMap } from "./GooglePlaceDotMap";

export interface PlaceDot {
  id: number;
  latitude: number;
  longitude: number;
  // 마커 도움말 (글자로만 사용)
  label: string;
  // 점 색 클래스 (타임라인 점과 같은 색)
  colorClassName: string;
}

export interface PlaceDotMapProps {
  dots: PlaceDot[];
  selectedId: number | undefined;
  onDotSelected: (id: number) => void;
  mapLabel: string;
  // 지도 글자 언어 (Google 지도만 적용)
  language: string;
  // 지도 타일을 한 장도 못 받았을 때
  onMapUnavailable: () => void;
  // 지도 높이 클래스 (없으면 결과 화면 기본: 긴 오른쪽 칸)
  heightClassName?: string;
}

// 결과 화면 지도 높이 (폰 320, 태블릿 384, 데스크톱 844)
export const DEFAULT_MAP_HEIGHT_CLASS_NAME = "h-80 sm:h-96 lg:h-211";

// OpenStreetMap 타일과 출처 표기 (ODbL: 출처 필수)
const TILE_URL_TEMPLATE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
// 지도 가장자리 여백 (픽셀), 점이 하나일 때의 확대 상한
const BOUNDS_PADDING_PIXELS = 56;
const MAXIMUM_FIT_ZOOM_LEVEL = 16;
const TILE_ERROR_COUNT_BEFORE_UNAVAILABLE = 4;

/** 장소 색 점 지도: Google 지도, 키가 없거나 실패하면 Leaflet(OpenStreetMap) */
export function PlaceDotMap(props: PlaceDotMapProps) {
  const [hasGoogleFailed, setHasGoogleFailed] = useState(false);
  return GOOGLE_MAPS_API_KEY && !hasGoogleFailed ? (
    <GooglePlaceDotMap {...props} apiKey={GOOGLE_MAPS_API_KEY} onMapUnavailable={() => setHasGoogleFailed(true)} />
  ) : (
    <LeafletPlaceDotMap {...props} />
  );
}

/** Leaflet 지도: 전체 장소가 보이게 맞춤, 선택한 점 강조, 점을 누르면 선택 */
function LeafletPlaceDotMap({ dots, selectedId, onDotSelected, mapLabel, onMapUnavailable, heightClassName = DEFAULT_MAP_HEIGHT_CLASS_NAME }: PlaceDotMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapState, setMapState] = useState<{
    leaflet: typeof import("leaflet");
    map: LeafletMap;
    markers: Map<number, { marker: Marker; element: HTMLElement }>;
  } | null>(null);
  const callbacksRef = useRef({ onDotSelected, onMapUnavailable });
  useEffect(() => {
    callbacksRef.current = { onDotSelected, onMapUnavailable };
  }, [onDotSelected, onMapUnavailable]);
  // 지도는 위치·색이 바뀔 때만 다시 만듦 (번역으로 이름만 바뀌면 확대·중심 유지)
  const latestDotsRef = useRef(dots);
  useEffect(() => {
    latestDotsRef.current = dots;
  }, [dots]);
  const geometryKey = toPlaceDotGeometryKey(dots);

  // 지도 만들기 (Leaflet 은 window 가 필요 > 동적 로드)
  useEffect(() => {
    const dots = latestDotsRef.current;
    let isDisposed = false;
    let map: LeafletMap | null = null;
    import("leaflet")
      .then((leafletModule) => {
        const leaflet = leafletModule.default ?? leafletModule;
        if (isDisposed || containerRef.current === null || dots.length === 0) {
          return;
        }
        map = leaflet.map(containerRef.current, { scrollWheelZoom: false });
        const tileLayer = leaflet.tileLayer(TILE_URL_TEMPLATE, { attribution: TILE_ATTRIBUTION });
        let loadedTileCount = 0;
        let failedTileCount = 0;
        tileLayer.on("tileload", () => (loadedTileCount += 1));
        tileLayer.on("tileerror", () => {
          failedTileCount += 1;
          if (loadedTileCount === 0 && failedTileCount === TILE_ERROR_COUNT_BEFORE_UNAVAILABLE) {
            callbacksRef.current.onMapUnavailable();
          }
        });
        tileLayer.addTo(map);
        // 원 요소는 한 번만 만들고 선택은 속성만 바꿈 (크기 0 아이콘 + 원이 가운데 정렬)
        const markers = new Map(
          dots.map((dot) => {
            const element = createPlaceDotElement({
              colorClassName: dot.colorClassName,
              label: dot.label,
              onSelected: () => callbacksRef.current.onDotSelected(dot.id),
            });
            const icon = leaflet.divIcon({ className: "seoulit-place-dot-anchor", html: element, iconSize: [0, 0] });
            // 키보드 접근은 원 button 이 맡음 (아이콘 칸은 탭 정지 없음)
            const marker = leaflet.marker([dot.latitude, dot.longitude], { icon, keyboard: false }).addTo(map as LeafletMap);
            return [dot.id, { marker, element }] as const;
          }),
        );
        map.fitBounds(
          leaflet.latLngBounds(dots.map((dot) => [dot.latitude, dot.longitude] as [number, number])),
          { padding: [BOUNDS_PADDING_PIXELS, BOUNDS_PADDING_PIXELS], maxZoom: MAXIMUM_FIT_ZOOM_LEVEL },
        );
        markers.forEach(({ element }) => syncPlaceDotGlowPhase(element));
        setMapState({ leaflet, map, markers });
      })
      .catch(() => callbacksRef.current.onMapUnavailable());
    return () => {
      isDisposed = true;
      setMapState(null);
      map?.remove();
    };
  }, [geometryKey]);

  // 선택 반영: 크기·그림자와 맨 위 순서만 바꿈 (지도는 다시 만들지 않음)
  useEffect(() => {
    if (mapState === null) {
      return;
    }
    for (const dot of dots) {
      const placeDot = mapState.markers.get(dot.id);
      const isSelected = dot.id === selectedId;
      if (placeDot !== undefined) {
        setPlaceDotLabel(placeDot.element, dot.label);
        setPlaceDotSelected(placeDot.element, isSelected);
        placeDot.marker.setZIndexOffset(isSelected ? 1000 : 0);
      }
    }
  }, [mapState, dots, selectedId]);

  return (
    <div className="seoulit-route-map isolate overflow-hidden rounded-field">
      <div ref={containerRef} role="application" aria-label={mapLabel} className={joinClassNames("w-full", heightClassName)} />
    </div>
  );
}
