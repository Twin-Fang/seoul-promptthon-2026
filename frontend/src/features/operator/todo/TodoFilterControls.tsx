import { joinClassNames } from "@/design/joinClassNames";

// 선택 상자의 "전체" 값 (거르지 않음)
const ALL_VALUE = "";

interface FilterOption {
  value: string;
  text: string;
}

interface FilterSelectProps {
  label: string;
  // null 이면 전체
  value: string | null;
  options: readonly FilterOption[];
  onValueChanged: (value: string | null) => void;
}

/** 라벨이 앞에 붙은 작은 선택 상자 (맨 앞은 "전체") */
export function FilterSelect({
  label,
  value,
  options,
  onValueChanged,
}: FilterSelectProps) {
  return (
    <label className="inline-flex h-9 items-center gap-1.5 rounded-notice border border-border pr-1.5 pl-2.75 text-xs text-text-muted transition-colors duration-(--seoulit-duration-fast) focus-within:border-text hover:border-border-strong">
      {label}
      <select
        value={value ?? ALL_VALUE}
        onChange={(changeEvent) => onValueChanged(changeEvent.target.value || null)}
        className="cursor-pointer bg-transparent text-[0.8125rem] font-semibold text-text"
      >
        <option value={ALL_VALUE}>전체</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </select>
    </label>
  );
}

interface FilterSegmentProps<Value extends string> {
  label: string;
  value: Value;
  options: ReadonlyArray<{ value: Value; text: string }>;
  onValueChanged: (value: Value) => void;
}

/** 토막 단추 묶음: 하나만 고름 (고른 칸은 흰 면) */
export function FilterSegment<Value extends string>({
  label,
  value,
  options,
  onValueChanged,
}: FilterSegmentProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-notice border border-border bg-surface-muted p-0.75"
    >
      {options.map((option) => {
        const isPressed = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isPressed}
            onClick={() => onValueChanged(option.value)}
            className={joinClassNames(
              "h-7 rounded-control px-2.75 text-xs font-semibold transition-colors duration-(--seoulit-duration-fast)",
              isPressed
                ? "bg-surface text-text outline outline-border"
                : "text-text-muted hover:text-text",
            )}
          >
            {option.text}
          </button>
        );
      })}
    </div>
  );
}

interface FilterChipsProps {
  label: string;
  // null 이면 전체
  value: string | null;
  totalCount: number;
  options: ReadonlyArray<FilterOption & { itemCount: number }>;
  onValueChanged: (value: string | null) => void;
}

/** 건수가 붙은 알약 칩 묶음: "전체" + 선택지 (고른 칩은 잉크 면) */
export function FilterChips({
  label,
  value,
  totalCount,
  options,
  onValueChanged,
}: FilterChipsProps) {
  const chips = [
    { value: null, text: "전체", itemCount: totalCount },
    ...options,
  ];
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {chips.map((chip) => {
        const isPressed = chip.value === value;
        return (
          <button
            key={chip.value ?? ALL_VALUE}
            type="button"
            aria-pressed={isPressed}
            onClick={() => onValueChanged(chip.value)}
            className={joinClassNames(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors duration-(--seoulit-duration-fast)",
              isPressed
                ? "border-inverse bg-inverse text-on-inverse"
                : "border-border bg-surface text-text hover:border-text",
            )}
          >
            {chip.text}
            <span
              className={joinClassNames(
                "font-medium tabular-nums",
                isPressed ? "text-on-inverse" : "text-text-muted",
              )}
            >
              {chip.itemCount}
            </span>
          </button>
        );
      })}
    </div>
  );
}
