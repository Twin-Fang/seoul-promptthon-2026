"use client";

import { useState } from "react";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { Icon } from "@/design/components/Icon";
import {
  FilterChipGroup,
  OperatorFilterBar,
  type FilterOption,
} from "../OperatorFilterBar";
import {
  pickVisibleFilterOptions,
  type TodoFilter,
  type TodoFilterOptions,
  type TodoSortKey,
} from "./todoFilter";
import { toKoreanNeighborhoodName } from "./neighborhoodLabel";

interface TodoFilterBarProps {
  filter: TodoFilter;
  options: TodoFilterOptions;
  onFilterChanged: (filter: TodoFilter) => void;
}

// 전체 칩의 값 (필터 값 null 과 짝)
const ALL_OPTION_VALUE = "all";
const ALL_OPTION: FilterOption = { value: ALL_OPTION_VALUE, label: "전체" };
// 접힌 칩 줄에 보이는 선택지 수 (전체 칩 제외)
const COLLAPSED_OPTION_LIMIT = 4;

const sortOptions: readonly FilterOption[] = [
  { value: "videoCount", label: "영상 많은 순" },
  { value: "viewCount", label: "조회수" },
  { value: "recent", label: "최근 영상" },
];

interface ExpandableChipGroupProps {
  groupLabel: string;
  options: readonly FilterOption[];
  selectedValue: string | null;
  onValueSelected: (value: string | null) => void;
}

/** 전체 칩 + 선택지 칩, 많으면 "+N" 으로 펼침 */
function ExpandableChipGroup({
  groupLabel,
  options,
  selectedValue,
  onValueSelected,
}: ExpandableChipGroupProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const selectedOptionValue = selectedValue ?? ALL_OPTION_VALUE;
  const visibleOptions = pickVisibleFilterOptions(
    options,
    selectedOptionValue,
    COLLAPSED_OPTION_LIMIT,
    isExpanded,
  );
  const hiddenCount = options.length - visibleOptions.length;
  return (
    <div className="flex items-center gap-1.5">
      <FilterChipGroup
        groupLabel={groupLabel}
        options={[ALL_OPTION, ...visibleOptions]}
        selectedValue={selectedOptionValue}
        onValueSelected={(value) =>
          onValueSelected(value === ALL_OPTION_VALUE ? null : value)
        }
      />
      {(hiddenCount > 0 || isExpanded) && options.length > COLLAPSED_OPTION_LIMIT && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-7 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text transition-colors duration-(--seoulit-duration-fast) hover:border-text"
        >
          {isExpanded ? "접기" : `+${hiddenCount}`}
        </button>
      )}
    </div>
  );
}

/** 할 일 필터 줄: 영상 언어, 지역, 분류, 정렬 칩 + 장소·지역 검색 */
export function TodoFilterBar({
  filter,
  options,
  onFilterChanged,
}: TodoFilterBarProps) {
  return (
    <OperatorFilterBar>
      <ExpandableChipGroup
        groupLabel="영상 언어"
        options={options.languages.map(({ languageCode }) => ({
          value: languageCode,
          label: toKoreanLanguageName(languageCode),
        }))}
        selectedValue={filter.language}
        onValueSelected={(language) => onFilterChanged({ ...filter, language })}
      />
      <ExpandableChipGroup
        groupLabel="지역"
        options={options.areas.map((area) => ({ value: area, label: toKoreanNeighborhoodName(area) }))}
        selectedValue={filter.area}
        onValueSelected={(area) => onFilterChanged({ ...filter, area })}
      />
      <ExpandableChipGroup
        groupLabel="분류"
        options={options.categories.map((categoryCode) => ({
          value: categoryCode,
          label: toCategoryName(categoryCode, "ko"),
        }))}
        selectedValue={filter.category}
        onValueSelected={(category) => onFilterChanged({ ...filter, category })}
      />
      <FilterChipGroup
        groupLabel="정렬"
        options={sortOptions}
        selectedValue={filter.sortKey}
        onValueSelected={(sortKey) =>
          onFilterChanged({ ...filter, sortKey: sortKey as TodoSortKey })
        }
      />
      <label className="ml-auto flex h-9 w-56 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-text-muted transition-colors duration-(--seoulit-duration-fast) focus-within:border-accent">
        <Icon name="search" className="size-3.75" />
        <input
          type="search"
          aria-label="장소·지역 검색"
          placeholder="장소·지역 검색"
          value={filter.searchText}
          onChange={(changeEvent) =>
            onFilterChanged({ ...filter, searchText: changeEvent.target.value })
          }
          className="h-full w-full min-w-0 bg-transparent text-[0.8125rem] text-text outline-none placeholder:text-text-muted"
        />
      </label>
    </OperatorFilterBar>
  );
}
