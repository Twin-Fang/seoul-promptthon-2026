"use client";

import type { ChartConfiguration } from "chart.js";
import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import { toAxisOptions } from "../chartAxisOptions";
import { toTopPlacesByViews } from "../trend/trendData";

// 그래프에 그리는 장소 수와 막대 모서리
const TOP_PLACE_COUNT = 8;
const BAR_RADIUS = 3;

/** 조회수 많은 장소: 가로 막대 (비짓서울에 등록된 곳은 회색, 조회수를 모르는 곳은 그리지 않음) */
export function TopViewedPlacesChart({ todos }: { todos: OperatorTodos }) {
  const places = toTopPlacesByViews(todos, TOP_PLACE_COUNT);
  return (
    <ChartCanvas
      ariaLabel="조회수가 많은 장소를 보여 주는 가로 막대 그래프"
      dependencyKey={JSON.stringify(places.map((place) => [place.placeKey, place.viewCount, place.isRegistered]))}
      heightClassName="h-64"
      createConfiguration={(colors): ChartConfiguration<"bar"> => ({
        type: "bar",
        data: {
          labels: places.map((place) => place.displayName),
          datasets: [{ label: "조회수", data: places.map((place) => place.viewCount), backgroundColor: places.map((place) => (place.isRegistered ? colors.neutral : colors.accent)), borderRadius: BAR_RADIUS }],
        },
        options: {
          indexAxis: "y",
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ...toAxisOptions(colors), beginAtZero: true }, y: { ...toAxisOptions(colors), grid: { display: false } } },
        },
      })}
    />
  );
}
