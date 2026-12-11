package kr.twinfang.seoulit.timeline;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.DuplicatePlaceCardMerger;
import kr.twinfang.seoulit.analysis.AnalysisResponseAssembler;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.analysis.PlaceOutcome;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.NameMatch;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 타임라인 합치기 결과 저장 (한 트랜잭션): 새 장소 언급 > 장소 카드 추가 > 응답 JSON 갱신 > 호출 기록
 */
@Component
@RequiredArgsConstructor
public class TimelineResultStore {

    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final AnalysisResponseAssembler analysisResponseAssembler;
    private final TimelinePlaceMerger timelinePlaceMerger;
    private final CallLogRecorder callLogRecorder;
    private final ObjectMapper objectMapper;

    /**
     * placeOutcomes: nameMatch.newPlaces()와 같은 순서. 반환값은 화면 이미지·위치 확인 정보를 포함한 응답
     */
    @Transactional
    public AnalysisResponse saveMergedTimeline(
            AnalysisResponse savedResponse, MergedTimeline timeline, NameMatch nameMatch,
            List<PlaceOutcome> placeOutcomes, double durationSeconds, List<String> sceneImageUrls,
            CallTrace callTrace) {
        Analysis analysis = analysisRepository.findByShareId(savedResponse.shareId())
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
        Map<String, Long> idByKey = new HashMap<>(nameMatch.existingIdByKey());
        Map<String, Long> idByBaseId = findIdsByOfficialBaseId(savedResponse);
        Set<Long> newIds = new LinkedHashSet<>();
        List<AnalysisResponse.PlaceCard> placeCards = new ArrayList<>(savedResponse.places());
        for (int index = 0; index < placeOutcomes.size(); index++) {
            MergedPlace newPlace = nameMatch.newPlaces().get(index);
            PlaceOutcome placeOutcome = placeOutcomes.get(index);
            String baseId = placeOutcome.isMatched()
                    ? placeOutcome.resolvedOfficialPlace().officialPlaceView().baseId()
                    : null;
            // 다른 이름이지만 같은 공식 장소면 카드를 늘리지 않음
            if (baseId != null && idByBaseId.containsKey(baseId)) {
                idByKey.put(newPlace.placeKey(), idByBaseId.get(baseId));
                continue;
            }
            PlaceMention placeMention = placeMentionRepository.save(PlaceMention.create(
                    analysis,
                    placeOutcome.extractedPlace(),
                    placeOutcome.isMatched() ? placeOutcome.resolvedOfficialPlace().officialPlace() : null));
            idByKey.put(newPlace.placeKey(), placeMention.getId());
            newIds.add(placeMention.getId());
            if (baseId != null) {
                idByBaseId.put(baseId, placeMention.getId());
            }
            placeCards.add(analysisResponseAssembler.toPlaceCard(
                    placeMention, placeOutcome, analysis.getUiLanguage()));
        }
        if (!newIds.isEmpty()) {
            analysis.markPlacesFound();
        }
        AnalysisResponse mergedResponse = DuplicatePlaceCardMerger.mergeDuplicates(savedResponse.withTimeline(
                analysis.getStatus(), placeCards,
                timelinePlaceMerger.buildTimeline(
                        timeline, idByKey, newIds, durationSeconds, sceneImageUrls)));
        analysis.attachResponseSnapshot(writeJson(mergedResponse.toStorableResponse()));
        callLogRecorder.saveTrace(callTrace, analysis.getId());
        return mergedResponse;
    }

    private Map<String, Long> findIdsByOfficialBaseId(AnalysisResponse response) {
        Map<String, Long> idByBaseId = new HashMap<>();
        response.places().stream()
                .filter(placeCard -> placeCard.official() != null)
                .forEach(placeCard -> idByBaseId.putIfAbsent(
                        placeCard.official().baseId(), placeCard.placeMentionId()));
        return idByBaseId;
    }

    private String writeJson(AnalysisResponse response) {
        try {
            return objectMapper.writeValueAsString(response);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize timeline result", exception);
        }
    }
}
