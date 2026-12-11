import type { ReactNode } from "react";
import { joinClassNames } from "@/design/joinClassNames";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterChipGroupProps {
  // 줄 앞 이름 (예: 언어, 지역, 분류)
  groupLabel: string;
  options: readonly FilterOption[];
  selectedValue: string;
  onValueSelected: (value: string) => void;
}

/** 칩 한 묶음: 하나만 고르는 필터 (고른 칩은 진한 면) */
export function FilterChipGroup({
  groupLabel,
  options,
  selectedValue,
  onValueSelected,
}: FilterChipGroupProps) {
  return (
    <div role="group" aria-label={groupLabel} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-xs font-semibold text-text-muted">{groupLabel}</span>
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onValueSelected(option.value)}
            className={joinClassNames(
              "h-7 rounded-full border px-3 text-xs font-semibold transition-colors duration-(--seoulit-duration-fast)",
              isSelected
                ? "border-inverse bg-inverse text-on-inverse"
                : "border-border bg-surface text-text hover:border-text",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

interface OperatorFilterBarProps {
  children: ReactNode;
}

/** 머리 줄 바로 아래 필터 줄: 옅은 회색 판에 칩 묶음을 가로로 나열 (좁으면 줄바꿈) */
export function OperatorFilterBar({ children }: OperatorFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border bg-surface-muted px-4 py-3 sm:px-7">
      {children}
    </div>
  );
}
