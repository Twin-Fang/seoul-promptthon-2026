package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 저장 결과: 성공한 분석의 응답 JSON 보관, 입력 키·공유 ID로 다시 꺼내기 (꺼낸 응답은 isCachedResult = true)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SavedAnalysisResultService {

    private final AnalysisRepository analysisRepository;
    private final ObjectMapper objectMapper;
    private final OfficialCategoryCorrector officialCategoryCorrector;

    /**
     * 응답 전체를 분석 행에 보관 (보관 실패는 응답에 영향 없음)
     */
    @Transactional
    public void saveResponseSnapshot(AnalysisResponse analysisResponse) {
        try {
            String responseJson = objectMapper.writeValueAsString(analysisResponse.toStorableResponse());
            analysisRepository.findById(analysisResponse.analysisId())
                    .ifPresent(analysis -> analysis.attachResponseSnapshot(responseJson));
        } catch (JsonProcessingException exception) {
            log.warn("[saved result] failed : snapshot not serializable id={}", analysisResponse.analysisId());
        }
    }

    /**
     * 같은 입력의 가장 최근 저장 결과
     */
    @Transactional(readOnly = true)
    public Optional<SavedResult> findLatestByInputKey(String inputKey) {
        return analysisRepository.findFirstByInputKeyAndResponseJsonIsNotNullOrderByIdDesc(inputKey)
                .flatMap(this::toSavedResult);
    }

    /**
     * 공유 ID로 저장 결과 조회 (형식이 틀리거나 없으면 NOT_FOUND)
     */
    @Transactional(readOnly = true)
    public AnalysisResponse findSharedResult(String shareId) {
        if (!ShareIdGenerator.isValidShareId(shareId)) {
            throw new SeoulitException(ErrorCode.NOT_FOUND);
        }
        return analysisRepository.findByShareId(shareId)
                .flatMap(this::toSavedResult)
                .map(SavedResult::cachedResponse)
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
    }

    private Optional<SavedResult> toSavedResult(Analysis analysis) {
        if (analysis.getResponseJson() == null) {
            return Optional.empty();
        }
        try {
            // 저장된 시각의 +09:00 표기를 그대로 유지 (기본 동작은 UTC로 바꿈)
            AnalysisResponse savedResponse = objectMapper.readerFor(AnalysisResponse.class)
                    .without(DeserializationFeature.ADJUST_DATES_TO_CONTEXT_TIME_ZONE)
                    .readValue(analysis.getResponseJson());
            // 옛 결과는 읽을 때 분류를 공식 데이터로 바로잡고 같은 장소 중복을 합침 (저장본은 그대로)
            AnalysisResponse correctedResponse = officialCategoryCorrector.correct(savedResponse);
            return Optional.of(new SavedResult(
                    analysis, DuplicatePlaceCardMerger.mergeDuplicates(correctedResponse).toCachedResult()));
        } catch (JsonProcessingException exception) {
            log.warn("[saved result] failed : snapshot not readable id={}", analysis.getId());
            return Optional.empty();
        }
    }

    /**
     * 저장 결과 1건: 원래 분석 행과 isCachedResult가 켜진 응답
     */
    public record SavedResult(Analysis analysis, AnalysisResponse cachedResponse) {
    }
}
