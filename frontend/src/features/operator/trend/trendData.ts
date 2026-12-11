/**
 * 동향 그래프용 데이터 계산: 할 일·새 소식 응답 > 그래프에 그릴 값
 * 순수 함수 파일 (타입 외에 다른 파일을 불러오지 않음)
 */
import type {
  OperatorTodos,
  OperatorUpdates,
  TodoItem,
  TodoVideo,
} from "@/api/seoulitOperatorApiTypes";

const TODO_KEYS = ["newContent", "verify", "translate", "outdated"] as const;
const MILLISECONDS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
// 주간 추이에 그리는 주 수 (최근 3개월)
export const TREND_WEEK_COUNT = 13;
// 그래프의 언어 묶음: 그 밖의 언어는 "기타"
const TREND_LANGUAGES = ["en", "ja", "zh"] as const;
export const OTHER_LANGUAGE = "other";

/** 모든 목록의 장소 (같은 장소가 여러 목록에 있어도 한 번) */
export function collectUniqueItems(todos: OperatorTodos): TodoItem[] {
  const itemByKey = new Map<string, TodoItem>();
  for (const key of TODO_KEYS) {
    for (const item of todos[key]) {
      if (!itemByKey.has(item.placeKey)) itemByKey.set(item.placeKey, item);
    }
  }
  return [...itemByKey.values()];
}

/** 근거 영상 (제목·채널·게시일이 같으면 한 번) */
export function collectUniqueVideos(todos: OperatorTodos): TodoVideo[] {
  const videoByKey = new Map<string, TodoVideo>();
  for (const item of collectUniqueItems(todos)) {
    for (const video of item.videos) {
      const key = `${video.title}|${video.channelTitle}|${video.publishedOn}`;
      if (!videoByKey.has(key)) videoByKey.set(key, video);
    }
  }
  return [...videoByKey.values()];
}

/** yyyy-MM-dd > 그 주 월요일의 yyyy-MM-dd (UTC 날짜 계산, 시간대 영향 없음) */
export function toWeekStart(dateText: string): string {
  const date = new Date(`${dateText}T00:00:00Z`);
  const daysSinceMonday = (date.getUTCDay() + 6) % DAYS_PER_WEEK;
  return new Date(date.getTime() - daysSinceMonday * MILLISECONDS_PER_DAY)
    .toISOString()
    .slice(0, 10);
}

export interface WeeklyVideoSeries {
  // 주 시작일(월요일) yyyy-MM-dd, 오래된 주부터
  weekStarts: string[];
  // 언어 코드(en, ja, zh, other) > 주별 영상 수
  countsByLanguage: Record<string, number[]>;
}

/** 근거 영상의 게시일 > 마지막 주(endDate 가 속한 주)까지 최근 13주, 언어별 주간 영상 수 */
export function toWeeklyVideoSeries(
  videos: readonly TodoVideo[],
  endDate: string,
): WeeklyVideoSeries {
  const lastWeekStart = toWeekStart(endDate);
  const lastWeekTime = new Date(`${lastWeekStart}T00:00:00Z`).getTime();
  const weekStarts = Array.from({ length: TREND_WEEK_COUNT }, (_, index) =>
    new Date(
      lastWeekTime -
        (TREND_WEEK_COUNT - 1 - index) * DAYS_PER_WEEK * MILLISECONDS_PER_DAY,
    )
      .toISOString()
      .slice(0, 10),
  );
  const countsByLanguage: Record<string, number[]> = Object.fromEntries(
    [...TREND_LANGUAGES, OTHER_LANGUAGE].map((language) => [
      language,
      weekStarts.map(() => 0),
    ]),
  );
  for (const video of videos) {
    const weekIndex = weekStarts.indexOf(toWeekStart(video.publishedOn));
    if (weekIndex < 0) continue;
    const language = (TREND_LANGUAGES as readonly string[]).includes(
      video.language ?? "",
    )
      ? (video.language as string)
      : OTHER_LANGUAGE;
    countsByLanguage[language][weekIndex] += 1;
  }
  return { weekStarts, countsByLanguage };
}

export interface LanguageShareEntry {
  language: string;
  videoCount: number;
}

/** 장소별 언어별 영상 수 합계 > 많은 순 (언어를 모르면 other) */
export function toLanguageShare(todos: OperatorTodos): LanguageShareEntry[] {
  const totals = new Map<string, number>();
  for (const item of collectUniqueItems(todos)) {
    for (const [language, count] of Object.entries(item.videoCountByLanguage)) {
      totals.set(language, (totals.get(language) ?? 0) + count);
    }
  }
  return [...totals.entries()]
    .map(([language, videoCount]) => ({ language, videoCount }))
    .sort((first, second) => second.videoCount - first.videoCount);
}

/** 조회수 많은 장소 상위 N곳 (여러 목록에 있어도 한 번) */
export function toTopPlacesByViews(
  todos: OperatorTodos,
  limit: number,
): TodoItem[] {
  return collectUniqueItems(todos)
    .sort((first, second) => second.viewCount - first.viewCount)
    .slice(0, limit);
}

export interface DailyUpdateCounts {
  // yyyy-MM-dd, 오래된 날부터
  dates: string[];
  publishCounts: number[];
  updateCounts: number[];
  unpublishCounts: number[];
}

/** 새 소식 > 날짜별 등록·수정·삭제 건수 (날짜 = 발생 시각의 앞 10자리) */
export function toDailyUpdateCounts(updates: OperatorUpdates): DailyUpdateCounts {
  const countsByDate = new Map<string, [number, number, number]>();
  for (const update of updates.updates) {
    const date = update.occurredAt.slice(0, 10);
    const counts = countsByDate.get(date) ?? [0, 0, 0];
    if (update.type === "PUBLISH") counts[0] += 1;
    else if (update.type === "UPDATE") counts[1] += 1;
    else if (update.type === "UNPUBLISH") counts[2] += 1;
    countsByDate.set(date, counts);
  }
  const dates = [...countsByDate.keys()].sort();
  return {
    dates,
    publishCounts: dates.map((date) => countsByDate.get(date)![0]),
    updateCounts: dates.map((date) => countsByDate.get(date)![1]),
    unpublishCounts: dates.map((date) => countsByDate.get(date)![2]),
  };
}
