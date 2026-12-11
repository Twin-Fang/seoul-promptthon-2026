import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { TextInput } from "@/design/components/TextInput";
import type { TodoFilter, TodoFilterOptions, TodoListKind } from "./todoFilter";

interface TodoFilterBarProps {
  kind: TodoListKind;
  filter: TodoFilter;
  options: TodoFilterOptions;
  onFilterChanged: (filter: TodoFilter) => void;
}

const ALL_VALUE = "";

interface FilterSelectProps {
  label: string;
  value: string;
  options: Array<{ value: string; text: string }>;
  onValueChanged: (value: string) => void;
}

/** 거르기 선택 상자 1개: 라벨 + 알약 모양 선택 (맨 앞은 "전체") */
function FilterSelect({
  label,
  value,
  options,
  onValueChanged,
}: FilterSelectProps) {
  return (
    <label className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm text-text-muted transition-colors duration-(--seoulit-duration-fast) focus-within:border-text hover:border-border-strong">
      {label}
      <select
        value={value}
        onChange={(changeEvent) => onValueChanged(changeEvent.target.value)}
        className="cursor-pointer bg-transparent font-semibold text-text"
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

/** 할 일 목록 거르기 줄: 이름 검색, 분류, 언어(번역 보강은 빠진 언어, 그 밖은 영상 언어), 새로 만들 콘텐츠는 등록 여부 */
export function TodoFilterBar({
  kind,
  filter,
  options,
  onFilterChanged,
}: TodoFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <TextInput
        label="이름으로 찾기"
        isLabelHidden
        type="search"
        placeholder="이름으로 찾기"
        value={filter.searchText}
        onChange={(changeEvent) =>
          onFilterChanged({ ...filter, searchText: changeEvent.target.value })
        }
        className="w-56"
      />
      {options.categories.length > 0 && (
        <FilterSelect
          label="분류"
          value={filter.category ?? ALL_VALUE}
          options={options.categories.map((categoryCode) => ({
            value: categoryCode,
            text: toCategoryName(categoryCode, "ko"),
          }))}
          onValueChanged={(value) =>
            onFilterChanged({ ...filter, category: value || null })
          }
        />
      )}
      {options.languages.length > 0 && (
        <FilterSelect
          label={kind === "translate" ? "빠진 언어" : "영상 언어"}
          value={filter.language ?? ALL_VALUE}
          options={options.languages.map(({ languageCode, itemCount }) => ({
            value: languageCode,
            text: `${toKoreanLanguageName(languageCode)} (${itemCount})`,
          }))}
          onValueChanged={(value) =>
            onFilterChanged({ ...filter, language: value || null })
          }
        />
      )}
      {kind === "newContent" && (
        <FilterSelect
          label="등록 여부"
          value={filter.registered === "all" ? ALL_VALUE : filter.registered}
          options={[
            { value: "no", text: "미등록" },
            { value: "yes", text: "등록됨" },
          ]}
          onValueChanged={(value) =>
            onFilterChanged({
              ...filter,
              registered: value === "yes" || value === "no" ? value : "all",
            })
          }
        />
      )}
    </div>
  );
}
