"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_MAP_STYLES } from "../maps/googleMapStyles";
import {
  loadGoogleMaps,
  subscribeGoogleMapsFailure,
  type GoogleMap,
  type GoogleMapsWithOverlay,
  type GoogleOverlayView,
} from "../maps/loadGoogleMaps";
import { createPlaceDotElement, setPlaceDotLabel, setPlaceDotSelected, syncPlaceDotGlowPhase, toPlaceDotGeometryKey } from "../maps/placeDotElement";
import { joinClassNames } from "../joinClassNames";
import { DEFAULT_MAP_HEIGHT_CLASS_NAME, type PlaceDotMapProps } from "./PlaceDotMap";

// 지도 가장자리 여백 (픽셀), 확대 상한
const BOUNDS_PADDING_PIXELS = 56;
const MAXIMUM_FIT_ZOOM_LEVEL = 16;
// 겹침 순서: 고른 원이 맨 위
const SELECTED_Z_INDEX = 1000;
const DEFAULT_Z_INDEX = 1;

// 지도 위에 붙은 원: 좌표 기준 칸(anchor) 안에 button 원
interface PlaceDotOverlay {
  anchor: HTMLElement;
  element: HTMLElement;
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
  heightClassName = DEFAULT_MAP_HEIGHT_CLASS_NAME,
}: PlaceDotMapProps & { apiKey: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapState, setMapState] = useState<{ overlays: Map<number, PlaceDotOverlay> } | null>(null);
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

  // 키 거부 > 대체 지도
  useEffect(() => subscribeGoogleMapsFailure(() => callbacksRef.current.onMapUnavailable()), []);

  // 지도와 마커 만들기
  useEffect(() => {
    const dots = latestDotsRef.current;
    let isDisposed = false;
    const googleOverlays: GoogleOverlayView[] = [];
    const overlays = new Map<number, PlaceDotOverlay>();
    loadGoogleMaps(apiKey, language)
      .then((loadedMaps) => {
        if (isDisposed || containerRef.current === null || dots.length === 0) return;
        const maps = loadedMaps as GoogleMapsWithOverlay;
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
        // 원은 HTML 요소로 지도 위 좌표에 붙임 (Marker 아이콘은 CSS 움직임 불가)
        for (const dot of dots) {
          const anchor = document.createElement("div");
          anchor.className = "seoulit-place-dot-anchor";
          anchor.style.zIndex = String(DEFAULT_Z_INDEX);
          const element = createPlaceDotElement({
            colorClassName: dot.colorClassName,
            label: dot.label,
            onSelected: () => callbacksRef.current.onDotSelected(dot.id),
          });
          anchor.append(element);
          overlays.set(dot.id, { anchor, element });
          const overlay = new maps.OverlayView();
          overlay.onAdd = () => {
            overlay.getPanes()?.overlayMouseTarget.append(anchor);
            syncPlaceDotGlowPhase(element);
          };
          overlay.draw = () => {
            const point = overlay.getProjection()?.fromLatLngToDivPixel(new maps.LatLng(dot.latitude, dot.longitude));
            if (point === null || point === undefined) return;
            anchor.style.left = `${point.x}px`;
            anchor.style.top = `${point.y}px`;
          };
          overlay.onRemove = () => anchor.remove();
          overlay.setMap(map);
          googleOverlays.push(overlay);
        }
        if (dots.length > 1) {
          const bounds = new maps.LatLngBounds();
          dots.forEach((dot) => bounds.extend({ lat: dot.latitude, lng: dot.longitude }));
          map.fitBounds(bounds, BOUNDS_PADDING_PIXELS);
          // 가까운 장소끼리면 너무 확대됨 > 상한 적용
          maps.event.addListenerOnce(map, "idle", () => {
            if ((map.getZoom() ?? 0) > MAXIMUM_FIT_ZOOM_LEVEL) map.setZoom(MAXIMUM_FIT_ZOOM_LEVEL);
          });
        }
        setMapState({ overlays });
      })
      .catch(() => callbacksRef.current.onMapUnavailable());
    return () => {
      isDisposed = true;
      setMapState(null);
      googleOverlays.forEach((overlay) => overlay.setMap(null));
    };
  }, [apiKey, language, geometryKey]);

  // 선택 반영: 크기·그림자와 맨 위 순서만 바꿈
  useEffect(() => {
    if (mapState === null) return;
    for (const dot of dots) {
      const overlay = mapState.overlays.get(dot.id);
      if (overlay === undefined) continue;
      setPlaceDotLabel(overlay.element, dot.label);
      const isSelected = dot.id === selectedId;
      setPlaceDotSelected(overlay.element, isSelected);
      overlay.anchor.style.zIndex = String(isSelected ? SELECTED_Z_INDEX : DEFAULT_Z_INDEX);
    }
  }, [mapState, dots, selectedId]);

  return (
    <div className="isolate overflow-hidden rounded-field">
      <div ref={containerRef} role="application" aria-label={mapLabel} className={joinClassNames("w-full", heightClassName)} />
    </div>
  );
}
