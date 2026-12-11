import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatCount } from "@/core/seoulitFormatters";
import { Badge, type BadgeTone } from "@/design/components/Badge";
import { MeterBar } from "@/design/components/MeterBar";
import type { TodoListKind } from "./todoFilter";
import { formatCompactViewCount, toDottedDate } from "./todoFormatters";
import {
  countMonthsBetween,
  findLatestPublishedOn,
  toLanguageChipCode,
  toLanguageVideoCounts,
} from "./todoMetrics";
import { todoStatusLabel, type TodoStatus } from "./todoStatus";

// 표에서 언어 칩은 이 수까지만 (나머지는 +N)
const MAXIMUM_LANGUAGE_CHIP_COUNT = 3;

const badgeToneByStatus: Record<TodoStatus, BadgeTone> = {
  none: "ink",
  candidate: "alert",
  registered: "verified",
  translate: "alert",
  outdated: "neutral",
  checking: "outline",
};

/** 비짓서울 상태 칩 */
export function TodoStatusBadge({ status }: { status: TodoStatus }) {
  return <Badge tone={badgeToneByStatus[status]}>{todoStatusLabel[status]}</Badge>;
}

/** 장소 칸: 굵은 이름 + 분류 */
export function PlaceCell({ item }: { item: TodoItem }) {
  return (
    <>
      <span className="block truncate font-bold">{item.displayName}</span>
      {item.category !== null && (
        <span className="block truncate text-xs text-text-muted">
          {toCategoryName(item.category, "ko")}
        </span>
      )}
    </>
  );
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
        <span
          key={languageCode}
          title={toKoreanLanguageName(languageCode)}
          className="rounded-full border border-border bg-surface-muted px-2 py-px text-xs font-semibold whitespace-nowrap"
        >
          {toLanguageChipCode(languageCode)}{" "}
          <b className="tabular-nums">{videoCount}</b>
        </span>
      ))}
      {hiddenCount > 0 && (
        <span className="px-1 py-px text-xs text-text-muted">+{hiddenCount}</span>
      )}
    </span>
  );
}

/** 조회수 칸 (만 단위) */
export function ViewCountCell({ viewCount }: { viewCount: number }) {
  return <b className="tabular-nums">{formatCompactViewCount(viewCount)}</b>;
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
            <Badge key={languageCode} tone="alert">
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
