import type { ContentInsights } from "@/api/seoulitOperatorApiTypes";
import { BarList } from "@/design/components/BarList";
import { formatViewCount } from "./analysisData";

/** 조회수 많은 장소: 나온 영상의 조회수 합 막대 (같은 영상에만 나온 장소는 "외 N곳"으로 묶음, 회색은 비짓서울에 등록된 곳) */
export function TopViewedPlacesChart({ contentInsights }: { contentInsights: ContentInsights }) {
  const places = contentInsights.topViewedPlaces;
  if (places.length === 0) {
    return <p className="py-6 text-center text-sm text-text-muted">조회수를 아는 장소가 없습니다</p>;
  }
  return (
    <BarList
      chartLabel="장소별 영상 조회수"
      isLabelWide
      items={places.map((place) => ({
        itemKey: place.placeKey,
        label: place.displayName,
        value: place.viewShare,
        valueText: `${formatViewCount(place.viewShare)}회 · 영상 ${place.videoCount}개`,
        isMuted: place.isRegistered,
      }))}
    />
  );
}
