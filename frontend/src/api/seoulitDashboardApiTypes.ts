/**
 * Spring API 요청·응답 형태: 대시보드 쪽 (DEV-SPEC 6.3, 11.2, 11.6, 11.7 과 필드 이름 동일)
 * 2차 확장 필드는 서버가 아직 안 줄 수 있어 모두 선택(?)
 */

export interface DashboardAuthStatus {
  isPasswordRequired: boolean;
}

export interface DashboardLoginRequest {
  password: string;
}

export interface DashboardLoginResponse {
  token: string;
}

export interface VideoCounts {
  total: number;
  collected: number;
  sample: number;
  submitted: number;
  byLanguage: Record<string, number>;
}

export interface FoundationDataStatus {
  lastSyncedAt: string | null;
  lastRunStatus: string | null;
  totalFetchedCount: number | null;
  pendingFailureCount: number | null;
}

// SUBMITTED 여행자 제출, COLLECTED 수집, SAMPLE 샘플
export type VideoSource = "SUBMITTED" | "COLLECTED" | "SAMPLE";

export interface EvidenceVideo {
  placeMentionId: number;
  videoTitle: string | null;
  videoUrl: string | null;
  channelTitle: string | null;
  evidence: string | null;
  source: VideoSource;
  viewCount: number | null;
  // 오매칭 표시된 건 (점수·영상 수에서 제외, 목록에는 남음)
  isMarkedMismatch: boolean;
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
}

export type CollectionSource = "SAMPLE" | "YOUTUBE";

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
}
