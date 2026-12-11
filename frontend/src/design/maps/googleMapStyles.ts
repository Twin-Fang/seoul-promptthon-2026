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
