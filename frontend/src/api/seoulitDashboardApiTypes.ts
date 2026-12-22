/**
 * Spring API 요청·응답 형태: 대시보드 쪽 (DEV-SPEC 6.3, 11.2, 11.6, 11.7 과 필드 이름 동일)
 * 2차 확장 필드는 서버가 아직 안 줄 수 있어 모두 선택(?)
 */

export interface VideoCounts {
  total: number;
  collected: number;
  submitted: number;
  byLanguage: Record<string, number>;
}

export interface FoundationDataStatus {
  lastSyncedAt: string | null;
  lastRunStatus: string | null;
  totalFetchedCount: number | null;
  pendingFailureCount: number | null;
}

// SUBMITTED 여행자 제출, COLLECTED 수집
export type VideoSource = "SUBMITTED" | "COLLECTED";

export interface EvidenceVideo {
  placeMentionId: number;
  videoTitle: string | null;
  videoUrl: string | null;
  channelTitle: string | null;
  evidence: string | null;
  source: VideoSource;
  viewCount: number | null;
  // 이전 배포 백엔드에는 두 항목이 없을 수 있음
  likeCount?: number | null;
  commentCount?: number | null;
  // 오매칭 표시된 건 (점수·영상 수에서 제외, 목록에는 남음)
  isMarkedMismatch: boolean;
  // 이 영상의 언급이 자동 대조됐는지 (false: 이름이 같아 이 곳으로 합쳐진 미대조 언급)
  isMatchedInVideo?: boolean;
  // 이 근거를 만든 분석 시각 (ISO)
  analyzedAt: string | null;
}

export interface TopPlace {
  rank: number;
  placeKey: string;
  displayName: string;
  category: string | null;
  interestScore: number;
  videoCount: number;
  submittedCount: number;
  languageShare: Record<string, number>;
  isInVisitSeoul: boolean;
  missingLanguages: string[];
  evidenceVideos: EvidenceVideo[];
}

export interface MissingFromVisitSeoulPlace {
  placeKey: string;
  displayName: string;
  interestScore: number;
  videoCount: number;
}

export interface LanguageGapPlace {
  placeKey: string;
  displayName: string;
  interestScore: number;
  missingLanguages: string[];
}

// 근거 영상이 모두 오매칭 표시되어 순위에서 빠진 곳
export interface MismatchMarkedPlace {
  placeKey: string;
  displayName: string;
  evidenceVideos: EvidenceVideo[];
}

export interface WeeklyReport {
  // yyyy-MM-dd (월요일)
  weekStart: string;
  weekEnd: string;
  videoCounts: VideoCounts;
  // get_sync_status 실패 시 null
  foundationDataStatus: FoundationDataStatus | null;
  interestScoreFormula: string;
  topPlaces: TopPlace[];
  missingFromVisitSeoul: MissingFromVisitSeoulPlace[];
  languageGaps: LanguageGapPlace[];
  mismatchMarkedPlaces: MismatchMarkedPlace[];
  topThemes?: ThemeCount[];
  topFoods?: FoodCount[];
  processingSummary?: ProcessingSummary | null;
  collectionFunnel?: CollectionFunnel | null;
}

export interface ThemeCount {
  theme: string;
  videoCount: number;
}

export interface FoodCount {
  name: string;
  videoCount: number;
}

// 처리 비용과 절감 (비용 = 토큰 수 x 설정 단가, 절감은 가정값 기준)
export interface ProcessingSummary {
  analyzedVideoCount: number;
  averageSecondsPerVideo: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  estimatedCostUsdPerVideo: number;
  // 가정: 사람이 영상 1개를 보고 옮겨 적는 시간(분)
  manualMinutesPerVideoAssumption: number;
  estimatedManualMinutesSaved: number;
}

export interface WeeklyReportSummary {
  summaryLines: string[];
  // Claude 가 실패해 고정 문형으로 만든 요약이면 true (AI 가 쓴 글이 아님)
  isTemplateSummary?: boolean;
}

export type CollectionSource = "YOUTUBE";

export interface CollectionRequest {
  source: CollectionSource;
}

export interface CollectionResult {
  requestedVideoCount: number;
  analyzedVideoCount: number;
  // 이미 처리해 건너뛴 영상 수
  skippedVideoCount: number;
  failedVideoCount: number;
  elapsedMilliseconds: number;
  // YouTube 수집만: 검색어 > 그 검색어로 찾은 대상 영상 수
  foundVideoCountsByQuery?: Record<string, number>;
  searchCallCount?: number;
  // 할당량 소진으로 검색을 중간에 멈췄으면 true
  isQuotaExceeded?: boolean;
  // 이번 실행에서 새로 분석한 영상만의 측정값
  collectionFunnel?: CollectionFunnel | null;
  analyzedVideoCountsByLanguage?: Record<string, number>;
}

// 수집 영상 깔때기 (측정값, 표본 = collectedVideoCount)
export interface CollectionFunnel {
  collectedVideoCount: number;
  videosWithPlaceCount: number;
  // 서로 다른 장소 수
  extractedPlaceCount: number;
  matchedPlaceCount: number;
}

export interface MismatchRequest {
  isMismatch: boolean;
}

export interface EngineKeys {
  isLlmConfigured: boolean;
  isYoutubeConfigured: boolean;
  isSeoulOpenApiConfigured: boolean;
  isEmbeddingConfigured?: boolean;
  isVectorDatabaseConfigured?: boolean;
}

// 검색 방식별 분석 수와 매칭률 (HYBRID 벡터+키워드, KEYWORD_ONLY 키워드만)
export interface RetrievalStatistics {
  hybridAnalysisCount: number;
  keywordOnlyAnalysisCount: number;
  hybridMatchRate: number | null;
  keywordOnlyMatchRate: number | null;
}

export interface CallsByTarget {
  target: string;
  callCount: number;
  averageDurationMilliseconds: number;
  failureCount: number;
  // 토큰 기록이 없는 대상(LLM 외)은 null
  inputTokens: number | null;
  outputTokens: number | null;
}

export interface RecentCall {
  createdAt: string;
  pipelineStep: string | null;
  target: string;
  operation: string | null;
  durationMilliseconds: number;
  resultCount: number | null;
  isSuccess: boolean;
}

export interface EngineStatus {
  keys: EngineKeys;
  model: string;
  analysisCount: number;
  matchedPlaceCount: number;
  extractedPlaceCount: number;
  matchRate: number;
  averageElapsedMilliseconds: number;
  suspiciousInstructionCount: number;
  callsByTarget: CallsByTarget[];
  recentCalls: RecentCall[];
  retrieval?: RetrievalStatistics | null;
  llmFailureBreakdown?: LlmFailureGroup[];
}

// 실패한 Claude 호출 묶음 (model: 2차 모델 호출이면 그 이름, 1차 모델 호출이면 null)
export interface LlmFailureGroup {
  operation: string;
  model: string | null;
  errorKind: string;
  // 기록된 모델명이 지금 설정된 1차·2차 모델이 아님 (대체 동작 점검 때 넣은 강제 실패)
  isDrillTrace?: boolean;
  failureCount: number;
  firstOccurredAt: string;
  lastOccurredAt: string;
}

// ───── 11.2 검색 색인 (RAG) ─────

export interface PlaceIndexStatus {
  isEnabled: boolean;
  isRunning: boolean;
  indexedCount: number;
  expectedCount: number | null;
  lastIndexedAt: string | null;
  embeddingModel: string | null;
  vectorDimensions: number | null;
  lastErrorMessage: string | null;
}

export interface PlaceIndexRebuildResponse {
  isStarted: boolean;
}

// ───── 11.7 엔진 MCP 서버 ─────

export interface McpToolInfo {
  name: string;
  description: string;
  inputSchema: unknown;
}

export interface McpInfo {
  endpointPath: string;
  tools: McpToolInfo[];
  // 호출에 Bearer 토큰이 필요한지
  isTokenRequired?: boolean;
}

// ───── AI 판정 프롬프트 (/api/admin/prompts, 값과 이력은 데이터 서버가 저장) ─────

/** 설정 1건: 지금 값, 기본값, 관리자가 바꾼 값인지, 바꾼 시각(UTC, 기본값이면 null) */
export interface PromptSetting {
  key: string;
  description: string;
  value: string;
  defaultValue: string;
  isOverridden: boolean;
  updatedAt: string | null;
}

export interface PromptSettingList {
  settings: PromptSetting[];
}

/** 변경 이력 1건: 값이 null 이면 기본값 상태 */
export interface PromptSettingChange {
  key: string;
  oldValue: string | null;
  newValue: string | null;
  changedBy: string;
  reason: string | null;
  changedAt: string;
}

export interface PromptSettingHistory {
  items: PromptSettingChange[];
}
