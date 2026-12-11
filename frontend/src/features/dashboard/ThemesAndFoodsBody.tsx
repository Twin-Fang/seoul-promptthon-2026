import type { FoodCount, ThemeCount } from "@/api/seoulitApiTypes";
import { KeywordCountChart } from "./charts/AnalysisCharts";
import { ChartGrid } from "./charts/DashboardChartParts";

interface ThemesAndFoodsBodyProps {
  // 서버가 아직 안 주면 undefined
  topThemes: ThemeCount[] | undefined;
  topFoods: FoodCount[] | undefined;
}

/** 주제·음식: 주제는 도넛(비중), 음식은 가로 막대(순위), 서버가 아직 안 주면 "준비 중" 한 줄 */
export function ThemesAndFoodsBody({
  topThemes,
  topFoods,
}: ThemesAndFoodsBodyProps) {
  if (topThemes === undefined && topFoods === undefined) {
    return <p className="text-sm text-text-muted">준비 중</p>;
  }
  return (
    <ChartGrid>
      <KeywordCountChart
        title="많이 나온 주제"
        ariaLabel="많이 나온 주제의 비중을 보여 주는 도넛 그래프"
        keywordCounts={topThemes}
        kind="doughnut"
      />
      <KeywordCountChart
        title="많이 나온 음식"
        ariaLabel="많이 나온 음식을 영상 수로 보여 주는 가로 막대 그래프"
        keywordCounts={topFoods}
        kind="bar"
      />
    </ChartGrid>
  );
}
