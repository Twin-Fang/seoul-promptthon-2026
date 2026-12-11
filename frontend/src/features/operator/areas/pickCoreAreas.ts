import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { isInsideSeoulBounds } from "../../../design/maps/seoulMapBounds.ts";

// 중심에서 가까운 순으로 담아 채울 전체 쇼츠 비율
const CORE_VIDEO_SHARE = 0.9;
// 서울 위도 부근 경도 1도 거리 보정 (경도 거리 = 위도 거리 x cos 37.5도)
const LONGITUDE_DISTANCE_RATIO = 0.79;

/** 첫 화면에 맞출 중심 지역: 서울 안 지역을 쇼츠 가중 중심에서 가까운 순으로 쇼츠 90% 채울 때까지 (전부 서울 밖이면 전체) */
export function pickCoreAreas(areas: readonly TrendArea[]): TrendArea[] {
  const areasInsideSeoul = areas.filter((area) => isInsideSeoulBounds(area.latitude, area.longitude));
  if (areasInsideSeoul.length === 0) return [...areas];
  const totalVideoCount = areasInsideSeoul.reduce((total, area) => total + area.videoCount, 0);
  if (totalVideoCount <= 0) return areasInsideSeoul;
  // 쇼츠 수로 가중한 중심
  const centerLatitude = areasInsideSeoul.reduce((total, area) => total + area.latitude * area.videoCount, 0) / totalVideoCount;
  const centerLongitude = areasInsideSeoul.reduce((total, area) => total + area.longitude * area.videoCount, 0) / totalVideoCount;
  const toDistance = (area: TrendArea) =>
    Math.hypot(area.latitude - centerLatitude, (area.longitude - centerLongitude) * LONGITUDE_DISTANCE_RATIO);
  const nearestFirst = [...areasInsideSeoul].sort((first, second) => toDistance(first) - toDistance(second));
  const coreAreas: TrendArea[] = [];
  let coveredVideoCount = 0;
  for (const area of nearestFirst) {
    if (coveredVideoCount >= totalVideoCount * CORE_VIDEO_SHARE) break;
    coreAreas.push(area);
    coveredVideoCount += area.videoCount;
  }
  return coreAreas;
}
