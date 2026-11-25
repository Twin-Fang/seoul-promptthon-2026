import type { FoodCount, ThemeCount } from "@/api/seoulitApiTypes";
import { BarList } from "@/design/components/BarList";

interface ThemesAndFoodsBodyProps {
  // 서버가 아직 안 주면 undefined
  topThemes: ThemeCount[] | undefined;
  topFoods: FoodCount[] | undefined;
}

/** 주제·음식: 영상 수 기준 막대 목록 2개 (값이 없으면 "준비 중", 비었으면 안내 한 줄) */
export function ThemesAndFoodsBody({
  topThemes,
  topFoods,
}: ThemesAndFoodsBodyProps) {
  const barLists = [
    {
      title: "많이 나온 주제",
      items: topThemes?.map((themeCount) => ({
        itemKey: themeCount.theme,
        label: themeCount.theme,
        value: themeCount.videoCount,
        valueText: `${themeCount.videoCount}건`,
      })),
    },
    {
      title: "많이 나온 음식",
      items: topFoods?.map((foodCount) => ({
        itemKey: foodCount.name,
        label: foodCount.name,
        value: foodCount.videoCount,
        valueText: `${foodCount.videoCount}건`,
      })),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      {barLists.map((barList) => (
        <div key={barList.title}>
          <p className="mb-3 text-sm font-semibold text-link">{barList.title}</p>
          {barList.items === undefined ? (
            <p className="text-sm text-text-muted">준비 중</p>
          ) : barList.items.length === 0 ? (
            <p className="text-sm text-text-muted">
              이번 주 영상에서 뽑힌 항목이 없습니다
            </p>
          ) : (
            <BarList items={barList.items} chartLabel={barList.title} />
          )}
        </div>
      ))}
    </div>
  );
}
