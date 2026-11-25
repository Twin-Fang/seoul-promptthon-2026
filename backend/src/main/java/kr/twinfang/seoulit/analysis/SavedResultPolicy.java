package kr.twinfang.seoulit.analysis;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;

/**
 * 저장 결과를 쓰는 조건 3개 (DEV-SPEC 11.9)
 * ① S2에서 LLM이 끝내 실패 ② 시연 입력 우선 설정이 켜져 있고 목록에 있는 입력 ③ 방금 끝난 같은 입력의 재요청
 * 실호출이 성공하면 저장 결과를 쓰지 않음
 */
public final class SavedResultPolicy {

    private SavedResultPolicy() {
    }

    /**
     * ① 분석 실패 후: 영상은 수집됐고 추출(S2) 전에 LLM 오류로 끝난 경우만
     */
    public static boolean shouldUseSavedResultAfterFailure(
            RuntimeException failure, boolean hasCollectedVideo, boolean hasExtractionResult) {
        return hasCollectedVideo
                && !hasExtractionResult
                && failure instanceof SeoulitException seoulitException
                && seoulitException.getErrorCode() == ErrorCode.LLM_FAILED;
    }

    /**
     * ② 시연 입력 우선: 설정이 켜져 있고(기본 꺼짐) 영상 ID가 목록에 있을 때만
     */
    public static boolean shouldPreferSavedResult(
            boolean isSavedResultPreferredForDemoInputs, List<String> demoInputVideoIds, String externalVideoId) {
        return isSavedResultPreferredForDemoInputs
                && externalVideoId != null
                && demoInputVideoIds != null
                && demoInputVideoIds.contains(externalVideoId);
    }

    /**
     * ③ 최근 결과 재사용: 여행자 제출이고 저장 시각이 재사용 시간 안일 때 (재사용 시간 0 이하면 끔)
     */
    public static boolean isRecentEnoughToReuse(
            boolean isSubmittedByTraveler, Instant savedAt, Instant currentTime, int recentResultReuseSeconds) {
        return isSubmittedByTraveler
                && recentResultReuseSeconds > 0
                && savedAt != null
                && savedAt.plus(Duration.ofSeconds(recentResultReuseSeconds)).isAfter(currentTime);
    }
}
