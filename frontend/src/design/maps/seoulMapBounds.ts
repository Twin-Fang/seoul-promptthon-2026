/**
 * 서울 지도 범위: 서울 도심 위주로 열고 서울 밖으로 너무 빠지지 않게 제한
 */

// 서울 전체를 감싸는 범위 (지도 이동 제한)
export const SEOUL_MAP_BOUNDS = { south: 37.41, west: 126.76, north: 37.71, east: 127.19 };
// 이보다 작게 축소할 수 없음 (수도권이 보이지 않게)
export const SEOUL_MAP_MINIMUM_ZOOM_LEVEL = 11;

/** 좌표가 서울 범위 안인가 */
export function isInsideSeoulBounds(latitude: number, longitude: number): boolean {
  return (
    latitude >= SEOUL_MAP_BOUNDS.south &&
    latitude <= SEOUL_MAP_BOUNDS.north &&
    longitude >= SEOUL_MAP_BOUNDS.west &&
    longitude <= SEOUL_MAP_BOUNDS.east
  );
}
