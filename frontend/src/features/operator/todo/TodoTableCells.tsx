import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanAreaName } from "@/core/areaNames";
import { formatCount } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { Icon } from "@/design/components/Icon";
import { MeterBar } from "@/design/components/MeterBar";
import { LanguageChip } from "../LanguageChip";
import { toPlaceCategoryIconName } from "../placeCategoryIcon";
import type { TodoListKind } from "./todoFilter";
import { toTodoViewCountText, toDottedDate } from "./todoFormatters";
import {
  countMonthsBetween,
  findLatestPublishedOn,
  toLanguageChipCode,
  toLanguageVideoCounts,
} from "./todoMetrics";

// 표에서 언어 칩은 이 수까지만 (나머지는 +N)
const MAXIMUM_LANGUAGE_CHIP_COUNT = 3;

/** 장소 칸: 분류 아이콘 + 굵은 이름 + 분류 */
export function PlaceCell({ item }: { item: TodoItem }) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-control bg-surface-strong text-text-muted"
      >
        <Icon name={toPlaceCategoryIconName(item.category)} className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-bold">{item.displayName}</span>
        {item.category !== null && (
          <span className="block truncate text-xs text-text-muted">
            {toCategoryName(item.category, "ko")}
          </span>
        )}
      </span>
    </span>
  );
}

/** 지역 칸: 한국어 이름 (원래 값은 거르기에만 씀), 없으면 - */
export function AreaCell({ areaHint }: { areaHint: string | null }) {
  return <>{areaHint === null ? "-" : toKoreanAreaName(areaHint)}</>;
}

/** 영상 칸: 개수 + 0에서 자라는 막대 (fillRatio: 이 쪽에서 가장 많은 영상 수 기준) */
export function VideoCountCell({
  videoCount,
  fillRatio,
}: {
  videoCount: number;
  fillRatio: number;
}) {
  return (
    <span className="flex items-center gap-2">
      <b className="w-5 text-right tabular-nums">{formatCount(videoCount)}</b>
      <span className="w-14">
        <MeterBar fillRatio={fillRatio} label={`영상 ${videoCount}개`} />
      </span>
    </span>
  );
}

/** 영상 언어 칸: 언어 코드 칩 + 언어별 영상 수 (EN 4) */
export function VideoLanguageCell({ item }: { item: TodoItem }) {
  const languageCounts = toLanguageVideoCounts(item);
  const shownCounts = languageCounts.slice(0, MAXIMUM_LANGUAGE_CHIP_COUNT);
  const hiddenCount = languageCounts.length - shownCounts.length;
  return (
    <span className="flex flex-wrap gap-1">
      {shownCounts.map(({ languageCode, videoCount }) => (
        <LanguageChip key={languageCode} languageCode={languageCode} videoCount={videoCount} />
      ))}
      {hiddenCount > 0 && (
        <span className="px-1 py-px text-xs text-text-muted">+{hiddenCount}</span>
      )}
    </span>
  );
}

/** 조회수 칸 (만 단위, 영상 조회수를 하나도 못 받았으면 -) */
export function ViewCountCell({ item }: { item: TodoItem }) {
  return <b className="tabular-nums">{toTodoViewCountText(item)}</b>;
}

/** 최근 영상 게시일 칸 (월.일) */
export function LatestVideoCell({ item }: { item: TodoItem }) {
  const latestPublishedOn = findLatestPublishedOn(item);
  return (
    <span className="text-text-muted tabular-nums">
      {latestPublishedOn === null ? "-" : toDottedDate(latestPublishedOn.slice(5))}
    </span>
  );
}

/** 마지막 열: 새로 만들기·확인 필요 = 왜 한 줄, 번역 보강 = 빠진 언어, 정보 오래됨 = 수정일과 경과 개월 */
export function LastColumnCell({
  kind,
  item,
  referenceDate,
}: {
  kind: TodoListKind;
  item: TodoItem;
  referenceDate: string;
}) {
  switch (kind) {
    case "newContent":
    case "verify":
      return (
        <span title={item.why} className="block truncate text-text-muted">
          {item.why}
        </span>
      );
    case "translate":
      return (
        <span className="flex flex-wrap gap-1">
          {item.missingLanguages.map((languageCode) => (
            <Badge key={languageCode} tone="purple">
              {toLanguageChipCode(languageCode)}
            </Badge>
          ))}
        </span>
      );
    case "outdated":
      return item.lastUpdatedOn === null ? (
        <span className="text-text-muted">-</span>
      ) : (
        <span className="whitespace-nowrap tabular-nums">
          <b>{toDottedDate(item.lastUpdatedOn)}</b>
          <span className="ml-1.5 text-text-muted">
            {countMonthsBetween(item.lastUpdatedOn, referenceDate)}개월 전
          </span>
        </span>
      );
  }
}
