import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { Icon } from "@/design/components/Icon";
import {
  FilterChips,
  FilterSegment,
  FilterSelect,
} from "./TodoFilterControls";
import type { TodoFilter, TodoFilterOptions, TodoListKind } from "./todoFilter";

interface TodoFilterBarProps {
  kind: TodoListKind;
  filter: TodoFilter;
  options: TodoFilterOptions;
  totalCount: number;
  visibleCount: number;
  isFiltered: boolean;
  onFilterChanged: (filter: TodoFilter) => void;
  onFilterCleared: () => void;
}

// 목록마다 보여 줄 거르기 (시안 기준): 지역, 분류, 언어, 등록 여부
const visibleFiltersByKind: Record<
  TodoListKind,
  { area: boolean; category: boolean; language: boolean; registered: boolean }
> = {
  newContent: { area: true, category: true, language: true, registered: true },
  verify: { area: false, category: false, language: true, registered: false },
  translate: { area: false, category: false, language: true, registered: false },
  outdated: { area: true, category: false, language: false, registered: false },
};

const registeredOptions = [
  { value: "all", text: "전체" },
  { value: "no", text: "미등록" },
  { value: "yes", text: "등록됨" },
] as const;

/** 할 일 목록 거르기 한 줄: 이름 검색, 지역·분류·영상 언어 선택, 등록 여부 토막, (번역 보강은 없는 언어 칩), 오른쪽에 건수 */
export function TodoFilterBar({
  kind,
  filter,
  options,
  totalCount,
  visibleCount,
  isFiltered,
  onFilterChanged,
  onFilterCleared,
}: TodoFilterBarProps) {
  const visibleFilters = visibleFiltersByKind[kind];
  const languageOptions = options.languages.map(
    ({ languageCode, itemCount }) => ({
      value: languageCode,
      text: toKoreanLanguageName(languageCode),
      itemCount,
    }),
  );

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
      <label className="flex h-9 w-50 items-center gap-2 rounded-notice border border-border px-2.75 text-text-muted transition-colors duration-(--seoulit-duration-fast) focus-within:border-accent">
        <Icon name="search" className="size-3.75" />
        <input
          type="search"
          aria-label="이름으로 찾기"
          placeholder="이름으로 찾기"
          value={filter.searchText}
          onChange={(changeEvent) =>
            onFilterChanged({ ...filter, searchText: changeEvent.target.value })
          }
          className="h-full w-full min-w-0 bg-transparent text-[0.8125rem] text-text outline-none placeholder:text-text-muted"
        />
      </label>
      {visibleFilters.area && options.areas.length > 0 && (
        <FilterSelect
          label="지역"
          value={filter.area}
          options={options.areas.map((area) => ({ value: area, text: area }))}
          onValueChanged={(area) => onFilterChanged({ ...filter, area })}
        />
      )}
      {visibleFilters.category && options.categories.length > 0 && (
        <FilterSelect
          label="분류"
          value={filter.category}
          options={options.categories.map((categoryCode) => ({
            value: categoryCode,
            text: toCategoryName(categoryCode, "ko"),
          }))}
          onValueChanged={(category) => onFilterChanged({ ...filter, category })}
        />
      )}
      {visibleFilters.language &&
        languageOptions.length > 0 &&
        (kind === "translate" ? (
          <FilterChips
            label="없는 언어"
            value={filter.language}
            totalCount={totalCount}
            options={languageOptions}
            onValueChanged={(language) => onFilterChanged({ ...filter, language })}
          />
        ) : (
          <FilterSelect
            label="영상 언어"
            value={filter.language}
            options={languageOptions}
            onValueChanged={(language) => onFilterChanged({ ...filter, language })}
          />
        ))}
      {visibleFilters.registered && (
        <FilterSegment
          label="등록 여부"
          value={filter.registered}
          options={registeredOptions}
          onValueChanged={(registered) =>
            onFilterChanged({ ...filter, registered })
          }
        />
      )}
      <p
        aria-live="polite"
        className="ml-auto flex items-center gap-2 text-[0.8125rem] whitespace-nowrap text-text-muted"
      >
        <span>
          {totalCount}건 중{" "}
          <b className="font-bold text-text">{visibleCount}건</b>
        </span>
        {isFiltered && (
          <button
            type="button"
            onClick={onFilterCleared}
            className="font-semibold text-accent-text hover:underline"
          >
            필터 초기화
          </button>
        )}
      </p>
    </div>
  );
}
