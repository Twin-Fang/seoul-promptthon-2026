package kr.twinfang.seoulit.dashboard;

import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 실무자 검수: 오매칭 표시·해제 (표시한 (영상, 장소) 쌍은 다음 집계에서 제외)
 * 같은 영상을 여러 번 분석해 생긴 중복 언급도 함께 표시·해제
 */
@Service
@RequiredArgsConstructor
public class PlaceMentionReviewService {

    private final PlaceMentionRepository placeMentionRepository;

    @Transactional
    public MismatchResponse markMismatch(Long placeMentionId, MismatchRequest mismatchRequest) {
        if (mismatchRequest == null || mismatchRequest.isMismatch() == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "isMismatch is required.");
        }
        PlaceMention placeMention = placeMentionRepository.findById(placeMentionId)
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
        placeMentionRepository
                .findByPlaceKeyAndVideoId(placeMention.getPlaceKey(), placeMention.getAnalysis().getVideo().getId())
                .forEach(sameVideoMention -> sameVideoMention.markMismatch(mismatchRequest.isMismatch()));
        return new MismatchResponse(placeMention.getId(), placeMention.isMarkedMismatch());
    }

    /**
     * 오매칭 표시 요청 (isMismatch: true 표시, false 해제)
     */
    public record MismatchRequest(Boolean isMismatch) {
    }

    public record MismatchResponse(Long placeMentionId, boolean isMismatch) {
    }
}
