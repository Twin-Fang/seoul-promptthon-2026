"use client";

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

export interface CategoryBarChartItem {
  categoryKey: string;
  label: string;
  value: number;
  // 막대 색 토큰 (예: var(--seoulit-chart-1))
  colorVariable: string;
}

interface CategoryBarChartProps {
  items: CategoryBarChartItem[];
  chartLabel: string;
}

// 막대 1줄 높이, 막대 굵기, 범주 이름 칸 너비 (픽셀)
const ROW_HEIGHT_PIXELS = 36;
const BAR_THICKNESS_PIXELS = 14;
const CATEGORY_AXIS_WIDTH_PIXELS = 72;
const BAR_CORNER_RADIUS_PIXELS = 4;
const VALUE_LABEL_SPACE_PIXELS = 40;

/** 범주 막대 차트: 범주별 값 가로 막대 (Recharts) */
export function CategoryBarChart({ items, chartLabel }: CategoryBarChartProps) {
  return (
    <div role="img" aria-label={chartLabel} className="w-full text-xs">
      <ResponsiveContainer
        width="100%"
        height={Math.max(items.length, 1) * ROW_HEIGHT_PIXELS}
      >
        <BarChart
          data={items}
          layout="vertical"
          margin={{ top: 0, right: VALUE_LABEL_SPACE_PIXELS, bottom: 0, left: 0 }}
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={CATEGORY_AXIS_WIDTH_PIXELS}
            axisLine={false}
            tickLine={false}
            tick={{ style: { fill: "var(--seoulit-text-muted)" } }}
          />
          <Bar
            dataKey="value"
            barSize={BAR_THICKNESS_PIXELS}
            radius={BAR_CORNER_RADIUS_PIXELS}
            isAnimationActive={false}
          >
            {items.map((item) => (
              <Cell
                key={item.categoryKey}
                style={{ fill: item.colorVariable }}
              />
            ))}
            <LabelList
              dataKey="value"
              position="right"
              style={{ fill: "var(--seoulit-text)" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
