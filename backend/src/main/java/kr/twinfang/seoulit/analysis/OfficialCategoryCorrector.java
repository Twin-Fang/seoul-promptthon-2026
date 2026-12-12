package kr.twinfang.seoulit.analysis;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 저장된 옛 결과의 분류 바로잡기: 공식 장소가 있는 카드는 공식 데이터의 분류로 교체
 * 읽을 때 적용 (저장본은 그대로), 공식 분류를 모르면 카드의 기존 분류 유지
 */
@Component
@RequiredArgsConstructor
public class OfficialCategoryCorrector {

    private final OfficialPlaceRepository officialPlaceRepository;

    public AnalysisResponse correct(AnalysisResponse response) {
        List<PlaceCard> placeCards = response.places();
        if (placeCards == null || placeCards.isEmpty()) {
            return response;
        }
        Set<String> officialBaseIds = placeCards.stream()
                .filter(placeCard -> placeCard.official() != null && placeCard.official().baseId() != null)
                .map(placeCard -> placeCard.official().baseId())
                .collect(Collectors.toSet());
        if (officialBaseIds.isEmpty()) {
            return response;
        }
        Map<String, String> categoryGroupByBaseId = officialPlaceRepository.findAllByBaseIdIn(officialBaseIds).stream()
                .filter(officialPlace -> officialPlace.getCategoryGroup() != null)
                .collect(Collectors.toMap(OfficialPlace::getBaseId, OfficialPlace::getCategoryGroup, (first, second) -> first));
        return response.withPlaces(placeCards.stream()
                .map(placeCard -> correctCard(placeCard, categoryGroupByBaseId))
                .toList());
    }

    private PlaceCard correctCard(PlaceCard placeCard, Map<String, String> categoryGroupByBaseId) {
        if (placeCard.official() == null) {
            return placeCard;
        }
        String correctedCategory = PlaceCategory.resolveCategoryGroup(
                placeCard.category(), categoryGroupByBaseId.get(placeCard.official().baseId()));
        return correctedCategory == null || correctedCategory.equals(placeCard.category())
                ? placeCard
                : placeCard.withCategory(correctedCategory);
    }
}
