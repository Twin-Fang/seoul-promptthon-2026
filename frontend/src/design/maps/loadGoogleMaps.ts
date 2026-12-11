/**
 * Google Maps JavaScript API 불러오기: 키 확인 > 스크립트 1회 로드 (언어가 바뀌면 다시) > 인증 실패 알림
 * 키가 없거나 실패하면 호출부가 Leaflet 지도로 대신 그림
 */

// 빌드할 때 굳는 값 (frontend/.env 또는 Docker 빌드 인자), HTTP 리퍼러 제한을 건 브라우저 키
export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || null;

const SCRIPT_SOURCE_PREFIX = "https://maps.googleapis.com/maps/api/js";
const READY_CALLBACK_NAME = "onSeoulitGoogleMapsReady";

// 쓰는 부분만 선언 (타입 패키지 없이)
export interface GoogleLatLng {
  lat: number;
  lng: number;
}
export interface GoogleMap {
  setCenter: (position: GoogleLatLng) => void;
  setZoom: (zoom: number) => void;
  getZoom: () => number | undefined;
  fitBounds: (bounds: unknown, paddingPixels: number) => void;
  panTo: (position: GoogleLatLng) => void;
  getBounds: () => { contains: (position: GoogleLatLng) => boolean } | undefined;
}
export interface GoogleMarker {
  setIcon: (icon: unknown) => void;
  setZIndex: (zIndex: number) => void;
  setMap: (map: GoogleMap | null) => void;
  addListener: (eventName: "click", handler: () => void) => void;
}
export interface GoogleMapsApi {
  Map: new (container: HTMLElement, options: Record<string, unknown>) => GoogleMap;
  Marker: new (options: Record<string, unknown>) => GoogleMarker;
  LatLngBounds: new () => { extend: (position: GoogleLatLng) => void };
  SymbolPath: { CIRCLE: unknown };
  event: { addListenerOnce: (target: GoogleMap, eventName: "idle", handler: () => void) => void };
}

// 지도 겹침 기능 (HTML 요소를 지도 위 좌표에 붙임)
export interface GoogleOverlayView {
  getPanes: () => { overlayMouseTarget: HTMLElement } | null;
  getProjection: () => { fromLatLngToDivPixel: (position: unknown) => { x: number; y: number } | null } | undefined;
  setMap: (map: unknown) => void;
  onAdd: () => void;
  draw: () => void;
  onRemove: () => void;
}
export interface GoogleMapsWithOverlay extends GoogleMapsApi {
  OverlayView: new () => GoogleOverlayView;
  LatLng: new (latitude: number, longitude: number) => unknown;
  event: GoogleMapsApi["event"] & { addListener: (target: unknown, eventName: "idle", handler: () => void) => void };
}

type GoogleMapsWindow = Window & {
  google?: { maps?: GoogleMapsApi };
  gm_authFailure?: () => void;
  [READY_CALLBACK_NAME]?: () => void;
};

let loading: { language: string; promise: Promise<GoogleMapsApi> } | null = null;
let hasAuthFailed = false;
const authFailureListeners = new Set<() => void>();

/** 키 거부(제한·결제 미설정) 알림 구독 > 해제 함수 */
export function subscribeGoogleMapsFailure(onFailure: () => void): () => void {
  if (hasAuthFailed) onFailure();
  authFailureListeners.add(onFailure);
  return () => authFailureListeners.delete(onFailure);
}

export function loadGoogleMaps(apiKey: string, language: string): Promise<GoogleMapsApi> {
  if (loading?.language === language) return loading.promise;
  const mapsWindow = window as GoogleMapsWindow;
  // 지도 언어는 스크립트를 부를 때 정해짐 > 이전 언어 것을 걷어 내고 다시 로드
  if (loading !== null) {
    document.querySelectorAll(`script[src^="https://maps.googleapis.com/"]`).forEach((script) => script.remove());
    delete mapsWindow.google;
  }
  mapsWindow.gm_authFailure = () => {
    hasAuthFailed = true;
    authFailureListeners.forEach((listener) => listener());
  };
  const promise = new Promise<GoogleMapsApi>((resolve, reject) => {
    mapsWindow[READY_CALLBACK_NAME] = () => {
      const maps = mapsWindow.google?.maps;
      if (maps) resolve(maps);
      else reject(new Error("Google Maps unavailable"));
    };
    const script = document.createElement("script");
    const query = new URLSearchParams({
      key: apiKey,
      language,
      region: "KR",
      libraries: "maps,marker",
      loading: "async",
      callback: READY_CALLBACK_NAME,
    });
    script.src = `${SCRIPT_SOURCE_PREFIX}?${query}`;
    script.async = true;
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Google Maps script failed"));
    };
    document.head.append(script);
  });
  loading = { language, promise };
  return promise;
}
