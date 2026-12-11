import { toAreaCategoryLabel } from "./areaCategoryName";
import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { MeterBar } from "@/design/components/MeterBar";
import { joinClassNames } from "@/design/joinClassNames";

interface AreaCategoryBarsProps {
  area: TrendArea;
  categoryNames: string[];
  // 고른 분류 (null 이면 전체)
  categoryName: string | null;
  onCategorySelected: (categoryName: string | null) => void;
}

/** 분류별 쇼츠 막대: 누르면 지도의 분류 칩도 같이 바뀜 (같은 분류를 다시 누르면 전체) */
export function AreaCategoryBars({ area, categoryNames, categoryName, onCategorySelected }: AreaCategoryBarsProps) {
  const counts = categoryNames.map((name) => area.categoryVideoCounts[name] ?? 0);
  const highestCount = Math.max(...counts, 1);
  return (
    <ul className="flex flex-col gap-1">
      {categoryNames.map((name, index) => (
        <li key={name}>
          <button
            type="button"
            aria-pressed={name === categoryName}
            onClick={() => onCategorySelected(name === categoryName ? null : name)}
            className={joinClassNames(
              "grid w-full grid-cols-[6.5rem_1fr_2rem] items-center gap-3 rounded-control px-2 py-1.5 text-left text-sm",
              "transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted",
              name === categoryName && "bg-surface-muted",
            )}
          >
            <span className="min-w-0 font-bold text-text"><OperatorCategoryLabel category={name} /></span>
            <MeterBar fillRatio={counts[index] / highestCount} label={`${toAreaCategoryLabel(name)} 쇼츠 ${counts[index]}개`} />
            <span className="text-right text-text-muted tabular-nums">{counts[index]}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
