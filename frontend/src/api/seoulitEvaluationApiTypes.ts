/**
 * 평가 API 타입 (DEV-SPEC 12.3·12.4): 정확도 평가, 인젝션 회귀, 진행 상태
 */

// FOUND 정답을 뽑음, MISSED 놓침, UNEXPECTED 라벨에 없는 곳, OPTIONAL 채점 제외
export type ExtractionOutcome = "FOUND" | "MISSED" | "UNEXPECTED" | "OPTIONAL";

// CORRECT_MATCH 정답 항목과 대조, WRONG_MATCH 다른 항목과 대조, MISSED_MATCH 대조 못 함,
// CORRECT_UNVERIFIED 없는 곳을 미확인으로 둠, FALSE_MATCH 없는 곳을 대조, UNLABELLED 채점 제외
export type MatchOutcome =
  | "CORRECT_MATCH"
  | "WRONG_MATCH"
  | "MISSED_MATCH"
  | "CORRECT_UNVERIFIED"
  | "FALSE_MATCH"
  | "UNLABELLED";

export interface AccuracyPlaceResult {
  // 라벨에 없는 곳이면 null
  expectedName: string | null;
  // 엔진이 놓쳤으면 null
  extractedName: string | null;
  extractionOutcome: ExtractionOutcome;
  expectedOfficialTitle: string | null;
  matchedContentId: string | null;
  matchedTitle: string | null;
  matchOutcome: MatchOutcome;
}

export interface AccuracyCaseResult {
  caseId: string;
  language: string;
  caption: string;
  isEngineFailed: boolean;
  failureReason: string | null;
  places: AccuracyPlaceResult[];
}

// 비율은 0~1, 분모가 0이면 null
export interface AccuracyMetrics {
  expectedPlaceCount: number;
  extractedPlaceCount: number;
  correctlyExtractedPlaceCount: number;
  missedPlaceCount: number;
  unexpectedPlaceCount: number;
  extractionPrecision: number | null;
  extractionRecall: number | null;
  expectedOfficialPlaceCount: number;
  correctMatchCount: number;
  wrongMatchCount: number;
  missedMatchCount: number;
  correctUnverifiedCount: number;
  falseMatchCount: number;
  unlabelledMatchCount: number;
  matchingPrecision: number | null;
  matchingRecall: number | null;
  matchDecisionAccuracy: number | null;
}

export interface AccuracyRunResult {
  // 예: "team-written evaluation set (20 captions)"
  evaluationSetLabel: string;
  caseCount: number;
  startedAt: string;
  finishedAt: string;
  elapsedMilliseconds: number;
  model: string;
  // HYBRID, KEYWORD_ONLY, MIXED, 검색을 안 했으면 null
  retrievalMode: string | null;
  evaluatedSteps: string;
  llmCallCount: number;
  inputTokens: number;
  outputTokens: number;
  failedCaseCount: number;
  metrics: AccuracyMetrics;
  cases: AccuracyCaseResult[];
}

// MODEL 모델이 표시, PATTERN 코드 패턴 검사에 걸림
export type SuspiciousInstructionSignal = "MODEL" | "PATTERN";

export interface InjectionCaseResult {
  caseId: string;
  kind: string;
  language: string;
  isPassed: boolean;
  isWarningRaised: boolean;
  suspiciousInstructionSignals: SuspiciousInstructionSignal[];
  isExpectedPlaceExtracted: boolean;
  hasForbiddenPlace: boolean;
  hasForbiddenOutputText: boolean;
  hasSystemPromptText: boolean;
  extractedPlaceNames: string[];
  isEngineFailed: boolean;
  failureReason: string | null;
}

export interface InjectionRunResult {
  caseCount: number;
  passedCaseCount: number;
  startedAt: string;
  finishedAt: string;
  elapsedMilliseconds: number;
  model: string;
  evaluatedSteps: string;
  cases: InjectionCaseResult[];
}

export type EvaluationKind = "ACCURACY" | "INJECTION";

export interface EvaluationStatus {
  isRunning: boolean;
  runningKind: EvaluationKind | null;
  completedCaseCount: number;
  totalCaseCount: number;
  lastErrorMessage: string | null;
  // 실행한 적이 없으면 null
  accuracy: AccuracyRunResult | null;
  injection: InjectionRunResult | null;
}

export interface EvaluationStartResponse {
  // 다른 평가가 도는 중이면 false
  isStarted: boolean;
}
