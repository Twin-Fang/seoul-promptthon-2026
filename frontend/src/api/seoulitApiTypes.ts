/**
 * Spring API 요청·응답 형태: 여행자 쪽 (DEV-SPEC 6.1, 6.2, 11.3, 11.4 와 필드 이름 동일)
 * 2차 확장 필드는 서버가 아직 안 줄 수 있어 모두 선택(?)
 * 대시보드 쪽은 seoulitDashboardApiTypes.ts (여기서 다시 내보냄)
 */
import type { UiLanguage } from "@/core/uiLanguages";
import type { OfficialPlaceExtras } from "./seoulitOfficialPlaceExtrasTypes";
import type { VideoTimeline } from "./seoulitTimelineApiTypes";

export type { NearbyBasicPlace, NearbyDetail, NearbyInfo, NearbyPlace } from "./seoulitNearbyApiTypes";

export * from "./seoulitDashboardApiTypes";
export * from "./seoulitEvaluationApiTypes";

// 오류 코드 7개 (DEV-SPEC 6절 표)
export type ApiErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "ANALYSIS_LIMIT_REACHED"
  | "LLM_NOT_CONFIGURED"
  | "LLM_FAILED"
  | "EXTERNAL_KEY_REQUIRED"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  code: string;
  message: string;
}

// ───── 6.1 영상 분석 ─────

// 화면 언어 목록·코드는 core/uiLanguages.ts 한 곳에서 정함
export type { UiLanguage };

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
  extras?: OfficialPlaceExtras | null;
  // 글을 AI 로 번역해 채운 값이 있으면 true (화면의 "AI 번역" 표시, 예전 결과는 없음)
  isTranslated?: boolean;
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
  // LIVE 실제 도시데이터, DEMO 예시 값 (11.5)
  dataSource?: RealtimeDataSource;
}

export type RealtimeDataSource = "LIVE" | "DEMO";

// 근거를 찾은 곳: TEXT 영상 글, THUMBNAIL 썸네일 이미지 속 글자
export type EvidenceSource = "TEXT" | "THUMBNAIL";

// 후보를 찾은 방법: VECTOR 의미 검색, KEYWORD 키워드 검색, BOTH 둘 다
export type MatchCandidateSource = "VECTOR" | "KEYWORD" | "BOTH";

export interface MatchCandidate {
  contentId: string;
  title: string;
  address: string | null;
  source: MatchCandidateSource;
  // 0~1, 키워드만이면 null
  similarity: number | null;
  isChosen: boolean;
}

// 지도 앱 3곳으로 여는 주소 (없는 앱은 생략 또는 null)
export interface PlaceMapLinks {
  googleMaps?: string | null;
  naverMap?: string | null;
  kakaoMap?: string | null;
}

// null 이면 실시간 정보 있음
export type RealtimeUnavailableReason =
  | "NOT_MATCHED"
  | "OUT_OF_COVERAGE"
  | "KEY_NOT_CONFIGURED"
  | "FETCH_FAILED";

// 관광 데이터 밖에서 위치만 확인한 가게
export interface LocatedPlace {
  // publicData: 음식점·카페 인허가, mapData: 카카오 지도 (저장되지 않음)
  source: "publicData" | "mapData";
  name: string;
  businessType: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  // 영업 신고일 (publicData만)
  licensedOn?: string | null;
}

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
  evidenceSource?: EvidenceSource;
  // S4 에 넘긴 후보 (최대 5)
  matchCandidates?: MatchCandidate[];
  mapLinks?: PlaceMapLinks | null;
  locatedPlace?: LocatedPlace | null;
  // match_place 원본
  matchResult?: unknown;
  // 장소를 확인해 준 출처 (예전 저장 결과는 없음)
  verifiedSources?: Array<"tourApi" | "visitSeoul" | "businessLicense" | "mapSearch"> | null;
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
  // 단계가 낸 짧은 요약 (영어, detailFacts 가 없을 때만 표시)
  detail?: string | null;
  detailFacts?: PipelineStepDetailFacts | null;
}

// 단계 요약의 언어 중립 값 (12.11): 해당하는 키만, 화면이 자기 언어 문장으로 만듦
export interface PipelineStepDetailFacts {
  // S1
  characterCount?: number;
  hasThumbnail?: boolean;
  // S2 (placeCount 는 S4 에도)
  placeNames?: string[];
  placeCount?: number;
  ignoredInstructionSignals?: string[];
  // S3
  candidateCount?: number;
  retrievalMode?: string;
  // S4
  matchedCount?: number;
  // S5
  officialDetailCount?: number;
  // S6
  liveCount?: number;
  sampleCount?: number;
  // 공통: 실행된 대체 동작 종류, 시간 한도로 줄여 실행했는지
  fallbacks?: string[];
  isTimeLimited?: boolean;
}

export interface InsightFood {
  name: string;
  placeName: string | null;
}

// 영상 글에 적힌 것만 (11.3)
export interface AnalysisInsight {
  summary: string | null;
  themes: string[];
  hashtags: string[];
  foods: InsightFood[];
  tips: string[];
}

export type RetrievalMode = "HYBRID" | "KEYWORD_ONLY";

// 검증을 통과한 S2·S4 구조화 출력 원문
export interface RawModelOutputs {
  extraction?: unknown;
  matchJudgement?: unknown;
}

// ───── 11.4 실시간 단계 이벤트 ─────

export type PipelineStepEventStatus = "STARTED" | "COMPLETED" | "FAILED";

export interface PipelineStepEvent {
  step: string;
  status: PipelineStepEventStatus;
  label?: string;
  durationMilliseconds?: number | null;
  resultCount?: number | null;
  // 사람이 읽는 짧은 요약 (영어)
  detail?: string | null;
  detailFacts?: PipelineStepDetailFacts | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
}

export interface AnalysisResponse {
  analysisId: number;
  status: AnalysisStatus;
  video: AnalyzedVideo;
  hasSuspiciousInstruction: boolean;
  // 의심을 낸 신호 (MODEL, PATTERN), 예전 저장 결과는 없음
  suspiciousInstructionSignals?: string[];
  elapsedMilliseconds: number;
  places: AnalyzedPlace[];
  pipelineSteps: PipelineStep[];
  insight?: AnalysisInsight | null;
  retrievalMode?: RetrievalMode;
  rawModelOutputs?: RawModelOutputs | null;
  // 실시간 호출이 실패해 같은 입력의 저장된 결과를 돌려준 경우 true
  isCachedResult?: boolean;
  // 공유 주소 /r/{shareId} 용
  shareId?: string | null;
  // 결과를 만든(저장한) 시각 (ISO)
  createdAt?: string | null;
  // 영상 타임라인 (아직 분석하지 않았으면 null)
  timeline?: VideoTimeline | null;
  // 이 결과를 만든 언어
  uiLanguage?: UiLanguage | null;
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
  googleMapsDirectionsUrl?: string | null;
  // 제안 시각 안내 코드 (CROWD_FORECAST_ONLY, SAMPLE_CROWD_FORECAST_ONLY), 제안이 없으면 null
  visitTimeNote?: string | null;
}

/** 관리자 로그인 응답 (expiresAtEpochSeconds: 만료 시각) */
export interface AdminSession {
  token: string;
  expiresAtEpochSeconds: number;
}
