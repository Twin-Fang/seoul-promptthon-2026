package kr.twinfang.seoulit.feedback;

import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 결과 의견 저장: 공유 ID 의 분석에 속한 언급인지 확인 > 기록
 */
@Service
@RequiredArgsConstructor
public class PlaceFeedbackService {

    private final PlaceMentionRepository placeMentionRepository;
    private final PlaceFeedbackRepository placeFeedbackRepository;

    @Transactional
    public void save(String shareId, Long placeMentionId, Boolean isCorrect) {
        if (isCorrect == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "isCorrect is required.");
        }
        // 순번 ID 만으로는 남의 결과에 남길 수 없게 공유 ID 와 대조
        placeMentionRepository.findById(placeMentionId)
                .filter(mention -> shareId.equals(mention.getAnalysis().getShareId()))
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
        placeFeedbackRepository.save(PlaceFeedback.create(placeMentionId, isCorrect));
    }
}
