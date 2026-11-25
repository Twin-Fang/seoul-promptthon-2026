/**
 * Spring API 요청·응답 형태 (DEV-SPEC 6절과 필드 이름 동일)
 */

// 오류 코드 8개 (DEV-SPEC 6절 표)
export type ApiErrorCode =
  | "INVALID_INPUT"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "LLM_NOT_CONFIGURED"
  | "LLM_FAILED"
  | "EXTERNAL_KEY_REQUIRED"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  code: string;
  message: string;
}

// ───── 6.1 영상 분석 ─────

export type UiLanguage = "en" | "ko";

export interface AnalysisRequest {
  url: string | null;
  captionText: string | null;
  uiLanguage: UiLanguage;
}

// SUCCEEDED 장소 1곳 이상, NO_PLACE 장소 0곳
export type AnalysisStatus = "SUCCEEDED" | "NO_PLACE";

export type VideoPlatform = "YOUTUBE" | "INSTAGRAM_CAPTION";

export interface AnalyzedVideo {
  platform: VideoPlatform;
  externalVideoId: string | null;
  url: string | null;
  title: string | null;
  channelTitle: string | null;
  thumbnailUrl: string | null;
  // YouTube 키로 설명란까지 가져왔으면 true
  hasFullMetadata: boolean;
}

export type PlaceMatchStatus = "MATCHED" | "UNVERIFIED";

export interface OfficialPlace {
  contentId: string;
  baseId: string;
  title: string;
  summary: string | null;
  address: string | null;
  subwayInfo: string | null;
  operatingHours: string | null;
  latitude: number | null;
  longitude: number | null;
  availableLanguages: string[];
  missingLanguages: string[];
  sourceFetchedAt: string | null;
}

export interface CongestionForecast {
  time: string;
  congestionLevel: string;
}

export interface RealtimeArea {
  areaName: string;
  distanceMeters: number;
  congestionLevel: string | null;
  congestionMessage: string | null;
  measuredAt: string | null;
  temperatureCelsius: number | null;
  precipitationMessage: string | null;
  forecasts: CongestionForecast[];
}

// null 이면 실시간 정보 있음
export type RealtimeUnavailableReason =
  | "NOT_MATCHED"
  | "OUT_OF_COVERAGE"
  | "KEY_NOT_CONFIGURED"
  | "FETCH_FAILED";

export interface AnalyzedPlace {
  placeMentionId: number;
  nameOriginal: string;
  displayName: string;
  category: string | null;
  evidence: string | null;
  confidence: string | null;
  matchStatus: PlaceMatchStatus;
  official: OfficialPlace | null;
  realtime: RealtimeArea | null;
  realtimeUnavailableReason: RealtimeUnavailableReason | null;
}

export interface PipelineStep {
  // S1 ~ S6
  step: string;
  label: string;
  durationMilliseconds: number;
  callCount: number;
  resultCount: number;
  inputTokens: number | null;
  outputTokens: number | null;
  isSuccess: boolean;
}

export interface AnalysisResponse {
  analysisId: number;
  status: AnalysisStatus;
  video: AnalyzedVideo;
  hasSuspiciousInstruction: boolean;
  elapsedMilliseconds: number;
  places: AnalyzedPlace[];
  pipelineSteps: PipelineStep[];
}

// ───── 6.2 코스로 묶기 ─────

export interface RouteRequest {
  analysisId: number;
}

export interface RouteStop {
  order: number;
  placeMentionId: number;
  displayName: string;
  latitude: number;
  longitude: number;
  distanceFromPreviousMeters: number;
  suggestedVisitTime: string | null;
  suggestedCongestionLevel: string | null;
}

export interface RouteResponse {
  stops: RouteStop[];
  totalDistanceMeters: number;
}

// ───── 6.3 대시보드 ─────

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
}
