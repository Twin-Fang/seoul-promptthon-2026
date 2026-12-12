import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { TodoFilter, TodoFilterOption, TodoFilterOptions, TodoSortKey } from "./todoFilter";

interface TodoFilterBarProps {
  filter: TodoFilter;
  options: TodoFilterOptions;
  isFiltered: boolean;
  onFilterChanged: (filter: TodoFilter) => void;
  onFilterCleared: () => void;
}

// "전체" 선택지의 값 (필터 값 null 과 짝)
const ALL_OPTION_VALUE = "";

const sortOptions: readonly { value: TodoSortKey; label: string }[] = [
  { value: "videoCount", label: "영상 많은 순" },
  { value: "viewCount", label: "조회수 높은 순" },
  { value: "recent", label: "최근 영상 순" },
];

interface SelectBoxProps {
  label: string;
  value: string;
  // 고른 값이 있으면 진한 테두리
  isActive?: boolean;
  options: readonly { value: string; label: string }[];
  onValueSelected: (value: string) => void;
}

/** 고르기 상자: 운영체제 기본 목록을 여는 select (화살표만 직접 그림) */
function SelectBox({ label, value, isActive = false, options, onValueSelected }: SelectBoxProps) {
  return (
    <span className="relative inline-flex">
      <select
        aria-label={label}
        value={value}
        onChange={(changeEvent) => onValueSelected(changeEvent.target.value)}
        className={joinClassNames(
          "seoulit-field h-10 max-w-52 cursor-pointer appearance-none truncate rounded-notice border bg-surface pr-9 pl-3.5 text-sm font-semibold text-text transition-colors duration-(--seoulit-duration-fast) hover:border-text",
          isActive ? "border-text" : "border-border",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute top-3 right-3 size-4 text-text-muted" />
    </span>
  );
}

interface FilterSelectProps {
  label: string;
  selectedValue: string | null;
  options: readonly TodoFilterOption[];
  toOptionLabel: (value: string) => string;
  onValueSelected: (value: string | null) => void;
}

/** 거르기 1개: "지역 전체" 또는 "명동 (4)" */
function FilterSelect({ label, selectedValue, options, toOptionLabel, onValueSelected }: FilterSelectProps) {
  return (
    <SelectBox
      label={label}
      value={selectedValue ?? ALL_OPTION_VALUE}
      isActive={selectedValue !== null}
      options={[
        { value: ALL_OPTION_VALUE, label: `${label} 전체` },
        ...options.map(({ value, itemCount }) => ({ value, label: `${toOptionLabel(value)} (${itemCount})` })),
      ]}
      onValueSelected={(value) => onValueSelected(value === ALL_OPTION_VALUE ? null : value)}
    />
  );
}

/** 표 바로 위 도구 줄: 검색, 지역·분류·영상 언어 거르기, 초기화 | 정렬 */
export function TodoFilterBar({ filter, options, isFiltered, onFilterChanged, onFilterCleared }: TodoFilterBarProps) {
  return (
    <div role="search" aria-label="할 일 거르기" className="flex flex-wrap items-center gap-2">
      <label className="seoulit-field flex h-10 w-full items-center gap-2 rounded-notice border border-border bg-surface px-3.5 text-text-muted transition-colors duration-(--seoulit-duration-fast) sm:w-64">
        <Icon name="search" className="size-4" />
        <input
          type="search"
          aria-label="장소·지역 검색"
          placeholder="장소·지역 검색"
          value={filter.searchText}
          onChange={(changeEvent) => onFilterChanged({ ...filter, searchText: changeEvent.target.value })}
          className="h-full w-full min-w-0 bg-transparent text-sm text-text outline-none placeholder:text-text-muted"
        />
      </label>
      <FilterSelect
        label="지역"
        selectedValue={filter.area}
        options={options.areas}
        toOptionLabel={(areaName) => areaName}
        onValueSelected={(area) => onFilterChanged({ ...filter, area })}
      />
      <FilterSelect
        label="분류"
        selectedValue={filter.category}
        options={options.categories}
        toOptionLabel={(categoryCode) => toCategoryName(categoryCode, "ko")}
        onValueSelected={(category) => onFilterChanged({ ...filter, category })}
      />
      <FilterSelect
        label="영상 언어"
        selectedValue={filter.language}
        options={options.languages}
        toOptionLabel={toKoreanLanguageName}
        onValueSelected={(language) => onFilterChanged({ ...filter, language })}
      />
      {isFiltered && (
        <button
          type="button"
          onClick={onFilterCleared}
          className="inline-flex h-10 items-center gap-1.5 rounded-notice px-3 text-sm font-semibold text-text-muted transition-colors duration-(--seoulit-duration-fast) hover:text-text"
        >
          <Icon name="close" className="size-3.5" />
          초기화
        </button>
      )}
      <span className="ml-auto">
        <SelectBox
          label="정렬"
          value={filter.sortKey}
          options={sortOptions}
          onValueSelected={(sortKey) => onFilterChanged({ ...filter, sortKey: sortKey as TodoSortKey })}
        />
      </span>
    </div>
  );
}
