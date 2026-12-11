/** 결과 화면의 영상 타임라인 문구 (언어별 1벌) */
export interface VideoTimelineMessages {
  sectionTitle: string;
  pendingTitle: string;
  pendingHint: string;
  // 추정 진행 단계 이름 (순서대로)
  pendingStepLabels: string[];
  failedTitle: string;
  foundInVideoBadge: string;
  videoEvidenceSourceText: string;
}
