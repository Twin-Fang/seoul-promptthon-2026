package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceRepository;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

// 저장된 옛 결과의 분류 바로잡기 (#456): 탬버린즈 삼청이 restaurant 로 저장돼 있어도 공식 분류(shopping)로 응답
class OfficialCategoryCorrectorTest {

    @Test
    void replacesCardCategoryWithOfficialCategoryGroup() {
        OfficialPlace officialPlace = OfficialPlace.create("tour-4025848");
        ReflectionTestUtils.setField(officialPlace, "categoryGroup", "shopping");
        OfficialPlaceRepository repository = mock(OfficialPlaceRepository.class);
        when(repository.findAllByBaseIdIn(anyCollection())).thenReturn(List.of(officialPlace));
        PlaceCard matchedCard = card(1L, "restaurant", new OfficialPlaceView(
                "tour-4025848", "tour-4025848", "탬버린즈 삼청 플래그십스토어", null, null, null, null, null, null,
                List.of(), List.of(), null, null));
        PlaceCard unverifiedCard = card(2L, "restaurant", null);

        AnalysisResponse corrected = new OfficialCategoryCorrector(repository)
                .correct(response(List.of(matchedCard, unverifiedCard)));

        // 공식 장소 없는 카드는 그대로
        assertThat(corrected.places()).extracting(PlaceCard::category).containsExactly("shopping", "restaurant");
    }

    private static PlaceCard card(Long placeMentionId, String category, OfficialPlaceView official) {
        return new PlaceCard(placeMentionId, "n", "n", category, "e", "high",
                official == null ? MatchStatus.UNVERIFIED : MatchStatus.MATCHED, official, null, null, "TEXT",
                List.of(), null, null, null, null);
    }

    private static AnalysisResponse response(List<PlaceCard> placeCards) {
        return new AnalysisResponse(1L, AnalysisStatus.SUCCEEDED, null, false, 0L, placeCards, List.of(), null, null,
                null, null, null, false, List.of(), null, "ko");
    }
}
