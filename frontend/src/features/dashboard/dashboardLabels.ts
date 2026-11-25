/**
 * 대시보드 표시 문구·색 매핑 단일 지점: 오류 문구, 영상 출처, 언어 색, 호출 대상, 동기화 상태, 엔진 단계
 */
import type { SeoulitApiError } from "@/api/SeoulitApiError";
import type { VideoSource } from "@/api/seoulitApiTypes";
import type { BadgeTone } from "@/design/components/Badge";

// 오류 코드 > 실무자용 한국어 문구
const errorTextByCode: Record<string, string> = {
  INVALID_INPUT: "요청 값이 올바르지 않습니다.",
  UNAUTHORIZED: "인증이 필요합니다. 비밀번호를 다시 입력해 주세요.",
  NOT_FOUND: "대상을 찾지 못했습니다.",
  RATE_LIMITED: "요청이 너무 많습니다. 1분 뒤에 다시 시도해 주세요.",
  LLM_NOT_CONFIGURED:
    "Claude 연동 전이라 엔진을 실행할 수 없습니다. 관리자에게 연동을 요청해 주세요.",
  LLM_FAILED: "Claude 호출이 실패했습니다. 잠시 뒤 다시 시도해 주세요.",
  EXTERNAL_KEY_REQUIRED:
    "YouTube 연동 전이라 수집할 수 없습니다. 샘플 수집은 사용할 수 있습니다.",
  INTERNAL_ERROR: "서버에서 예상하지 못한 오류가 났습니다.",
  NETWORK_ERROR: "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요.",
  UNEXPECTED_RESPONSE:
    "서비스가 예상과 다르게 답했습니다. 잠시 뒤 다시 시도해 주세요.",
};

/** API 오류 > 대시보드 문구 (코드별 문구 > 서버 문구) */
export function toDashboardErrorText(apiError: SeoulitApiError): string {
  return errorTextByCode[apiError.code] ?? apiError.message;
}

// 영상 출처 3개 > 배지 문구와 색
const videoSourceBadgeBySource: Record<
  VideoSource,
  { label: string; tone: BadgeTone }
> = {
  SUBMITTED: { label: "여행자 제출", tone: "accent" },
  COLLECTED: { label: "수집", tone: "neutral" },
  SAMPLE: { label: "샘플", tone: "warning" },
};

/** 영상 출처 > 배지, 모르는 값은 원문 그대로 */
export function toVideoSourceBadge(source: string): {
  label: string;
  tone: BadgeTone;
} {
  return (
    videoSourceBadgeBySource[source as VideoSource] ?? {
      label: source,
      tone: "neutral",
    }
  );
}

// 언어 코드 > 차트 색 토큰 번호 (그 밖의 언어는 5)
const chartColorNumberByLanguage: Record<string, number> = {
  en: 1,
  ja: 2,
  zh: 3,
  ko: 4,
};
const OTHER_LANGUAGE_CHART_COLOR_NUMBER = 5;

// 차트 색 번호 > 배경 클래스 (Tailwind 가 읽도록 전체 이름으로 둠)
const chartBackgroundClassNameByNumber: Record<number, string> = {
  1: "bg-chart-1",
  2: "bg-chart-2",
  3: "bg-chart-3",
  4: "bg-chart-4",
  5: "bg-chart-5",
};

function toChartColorNumber(languageCode: string): number {
  return (
    chartColorNumberByLanguage[languageCode] ??
    OTHER_LANGUAGE_CHART_COLOR_NUMBER
  );
}

/** 언어 코드 > 분포 막대 배경 클래스 */
export function toLanguageBackgroundClassName(languageCode: string): string {
  return chartBackgroundClassNameByNumber[toChartColorNumber(languageCode)];
}

/** 언어 코드 > 차트 색 CSS 변수 */
export function toLanguageColorVariable(languageCode: string): string {
  // tokens.css 의 원본 변수 (JS 문자열로만 쓰는 색은 Tailwind 가 내보내지 않음)
  return `var(--seoulit-chart-${toChartColorNumber(languageCode)})`;
}

// 외부 호출 대상 4종 > 표시 이름 (그 밖은 원문)
const callTargetNameByTarget: Record<string, string> = {
  LLM: "Claude API",
  VISIT_SEOUL_MCP: "재단 공식 MCP",
  YOUTUBE: "YouTube Data API",
  CITYDATA: "서울 실시간 도시데이터",
};

/** 호출 대상 코드 > 표시 이름 */
export function toCallTargetName(target: string): string {
  return callTargetNameByTarget[target] ?? target;
}

// 재단 데이터 동기화 상태(get_sync_status lastRunStatus) > 한국어
const syncStatusNameByStatus: Record<string, string> = {
  success: "정상",
  completed: "정상",
  partial: "일부만 완료",
  failed: "실패",
  running: "진행 중",
};

/** 동기화 상태 코드 > 한국어, 모르는 값은 원문 그대로 */
export function toSyncStatusName(syncStatus: string): string {
  return syncStatusNameByStatus[syncStatus.toLowerCase()] ?? syncStatus;
}

// 엔진 단계 S1~S7 > 뜻 (호출 기록 표 범례)
export const pipelineStepLegendItems: Array<{
  stepId: string;
  meaning: string;
}> = [
  { stepId: "S1", meaning: "영상 텍스트 수집" },
  { stepId: "S2", meaning: "장소 추출" },
  { stepId: "S3", meaning: "공식 데이터 검색" },
  { stepId: "S4", meaning: "대조 판정" },
  { stepId: "S5", meaning: "공식 상세 조회" },
  { stepId: "S6", meaning: "실시간 혼잡" },
  { stepId: "S7", meaning: "주간 리포트(요약·재단 동기화 확인)" },
];
