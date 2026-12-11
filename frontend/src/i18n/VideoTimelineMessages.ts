/** 결과 화면의 영상 타임라인·대기 화면 문구 (언어별 1벌) */
export interface VideoTimelineMessages {
  sectionTitle: string;
  pendingTitle: string;
  pendingHint: string;
  // 대기 화면 단계 목록의 장면 판독 줄, 지난 시간 앞말
  sceneStepLabel: string;
  elapsedLabel: string;
  // 추정 진행 단계 이름 (순서대로)
  pendingStepLabels: string[];
  failedTitle: string;
  foundInVideoBadge: string;
  videoEvidenceSourceText: string;
  seoulFactsTitle: string;
  seoulFacts: string[];
  formatSeoulFactButton: (factNumber: number) => string;
}
