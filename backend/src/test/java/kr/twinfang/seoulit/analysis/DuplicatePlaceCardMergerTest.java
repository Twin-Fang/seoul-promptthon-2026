package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import kr.twinfang.seoulit.analysis.AnalysisResponse.MatchCandidateView;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.timeline.TimeRange;
import kr.twinfang.seoulit.timeline.VideoTimeline;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.junit.jupiter.api.Test;

// 같은 장소 카드 합치기 검사: 중복 2건 > 1건, 다른 장소 유지, 창덕궁 본체가 후보 9번째인 결과
class DuplicatePlaceCardMergerTest {

    @Test
    void unverifiedCardsWithSameNameAreMergedAndTimelineIsRemapped() {
        PlaceCard first = unverifiedCard(179L, "창덕궁", "1. CHANGDEOGGUNG 창덕궁");
        PlaceCard second = unverifiedCard(180L, "창덕궁", "CHANGDEOGGUNG 창덕궁");
        VideoTimeline timeline = new VideoTimeline(18.0,
                List.of(scene(4.0, 179L), scene(5.0, 180L)),
                List.of(appearance(179L, 4.0), appearance(180L, 5.0)));

        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(first, second), timeline));

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).placeMentionId()).isEqualTo(179L);
        assertThat(merged.places().get(0).evidence()).contains("1. CHANGDEOGGUNG 창덕궁", "CHANGDEOGGUNG 창덕궁");
        assertThat(merged.timeline().segments().get(1).placeMentionIds()).containsExactly(179L);
        assertThat(merged.timeline().places()).hasSize(1);
        // 등장 시각은 이른 것부터
        assertThat(merged.timeline().places().get(0).appearances())
                .extracting(TimeRange::startSeconds).containsExactly(4.0, 5.0);
    }

    @Test
    void confirmedCardIsKeptWhenSameOfficialBaseId() {
        PlaceCard unverified = unverifiedCard(1L, "창덕궁", "evidence A");
        PlaceCard matched = matchedCard(2L, "창덕궁과 후원", "tour-127642", 37.5794, 126.9910, "evidence B");
        PlaceCard sameOfficial = matchedCard(3L, "Changdeokgung", "tour-127642", 37.5794, 126.9910, "evidence C");

        AnalysisResponse merged =
                DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(unverified, matched, sameOfficial), null));

        assertThat(merged.places()).hasSize(2);
        // 같은 공식 id는 합치고, 이름이 달라 애매한 미확인 카드는 그대로 둠
        assertThat(merged.places()).extracting(PlaceCard::placeMentionId).containsExactly(1L, 2L);
        assertThat(merged.places().get(1).evidence()).contains("evidence B", "evidence C");
    }

    @Test
    void differentPlacesAreKept() {
        PlaceCard oliveYoungOne = matchedCard(1L, "Olive Young A", "tour-1", 37.5613, 126.9844, "a");
        PlaceCard oliveYoungTwo = matchedCard(2L, "Olive Young A", "tour-2", 37.5631, 126.9845, "b");
        PlaceCard musinsa = unverifiedCard(3L, "Musinsa Standard Myeongdong Central", "c");
        PlaceCard musinsaOtherName = unverifiedCard(4L, "Musinsa Standard Myeongdong Jungang", "d");

        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(
                response(List.of(oliveYoungOne, oliveYoungTwo, musinsa, musinsaOtherName), null));

        // 공식 id가 다르면 이름이 같아도, 이름이 다르면 합치지 않음
        assertThat(merged.places()).hasSize(4);
    }

    @Test
    void sameNameFarApartIsNotMerged() {
        PlaceCard seoulBranch = matchedCardWithoutBaseId(1L, "Cafe Mong", 37.5612, 126.9844);
        PlaceCard busanBranch = matchedCardWithoutBaseId(2L, "Cafe Mong", 35.1796, 129.0756);
        PlaceCard nearbyBranch = matchedCardWithoutBaseId(3L, "Cafe Mong", 37.5615, 126.9846);

        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(
                response(List.of(seoulBranch, busanBranch, nearbyBranch), null));

        // 200m 이내만 합침 (3번이 1번으로)
        assertThat(merged.places()).extracting(PlaceCard::placeMentionId).containsExactly(1L, 2L);
    }

    @Test
    void changdeokgungOutsideTopFiveCandidatesStaysUnverifiedButCandidateIsKept() {
        // 본체 tour-127642는 후보 9번째라도(이전 상한 5건이면 누락) 응답 합치기가 후보를 지우거나 엉뚱한 확정을 만들지 않음
        List<MatchCandidateView> candidates = new java.util.ArrayList<>();
        for (int index = 0; index < 8; index++) {
            candidates.add(new MatchCandidateView("tour-" + index, "창덕궁 부속 " + index, "addr", "KEYWORD", null, false));
        }
        candidates.add(new MatchCandidateView("tour-127642", "창덕궁과 후원 [유네스코 세계유산]", "addr", "KEYWORD", null, false));
        PlaceCard first = unverifiedCardWithCandidates(1L, "창덕궁", "a", candidates);
        PlaceCard second = unverifiedCardWithCandidates(2L, "창덕궁", "b", candidates);

        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(first, second), null));

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).matchStatus()).isEqualTo(MatchStatus.UNVERIFIED);
        assertThat(merged.places().get(0).matchCandidates()).hasSize(9)
                .extracting(MatchCandidateView::contentId).contains("tour-127642");
    }

    @Test
    void sameStoreWithBranchSuffixAndBracketAliasIsMerged() {
        PlaceCard branchCard = unverifiedCardNamed(1L, "musinsa standard 明洞中央店", "Musinsa Standard Myeongdong Central");
        PlaceCard branchlessCard = unverifiedCardNamed(2L, "musinsa standard", "무신사 스탠다드 명동중앙");
        PlaceCard aliasCard = unverifiedCardNamed(3L, "チャカン靴(CHAAKAN) ソウル明洞店", "Chaakan Seoul Myeongdong");
        PlaceCard plainCard = unverifiedCardNamed(4L, "チャカン靴 ソウル明洞店", "차칸 명동점");

        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(
                response(List.of(branchCard, branchlessCard, aliasCard, plainCard), null));

        assertThat(merged.places()).extracting(PlaceCard::placeMentionId).containsExactly(1L, 3L);
    }

    @Test
    void branchlessNameFittingTwoBranchesIsNotMerged() {
        PlaceCard gangnam = unverifiedCardNamed(1L, "musinsa standard 江南店", "Musinsa Standard Gangnam");
        PlaceCard myeongdong = unverifiedCardNamed(2L, "musinsa standard 明洞店", "Musinsa Standard Myeongdong");
        PlaceCard branchless = unverifiedCardNamed(3L, "musinsa standard", "Musinsa Standard");

        AnalysisResponse merged =
                DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(gangnam, myeongdong, branchless), null));

        assertThat(merged.places()).hasSize(3);
    }

    @Test
    void differentOfficialBranchesOfSameChainAreMergedIntoOneCard() {
        PlaceCard town = shoppingCard(1L, "Olive Young Central Myeongdong Town", "tour-4009452", 37.5631, 126.9857);
        PlaceCard central = shoppingCard(2L, "Olive Young Central Myeongdong", "tour-3305662", 37.5613, 126.9844);
        PlaceCard plain = shoppingCard(3L, "Olive Young", "tour-3305676", 37.5640, 126.9860);
        PlaceCard otherBrand = shoppingCard(4L, "Daiso Myeongdong Station", "tour-9", 37.5600, 126.9850);

        AnalysisResponse merged =
                DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(town, central, plain, otherBrand), null));

        assertThat(merged.places()).extracting(PlaceCard::placeMentionId).containsExactly(1L, 4L);
    }

    @Test
    void japaneseResultOfVideo100MergesThreeOliveYoungBranchesIntoOneCard() {
        // 운영 영상 100(analysis 130, 일본어 화면)의 실제 이름: 브랜드만 쓴 카드가 맨 뒤에 와도 이어져야 함
        PlaceCard street = shoppingCardNamed(228L, "オリーブヤング セントラル明洞タウン",
                "[事後免税店]Olive Young・ミョンドン（明洞）通り店", "tour-4009452");
        PlaceCard store = shoppingCardNamed(233L, "オリブヤングセントラルミョンドン10",
                "[事後免税店] Olive Young・ミョンドン（明洞）店", "tour-3305662");
        PlaceCard town = shoppingCardNamed(234L, "OLIVE YOUNG",
                "[事後免税店] Olive Young・ミョンドン（明洞）タウン店", "tour-3305676");
        PlaceCard sky = unverifiedCardNamed(232L, "하늘전망대", "Seoul Sky Observatory");

        AnalysisResponse merged =
                DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(street, store, town, sky), null));

        assertThat(merged.places()).extracting(PlaceCard::placeMentionId).containsExactly(228L, 232L);
    }

    private PlaceCard shoppingCardNamed(Long placeMentionId, String nameOriginal, String title, String baseId) {
        return new PlaceCard(
                placeMentionId, nameOriginal, title, "shopping", "e" + placeMentionId, "high", MatchStatus.MATCHED,
                officialView(title, baseId, 37.5631, 126.9857), null, null, "TEXT", List.of(), null, null, List.of());
    }

    @Test
    void attractionsWhoseNamesShareOnlyTheStartAreKept() {
        PlaceCard palace = matchedCard(1L, "Gyeongbokgung Palace", "tour-1", 37.5796, 126.9770, "a");
        PlaceCard museum = matchedCard(2L, "Gyeongbokgung Palace Museum", "tour-2", 37.5800, 126.9770, "b");

        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(palace, museum), null));

        assertThat(merged.places()).hasSize(2);
    }

    private PlaceCard shoppingCard(Long placeMentionId, String title, String baseId, double latitude, double longitude) {
        return new PlaceCard(
                placeMentionId, title, title, "shopping", "e" + placeMentionId, "high", MatchStatus.MATCHED,
                officialView(title, baseId, latitude, longitude), null, null, "TEXT", List.of(), null, null,
                List.of());
    }

    // 한 글자 차이 합치기 (#457)
    @Test
    void unverifiedCardsDifferingByOneLetterAreMerged() {
        AnalysisResponse merged = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(
                unverifiedCardNamed(1L, "포스톤주", "포스톤주"), unverifiedCardNamed(2L, "포스톤즈", "포스톤즈")), null));

        assertThat(merged.places()).extracting(PlaceCard::placeMentionId).containsExactly(1L);
    }

    @Test
    void oneLetterDifferenceIsNotMergedWhenOfficialPlaceExistsShortOrAmbiguous() {
        // 공식 장소가 있는 쪽은 공식 id로만 판단
        PlaceCard matched = matchedCard(1L, "포스톤주", "tour-1", 37.5, 126.9, "a");
        // 짧은 이름, 숫자 차이
        AnalysisResponse withOfficial = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(
                matched, unverifiedCardNamed(2L, "포스톤즈", "포스톤즈")), null));
        AnalysisResponse shortNames = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(
                unverifiedCardNamed(3L, "카페온", "카페온"), unverifiedCardNamed(4L, "카페인", "카페인")), null));
        AnalysisResponse digits = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(
                unverifiedCardNamed(5L, "카페 1호", "카페 1호"), unverifiedCardNamed(6L, "카페 2호", "카페 2호")), null));
        // 후보가 둘이면 애매해서 합치지 않음
        AnalysisResponse ambiguous = DuplicatePlaceCardMerger.mergeDuplicates(response(List.of(
                unverifiedCardNamed(7L, "포스톤주", "포스톤주"), unverifiedCardNamed(8L, "포스튼즈", "포스튼즈"),
                unverifiedCardNamed(9L, "포스톤즈", "포스톤즈")), null));

        assertThat(withOfficial.places()).hasSize(2);
        assertThat(shortNames.places()).hasSize(2);
        assertThat(digits.places()).hasSize(2);
        assertThat(ambiguous.places()).hasSize(3);
    }

    private PlaceCard unverifiedCardNamed(Long placeMentionId, String nameOriginal, String displayName) {
        return new PlaceCard(
                placeMentionId, nameOriginal, displayName, "shopping", "e" + placeMentionId, "high",
                MatchStatus.UNVERIFIED, null, null, null, "TEXT", List.of(), null, null, List.of(), null);
    }

    private AnalysisResponse response(List<PlaceCard> placeCards, VideoTimeline timeline) {
        return new AnalysisResponse(
                1L, AnalysisStatus.SUCCEEDED, null, false, 0L, placeCards, List.of(), null, "HYBRID", null,
                "shareId", null, false, List.of(), timeline, "ko");
    }

    private VideoTimeline.Scene scene(double startSeconds, Long placeMentionId) {
        return new VideoTimeline.Scene(
                startSeconds, startSeconds + 1, "", "", List.of(), List.of(placeMentionId), null, null);
    }

    private VideoTimeline.PlaceAppearance appearance(Long placeMentionId, double startSeconds) {
        return new VideoTimeline.PlaceAppearance(
                placeMentionId, List.of(new TimeRange(startSeconds, startSeconds + 1)), true);
    }

    private PlaceCard unverifiedCard(Long placeMentionId, String displayName, String evidence) {
        return unverifiedCardWithCandidates(placeMentionId, displayName, evidence, List.of());
    }

    private PlaceCard unverifiedCardWithCandidates(
            Long placeMentionId, String displayName, String evidence, List<MatchCandidateView> candidates) {
        return new PlaceCard(
                placeMentionId, displayName, displayName, "attraction", evidence, "high", MatchStatus.UNVERIFIED,
                null, null, null, "TEXT", candidates, null, null, List.of());
    }

    private PlaceCard matchedCard(
            Long placeMentionId, String title, String baseId, double latitude, double longitude, String evidence) {
        return new PlaceCard(
                placeMentionId, title, title, "attraction", evidence, "high", MatchStatus.MATCHED,
                officialView(title, baseId, latitude, longitude), null, null, "TEXT", List.of(), null, null,
                List.of());
    }

    private PlaceCard matchedCardWithoutBaseId(Long placeMentionId, String title, double latitude, double longitude) {
        return matchedCard(placeMentionId, title, null, latitude, longitude, "e" + placeMentionId);
    }

    private OfficialPlaceView officialView(String title, String baseId, double latitude, double longitude) {
        return new OfficialPlaceView(
                baseId, baseId, title, null, null, null, null, latitude, longitude, List.of(), List.of(), null, null);
    }
}
