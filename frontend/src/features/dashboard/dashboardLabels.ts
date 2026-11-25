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
  LLM_NOT_CONFIGURED: "Claude 연동 전이라 엔진을 실행할 수 없습니다.",
  LLM_FAILED: "Claude 호출이 실패했습니다. 잠시 뒤 다시 시도해 주세요.",
  EXTERNAL_KEY_REQUIRED:
    "YouTube 연동 전이라 수집할 수 없습니다. 샘플 수집은 사용할 수 있습니다.",
  EXTERNAL_QUOTA_LIMIT:
    "YouTube 하루 사용 한도를 다 써서 새 영상을 모으지 못했습니다. 지금까지 모은 자료는 그대로 볼 수 있습니다.",
  ADMIN_PASSWORD_NOT_CONFIGURED:
    "대시보드 비밀번호가 아직 정해지지 않아 열 수 없습니다. 운영 담당자에게 문의해 주세요.",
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
  SUBMITTED: { label: "여행자 제출", tone: "ink" },
  COLLECTED: { label: "수집", tone: "neutral" },
  SAMPLE: { label: "샘플", tone: "outline" },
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

// 언어 코드 > 분포 막대 배경 클래스 (Tailwind 가 읽도록 전체 이름: 주홍, 초록, 잉크, 진한 선 / 그 밖의 언어는 옅은 선)
const languageBackgroundClassNameByCode: Record<string, string> = {
  en: "bg-accent",
  ja: "bg-verified",
  zh: "bg-inverse",
  ko: "bg-border-strong",
};
const OTHER_LANGUAGE_BACKGROUND_CLASS_NAME = "bg-border";

/** 언어 코드 > 분포 막대 배경 클래스 */
export function toLanguageBackgroundClassName(languageCode: string): string {
  return (
    languageBackgroundClassNameByCode[languageCode] ??
    OTHER_LANGUAGE_BACKGROUND_CLASS_NAME
  );
}

// 외부 호출 대상 6종 > 표시 이름 (그 밖은 원문)
const callTargetNameByTarget: Record<string, string> = {
  LLM: "Claude API",
  VISIT_SEOUL_MCP: "재단 공식 MCP",
  YOUTUBE: "YouTube Data API",
  CITYDATA: "서울 실시간 도시데이터",
  EMBEDDING: "임베딩 서버",
  FALLBACK: "예시 혼잡 값 (연동 전 대체)",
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

// 아직 제공되지 않는 기능의 응답 코드 (서버 준비 전: 조용히 "준비 중")
const NOT_READY_ERROR_CODES = new Set(["NOT_FOUND", "UNEXPECTED_RESPONSE"]);

/** 기능 자체가 아직 없는 응답인지 (오류 대신 "준비 중" 표시용) */
export function isFeatureNotReady(apiError: SeoulitApiError): boolean {
  return NOT_READY_ERROR_CODES.has(apiError.code);
}
