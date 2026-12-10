import type { CSSProperties } from "react";
import { joinClassNames } from "@/design/joinClassNames";

interface ChoiceGroupProps<Value extends string> {
  legend: string;
  options: readonly Value[];
  nameByValue: Record<string, string>;
  selectedValues: readonly Value[];
  // 위에서 몇 번째 묶음인지 (차례로 떠오름)
  order: number;
  onPressed: (value: Value) => void;
}

/** 선택 알약 묶음: 고르면 분홍 테두리·옅은 분홍 면으로 살짝 튀어오름 */
export function ChoiceGroup<Value extends string>({
  legend,
  options,
  nameByValue,
  selectedValues,
  order,
  onPressed,
}: ChoiceGroupProps<Value>) {
  return (
    <fieldset
      className="seoulit-stagger animate-rise"
      style={{ "--seoulit-stagger-order": order } as CSSProperties}
    >
      <legend className="mb-2.5 text-base font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selectedValues.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onPressed(option)}
              className={joinClassNames(
                "h-12 cursor-pointer rounded-field border px-5 text-base transition-all duration-(--seoulit-duration-base) ease-spring active:scale-95 sm:h-14 sm:px-6",
                isSelected
                  ? "scale-[1.04] border-accent bg-accent font-semibold text-on-accent shadow-glow"
                  : "border-border bg-surface text-text-muted hover:-translate-y-1 hover:border-accent hover:text-accent-text hover:shadow-glow",
              )}
            >
              {nameByValue[option]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
