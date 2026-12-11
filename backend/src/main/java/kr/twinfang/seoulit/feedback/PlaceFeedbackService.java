package kr.twinfang.seoulit.feedback;

import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.DuplicateRequestFilter;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 결과 의견 저장: 공유 ID 의 분석에 속한 언급인지 확인 > 반복 요청 제외 > 기록
 */
@Service
@RequiredArgsConstructor
public class PlaceFeedbackService {

    private final PlaceMentionRepository placeMentionRepository;
    private final PlaceFeedbackRepository placeFeedbackRepository;
    private final DuplicateRequestFilter duplicateRequestFilter;

    @Transactional
    public void save(String shareId, Long placeMentionId, Boolean isCorrect, String clientKey) {
        if (isCorrect == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "isCorrect is required.");
        }
        // 순번 ID 만으로는 남의 결과에 남길 수 없게 공유 ID 와 대조
        placeMentionRepository.findById(placeMentionId)
                .filter(mention -> shareId.equals(mention.getAnalysis().getShareId()))
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
        // 같은 답의 반복은 1번만 (답을 바꾸면 새로 기록)
        if (!duplicateRequestFilter.isFirstRequest(clientKey, "feedback:" + placeMentionId + ":" + isCorrect)) {
            return;
        }
        placeFeedbackRepository.save(PlaceFeedback.create(placeMentionId, isCorrect));
    }
}
