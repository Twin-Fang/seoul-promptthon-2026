"use client";

import { useEffect, useRef } from "react";
import {
  Chart,
  registerables,
  type ChartConfiguration,
  type ChartType,
} from "chart.js";
import { joinClassNames } from "../joinClassNames";
import { readChartColors, type ChartColors } from "./readChartColors";

Chart.register(...registerables);

interface ChartCanvasProps<Type extends ChartType> {
  // 색을 받아 차트 설정을 만듦 (색은 토큰에서 읽은 실제 값)
  createConfiguration: (colors: ChartColors) => ChartConfiguration<Type>;
  // 이 값이 바뀔 때만 차트를 다시 만듦 (보통 데이터 JSON)
  dependencyKey: string;
  // 보조 기술용 설명 (차트가 말하는 내용 한 줄)
  ariaLabel: string;
  heightClassName?: string;
}

/** Chart.js 한 개를 그리는 캔버스: 만들 때 토큰 색을 읽고, 사라질 때 정리 */
export function ChartCanvas<Type extends ChartType>({
  createConfiguration,
  dependencyKey,
  ariaLabel,
  heightClassName = "h-64",
}: ChartCanvasProps<Type>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const createConfigurationRef = useRef(createConfiguration);
  useEffect(() => {
    createConfigurationRef.current = createConfiguration;
  });

  useEffect(() => {
    if (canvasRef.current === null) return;
    const chart = new Chart(
      canvasRef.current,
      createConfigurationRef.current(readChartColors()),
    );
    return () => chart.destroy();
  }, [dependencyKey]);

  return (
    <div className={joinClassNames("relative w-full", heightClassName)}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
    </div>
  );
}
