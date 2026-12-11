import type { PipelineStepDetailFacts } from "../../api/seoulitApiTypes";
import type { StepDetailMessages } from "../../i18n/StepDetailMessages";

const DETAIL_PART_SEPARATOR = " · ";
// 검색 방식 문구와 같은 말이 되는 대체 동작 (겹쳐 적지 않음)
const KEYWORD_ONLY_RETRIEVAL_MODE = "KEYWORD_ONLY";
const KEYWORD_ONLY_FALLBACK_KIND = "KEYWORD_ONLY_RETRIEVAL";

/**
 * 단계 요약 문장: 서버의 언어 중립 값(detailFacts) > 화면 언어 문장 (있는 키만 이어 붙임)
 * 값이 없으면(예전 저장 결과) 서버의 영어 요약 그대로
 */
export function toStepDetailText(
  detailFacts: PipelineStepDetailFacts | null | undefined,
  fallbackDetail: string | null,
  stepDetailMessages: StepDetailMessages,
): string | undefined {
  if (!detailFacts) {
    return fallbackDetail ?? undefined;
  }
  const detailParts: string[] = [];

  // S1 읽은 글
  if (detailFacts.characterCount !== undefined) {
    detailParts.push(
      stepDetailMessages.formatVideoTextRead(
        detailFacts.characterCount,
        detailFacts.hasThumbnail === true,
      ),
    );
  }
  // S2 찾은 장소 (S4 의 placeCount 는 대조 문장에서 씀)
  if (detailFacts.placeNames !== undefined) {
    detailParts.push(
      detailFacts.placeNames.length === 0
        ? stepDetailMessages.noPlaceFoundText
        : stepDetailMessages.formatPlaceNames(
            detailFacts.placeCount ?? detailFacts.placeNames.length,
            detailFacts.placeNames,
          ),
    );
  }
  if ((detailFacts.ignoredInstructionSignals?.length ?? 0) > 0) {
    detailParts.push(stepDetailMessages.ignoredInstructionText);
  }
  // S3 후보
  if (detailFacts.candidateCount !== undefined) {
    detailParts.push(
      stepDetailMessages.formatCandidates(
        detailFacts.candidateCount,
        detailFacts.retrievalMode === undefined
          ? null
          : (stepDetailMessages.retrievalModeTextByMode[detailFacts.retrievalMode] ??
              null),
      ),
    );
  }
  // S4 대조
  if (detailFacts.matchedCount !== undefined) {
    detailParts.push(
      stepDetailMessages.formatMatched(
        detailFacts.matchedCount,
        detailFacts.placeCount ?? detailFacts.matchedCount,
      ),
    );
  }
  // S5 공식 상세
  if (detailFacts.officialDetailCount !== undefined) {
    detailParts.push(
      stepDetailMessages.formatOfficialDetails(detailFacts.officialDetailCount),
    );
  }
  // S6 혼잡 (예시 값이 섞인 예전 저장 결과는 요약하지 않음)
  const hasSampleCrowd = (detailFacts.sampleCount ?? 0) > 0;
  if (detailFacts.liveCount !== undefined && !hasSampleCrowd) {
    detailParts.push(stepDetailMessages.formatCrowd(detailFacts.liveCount));
  }
  // 대체 동작, 시간 한도 축소
  for (const fallbackKind of detailFacts.fallbacks ?? []) {
    const isSameAsRetrievalMode =
      fallbackKind === KEYWORD_ONLY_FALLBACK_KIND &&
      detailFacts.retrievalMode === KEYWORD_ONLY_RETRIEVAL_MODE;
    const fallbackText = stepDetailMessages.fallbackTextByKind[fallbackKind];
    if (fallbackText !== undefined && !isSameAsRetrievalMode) {
      detailParts.push(fallbackText);
    }
  }
  if (detailFacts.isTimeLimited === true) {
    detailParts.push(stepDetailMessages.timeLimitedText);
  }

  if (detailParts.length > 0) {
    return detailParts.join(DETAIL_PART_SEPARATOR);
  }
  return hasSampleCrowd ? undefined : (fallbackDetail ?? undefined);
}
