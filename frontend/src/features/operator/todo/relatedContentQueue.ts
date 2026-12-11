/**
 * 관련 비짓서울 콘텐츠 묻기 차례 (순수 함수 파일: 불러오기는 타입만)
 * 데이터 서버가 이름을 하나씩 판정하므로 한 번에 하나만 묻고, 아직 찾는 중(pending)이면 다른 이름부터 묻고 나중에 다시 물음
 */
import type {
  RelatedContent,
  RelatedItem,
} from "../../../api/seoulitOperatorApiTypes";

// 찾는 중이면 이 간격 뒤에 다시 물음, 찾는 중 답을 이 횟수까지 받으면 그다음에는 그만 물음
export const PENDING_RETRY_MILLISECONDS = 10_000;
export const MAXIMUM_PENDING_ANSWER_COUNT = 6;

// loading 찾는 중, ready 보여 줄 콘텐츠 있음, empty 관련 콘텐츠 없음, hidden 확인하지 못함(조회 불가·시간 초과·오류)
export type RelatedContentView =
  | { phase: "loading" }
  | { phase: "ready"; items: RelatedItem[] }
  | { phase: "empty" }
  | { phase: "hidden" };

/** 이름 하나의 묻기 상태: 보여 줄 값, 받은 찾는 중 답 수, 다시 물을 시각(끝났으면 null) */
export interface RelatedContentEntry {
  view: RelatedContentView;
  pendingAnswerCount: number;
  retryAt: number | null;
}

export type RelatedContentEntries = Readonly<
  Record<string, RelatedContentEntry | undefined>
>;

const LOADING_VIEW: RelatedContentView = { phase: "loading" };
const HIDDEN_ENTRY: RelatedContentEntry = {
  view: { phase: "hidden" },
  pendingAnswerCount: 0,
  retryAt: null,
};

/** 받은 답 > 새 묻기 상태 */
export function applyRelatedContentAnswer(
  previousEntry: RelatedContentEntry | undefined,
  answer: RelatedContent,
  now: number,
): RelatedContentEntry {
  const pendingAnswerCount = previousEntry?.pendingAnswerCount ?? 0;
  if (answer.status === "pending") {
    const nextPendingAnswerCount = pendingAnswerCount + 1;
    return nextPendingAnswerCount > MAXIMUM_PENDING_ANSWER_COUNT
      ? HIDDEN_ENTRY
      : {
          view: LOADING_VIEW,
          pendingAnswerCount: nextPendingAnswerCount,
          retryAt: now + PENDING_RETRY_MILLISECONDS,
        };
  }
  if (answer.status === "ok" && answer.items.length > 0) {
    return {
      view: { phase: "ready", items: answer.items },
      pendingAnswerCount,
      retryAt: null,
    };
  }
  if (answer.status === "ok" || answer.status === "notFound") {
    return { view: { phase: "empty" }, pendingAnswerCount, retryAt: null };
  }
  return HIDDEN_ENTRY;
}

/** 묻기 실패 > 확인하지 못함 (다시 묻지 않음) */
export function applyRelatedContentFailure(): RelatedContentEntry {
  return HIDDEN_ENTRY;
}

/** 묻기 상태 > 보여 줄 값 (아직 묻지 않았으면 찾는 중) */
export function toRelatedContentView(
  entry: RelatedContentEntry | undefined,
): RelatedContentView {
  return entry?.view ?? LOADING_VIEW;
}

/**
 * 다음에 물을 이름: 아직 묻지 않은 이름을 순서대로 먼저, 다 물었으면 다시 물을 시각이 가장 이른 이름
 * 더 물을 이름이 없으면 null
 */
export function pickNextRelatedContentRequest(
  names: readonly string[],
  entries: RelatedContentEntries,
  now: number,
): { name: string; waitMilliseconds: number } | null {
  const unaskedName = names.find((name) => entries[name] === undefined);
  if (unaskedName !== undefined) {
    return { name: unaskedName, waitMilliseconds: 0 };
  }
  let earliest: { name: string; retryAt: number } | null = null;
  for (const name of names) {
    const retryAt = entries[name]?.retryAt ?? null;
    if (retryAt !== null && (earliest === null || retryAt < earliest.retryAt)) {
      earliest = { name, retryAt };
    }
  }
  return earliest === null
    ? null
    : {
        name: earliest.name,
        waitMilliseconds: Math.max(0, earliest.retryAt - now),
      };
}
