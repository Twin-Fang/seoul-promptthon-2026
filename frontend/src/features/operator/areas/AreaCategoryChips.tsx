import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import { joinClassNames } from "@/design/joinClassNames";
import { toAreaCategoryLabel } from "./areaCategoryName";

interface AreaCategoryChipsProps {
  categoryNames: string[];
  // 고른 분류 (null 이면 전체)
  categoryName: string | null;
  onCategorySelected: (categoryName: string | null) => void;
}

/** 지도 위 분류 칩: 전체 + 데이터의 분류, 고르면 원 크기가 그 분류의 쇼츠 수로 바뀜 */
export function AreaCategoryChips({ categoryNames, categoryName, onCategorySelected }: AreaCategoryChipsProps) {
  const options: Array<{ label: string; value: string | null }> = [
    { label: "전체", value: null },
    ...categoryNames.map((name) => ({ label: toAreaCategoryLabel(name), value: name })),
  ];
  return (
    <div role="group" aria-label="분류" className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value ?? "all"}
          type="button"
          aria-pressed={option.value === categoryName}
          onClick={() => onCategorySelected(option.value)}
          className={joinClassNames(
            "inline-flex items-center rounded-full border px-3.5 py-1.5 text-sm font-bold transition-[background-color,border-color,transform] duration-(--seoulit-duration-fast) active:scale-[0.98]",
            option.value === categoryName
              ? "border-inverse bg-inverse text-on-inverse"
              : "border-border bg-surface text-text hover:border-border-strong",
          )}
        >
          {option.value === null ? option.label : <OperatorCategoryLabel category={option.value} />}
        </button>
      ))}
    </div>
  );
}
