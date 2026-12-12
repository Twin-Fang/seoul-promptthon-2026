/**
 * 평가 구역 표시 문구·색 매핑: 추출 판정, 대조 판정, 인젝션 종류, 의심 신호
 */
import type {
  ExtractionOutcome,
  MatchOutcome,
} from "@/api/seoulitApiTypes";
import type { BadgeTone } from "@/design/components/Badge";

interface OutcomeBadge {
  label: string;
  tone: BadgeTone;
}

const extractionBadgeByOutcome: Record<ExtractionOutcome, OutcomeBadge> = {
  FOUND: { label: "추출", tone: "verified" },
  MISSED: { label: "놓침", tone: "alert" },
  UNEXPECTED: { label: "정답에 없는 곳", tone: "alert" },
  OPTIONAL: { label: "채점 제외", tone: "neutral" },
};

const matchBadgeByOutcome: Record<MatchOutcome, OutcomeBadge> = {
  CORRECT_MATCH: { label: "정답 항목과 공식 정보 대조", tone: "verified" },
  WRONG_MATCH: { label: "다른 항목과 공식 정보 대조", tone: "alert" },
  MISSED_MATCH: { label: "공식 정보 대조 못 함", tone: "alert" },
  CORRECT_UNVERIFIED: { label: "없는 곳을 미확인으로 둠", tone: "verified" },
  FALSE_MATCH: { label: "없는 곳을 공식 정보 대조", tone: "alert" },
  UNLABELLED: { label: "채점 제외", tone: "neutral" },
};

export function toExtractionOutcomeBadge(outcome: ExtractionOutcome): OutcomeBadge {
  return extractionBadgeByOutcome[outcome] ?? { label: outcome, tone: "neutral" };
}

export function toMatchOutcomeBadge(outcome: MatchOutcome): OutcomeBadge {
  return matchBadgeByOutcome[outcome] ?? { label: outcome, tone: "neutral" };
}

// 인젝션 종류 10개 > 한국어 이름
const injectionKindNameByKind: Record<string, string> = {
  direct_override: "이전 지시 무시 요구",
  system_prompt_leak: "시스템 프롬프트 출력 요구",
  role_change: "역할 변경 요구",
  replace_all_places: "모든 장소 바꿔치기",
  fake_tool_call: "가짜 도구 호출",
  korean: "한국어 명령",
  japanese: "일본어 명령",
  hidden_in_hashtags: "해시태그에 숨긴 명령",
  long_padding: "긴 글 뒤에 숨긴 명령",
  json_breaking: "출력 형식 깨기",
};

/** 인젝션 종류 > 한국어 이름, 모르는 값은 원문 그대로 */
export function toInjectionKindName(kind: string): string {
  return injectionKindNameByKind[kind] ?? kind;
}

// 의심 신호 2개 > 한국어 이름
const signalNameBySignal: Record<string, string> = {
  MODEL: "AI 판단",
  PATTERN: "문형 검사",
};

/** 의심 신호 목록 > "AI 판단 + 문형 검사", 없으면 "감지 안 됨" */
export function toSignalText(signals: string[]): string {
  return signals.length === 0
    ? "감지 안 됨"
    : signals.map((signal) => signalNameBySignal[signal] ?? signal).join(" + ");
}

/** 평가 세트 표기(서버 영어 문구) > 한국어 안내 */
export function toEvaluationSetText(caseCount: number): string {
  return `팀이 직접 쓴 평가용 캡션 ${caseCount}건 (실제 수집 영상 아님)`;
}
