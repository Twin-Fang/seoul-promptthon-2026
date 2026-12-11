"use client";

import { useEffect, useRef, useState } from "react";
import { readClassBackgroundColor } from "@/design/charts/readChartColors";
import { buildQuietGoogleMapStyles } from "@/design/maps/googleMapStyles";
import {
  loadGoogleMaps,
  subscribeGoogleMapsFailure,
  type GoogleLatLng,
  type GoogleMap,
  type GoogleMapsApi,
} from "@/design/maps/loadGoogleMaps";
import { SEOUL_MAP_BOUNDS, SEOUL_MAP_MINIMUM_ZOOM_LEVEL } from "@/design/maps/seoulMapBounds";
import type { BubbleElement } from "./areaBubbleElement";
import type { AreaBubbleMapProps } from "./AreaBubbleMap";
import { applyBubbleStates, createBubbleElements, toBubbleDeltaText } from "./areaBubbleStates";
import { toCategoryVideoCount } from "./areaDisplay";
import { pickVisibleLabelNames, type LabelCandidate } from "./areaLabelPlacement";
import { toBubbleRadius } from "./bubbleRadius";
import { pickCoreAreas } from "./pickCoreAreas";

const BOUNDS_PADDING_PIXELS = 56;
const MAXIMUM_FIT_ZOOM_LEVEL = 15;
// rem > px (원 반지름 환산)
const PIXELS_PER_REM = 16;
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
  event: GoogleMapsApi["event"] & { addListener: (target: unknown, eventName: "idle", handler: () => void) => void };
}

/** 이름 후보: 고른 지역 먼저, 그다음 쇼츠 많은 순 (좌표를 아직 모르는 지역은 뺌) */
function toLabelCandidates(
  areas: AreaBubbleMapProps["areas"],
  positions: ReadonlyMap<string, { x: number; y: number }>,
  selectedName: string | null,
  categoryName: string | null,
): LabelCandidate[] {
  const maximumCount = Math.max(...areas.map((area) => toCategoryVideoCount(area, categoryName)), 0);
  return areas
    .flatMap((area) => {
      const position = positions.get(area.name);
      if (position === undefined) return [];
      const count = toCategoryVideoCount(area, categoryName);
      const deltaText = toBubbleDeltaText(area);
      return [{
        name: area.name,
        x: position.x,
        y: position.y,
        radiusPixels: toBubbleRadius(count, maximumCount) * PIXELS_PER_REM,
        textLength: area.name.length + (deltaText === "" ? 0 : deltaText.length + 1),
        count,
        isSelected: area.name === selectedName,
      }];
    })
    .sort((first, second) => Number(second.isSelected) - Number(first.isSelected) || second.count - first.count);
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
  const mapRef = useRef<GoogleMap | null>(null);
  // 직전에 고른 지역 (처음 로드 때는 이동하지 않기 위함)
  const previousSelectedNameRef = useRef(selectedName);
  const [bubbles, setBubbles] = useState<Map<string, BubbleElement> | null>(null);
  // 원 중심 화면 좌표 (이름 겹침 계산용)
  const positionsRef = useRef(new Map<string, { x: number; y: number }>());
  // 지도 이동·확대가 끝날 때마다 올라감 (이름 겹침을 다시 계산)
  const [layoutVersion, setLayoutVersion] = useState(0);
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
          styles: buildQuietGoogleMapStyles({
            land: readClassBackgroundColor("bg-surface-muted"),
            road: readClassBackgroundColor("bg-surface"),
            water: readClassBackgroundColor("bg-surface-strong"),
            park: readClassBackgroundColor("bg-border"),
            boundary: readClassBackgroundColor("bg-border-strong"),
            label: readClassBackgroundColor("bg-text-muted"),
          }),
          // 서울 밖으로 너무 빠지지 않게 (수도권 전체가 보이지 않도록)
          restriction: { latLngBounds: SEOUL_MAP_BOUNDS, strictBounds: false },
          minZoom: SEOUL_MAP_MINIMUM_ZOOM_LEVEL,
          // 정수 배율로 한 단계 작아지는 것을 막음
          isFractionalZoomEnabled: true,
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
            positionsRef.current.set(area.name, { x: point.x, y: point.y });
          };
          overlay.onRemove = () => bubble.root.remove();
          overlay.setMap(map);
          overlays.push(overlay);
        }
        mapRef.current = map;
        const bounds = new maps.LatLngBounds();
        // 쇼츠가 몰린 중심 지역으로 맞춤 (멀리 떨어진 지역은 화면 밖에 둠)
        pickCoreAreas(areas).forEach((area) => bounds.extend({ lat: area.latitude, lng: area.longitude } satisfies GoogleLatLng));
        map.fitBounds(bounds, BOUNDS_PADDING_PIXELS);
        // 지역이 한두 곳이면 너무 확대됨 > 상한 적용
        maps.event.addListenerOnce(map, "idle", () => {
          if ((map.getZoom() ?? 0) > MAXIMUM_FIT_ZOOM_LEVEL) map.setZoom(MAXIMUM_FIT_ZOOM_LEVEL);
        });
        maps.event.addListener(map, "idle", () => setLayoutVersion((version) => version + 1));
        setBubbles(createdBubbles);
      })
      .catch(() => callbacksRef.current.onMapUnavailable());
    return () => {
      isDisposed = true;
      mapRef.current = null;
      setBubbles(null);
      overlays.forEach((overlay) => overlay.setMap(null));
    };
  }, [apiKey, areas]);

  // 고른 지역이 화면 밖이면 그곳으로 이동 (보이는 지역·첫 로드는 그대로)
  useEffect(() => {
    if (previousSelectedNameRef.current === selectedName) return;
    previousSelectedNameRef.current = selectedName;
    const selectedArea = areas.find((area) => area.name === selectedName);
    const map = mapRef.current;
    if (selectedArea === undefined || map === null) return;
    const position = { lat: selectedArea.latitude, lng: selectedArea.longitude };
    if (map.getBounds()?.contains(position) !== true) map.panTo(position);
  }, [areas, selectedName]);

  // 분류·선택 반영: 원 모양만 바꿈
  useEffect(() => {
    if (bubbles === null) return;
    const visibleLabelNames = pickVisibleLabelNames(toLabelCandidates(areas, positionsRef.current, selectedName, categoryName));
    applyBubbleStates(bubbles, { areas, selectedName, categoryName, visibleLabelNames });
  }, [bubbles, areas, selectedName, categoryName, layoutVersion]);

  return (
    <div className="isolate overflow-hidden rounded-notice border border-border">
      <div
        ref={containerRef}
        role="application"
        aria-label="떠오르는 지역 지도"
        className="h-96 w-full lg:h-[40rem]"
      />
    </div>
  );
}
