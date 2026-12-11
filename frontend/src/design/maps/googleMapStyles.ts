// 기본 장소의 아이콘과 이름을 첫 렌더링부터 숨겨 서울릿 마커를 읽기 쉽게 한다.
export const GOOGLE_MAP_STYLES = [
  {
    featureType: "poi",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  // 지하철역 등 교통시설 아이콘도 서울릿 마커와 겹치지 않게 한다.
  {
    featureType: "transit.station",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
];

// 운영자 지도용 조용한 스타일: 도로·물·공원은 옅은 토큰 색, 아이콘·번호 방패·동네 글자는 숨기고 구 단위 글자만 남김
export function buildQuietGoogleMapStyles(colors: QuietMapColors) {
  const hidden = [{ visibility: "off" }];
  return [
    { elementType: "geometry", stylers: [{ color: colors.land }] },
    { elementType: "labels.icon", stylers: hidden },
    { elementType: "labels.text.fill", stylers: [{ color: colors.label }] },
    { elementType: "labels.text.stroke", stylers: [{ color: colors.land }, { weight: 3 }] },
    { featureType: "poi", stylers: hidden },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ visibility: "on" }, { color: colors.park }] },
    { featureType: "transit", stylers: hidden },
    { featureType: "road", elementType: "geometry", stylers: [{ color: colors.road }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: hidden },
    { featureType: "road", elementType: "labels", stylers: hidden },
    { featureType: "water", elementType: "geometry", stylers: [{ color: colors.water }] },
    { featureType: "administrative.land_parcel", stylers: hidden },
    { featureType: "administrative.neighborhood", stylers: hidden },
    { featureType: "administrative.locality", elementType: "labels", stylers: [{ visibility: "simplified" }] },
    { featureType: "administrative", elementType: "geometry", stylers: [{ color: colors.boundary }] },
  ];
}

export interface QuietMapColors {
  land: string;
  road: string;
  water: string;
  park: string;
  boundary: string;
  label: string;
}
