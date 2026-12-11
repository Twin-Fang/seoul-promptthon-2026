import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { BarList } from "@/design/components/BarList";
import { toTopPlacesByViews } from "../trend/trendData";
import { formatViewCount } from "./analysisData";

// 막대로 보여 주는 장소 수
const TOP_PLACE_COUNT = 8;

/** 조회수 많은 장소: 가로 막대와 값 (비짓서울에 등록된 곳은 회색, 조회수를 모르는 곳은 그리지 않음) */
export function TopViewedPlacesChart({ todos }: { todos: OperatorTodos }) {
  return (
    <BarList
      chartLabel="조회수가 많은 장소"
      items={toTopPlacesByViews(todos, TOP_PLACE_COUNT).map((place) => ({
        itemKey: place.placeKey,
        label: place.displayName,
        value: place.viewCount,
        valueText: formatViewCount(place.viewCount),
        isMuted: place.isRegistered,
      }))}
    />
  );
}
