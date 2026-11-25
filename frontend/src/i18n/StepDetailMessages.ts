/**
 * 처리 단계 요약 문구 형태: 서버의 언어 중립 값(detailFacts)을 화면 언어 문장으로 (en, ko 가 같은 키를 채움)
 */
export interface StepDetailMessages {
  // S1: 읽은 글자 수, 썸네일 포함 여부
  formatVideoTextRead: (characterCount: number, hasThumbnail: boolean) => string;
  // S2: 장소 수와 이름 (이름은 앞 몇 개만 올 수 있음)
  formatPlaceNames: (placeCount: number, placeNames: string[]) => string;
  noPlaceFoundText: string;
  ignoredInstructionText: string;
  // S3: 공식 후보 수와 검색 방식
  formatCandidates: (candidateCount: number, retrievalModeText: string | null) => string;
  // 검색 방식 코드(HYBRID, KEYWORD_ONLY) > 문장 속 표기
  retrievalModeTextByMode: Record<string, string>;
  // S4: 추출한 곳 중 대조된 곳
  formatMatched: (matchedCount: number, placeCount: number) => string;
  // S5: 공식 상세를 받은 곳
  formatOfficialDetails: (officialDetailCount: number) => string;
  // S6: 실제 측정 수, 예시 값 수
  formatCrowd: (liveCount: number, sampleCount: number) => string;
  // 대체 동작 코드(FallbackKind 이름) > 문구 (목록에 없는 코드는 표시하지 않음)
  fallbackTextByKind: Record<string, string>;
  timeLimitedText: string;
}
