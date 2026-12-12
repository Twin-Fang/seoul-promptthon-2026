package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import kr.twinfang.seoulit.analysis.SameStoreNameMatcher.Match;
import org.junit.jupiter.api.Test;

// 같은 가게 이름 판정 (#406): 체인 앞부분 일치는 SAME_CHAIN, 그 밖의 기존 판정은 그대로
class SameStoreNameMatcherTest {

    @Test
    void marksBrandOnlyNameAndLongerBranchNameAsSameChain() {
        assertThat(SameStoreNameMatcher.match("Olive Young", "Olive Young Central Myeongdong")).isEqualTo(Match.SAME_CHAIN);
        assertThat(SameStoreNameMatcher.match("올리브영", "올리브영 명동 센트럴")).isEqualTo(Match.SAME_CHAIN);
        assertThat(SameStoreNameMatcher.match("Olive Young Central Myeongdong", "Olive Young Central Myeongdong Town"))
                .isEqualTo(Match.SAME_CHAIN);
    }

    @Test
    void doesNotMarkDifferentBrandsOrTooShortNames() {
        assertThat(SameStoreNameMatcher.match("Olive Young", "Daiso Myeongdong")).isEqualTo(Match.NONE);
        assertThat(SameStoreNameMatcher.match("Olive Young", "Olive Yang Central")).isEqualTo(Match.NONE);
        assertThat(SameStoreNameMatcher.match("GS", "GS 25 Myeongdong")).isEqualTo(Match.NONE);
    }

    @Test
    void keepsExistingSameNameAndBranchJudgement() {
        assertThat(SameStoreNameMatcher.match("チャカン靴(CHAAKAN) ソウル明洞店", "チャカン靴 ソウル明洞店")).isEqualTo(Match.SAME_NAME);
        assertThat(SameStoreNameMatcher.match("musinsa standard 明洞中央店", "musinsa standard"))
                .isEqualTo(Match.GENERIC_AND_BRANCH);
    }

    @Test
    void marksOnlyCommercialCategoriesAsChainStore() {
        assertThat(SameStoreNameMatcher.isChainStoreCategory("shopping")).isTrue();
        assertThat(SameStoreNameMatcher.isChainStoreCategory("restaurant")).isTrue();
        assertThat(SameStoreNameMatcher.isChainStoreCategory("attraction")).isFalse();
        assertThat(SameStoreNameMatcher.isChainStoreCategory(null)).isFalse();
    }

    // 한 글자 차이 (#457): 긴 이름의 철자 흔들림만 같은 가게로 봄
    @Test
    void marksLongNamesDifferingByOneLetterAsSimilarSpelling() {
        assertThat(SameStoreNameMatcher.match("포스톤주", "포스톤즈")).isEqualTo(Match.SIMILAR_SPELLING);
        assertThat(SameStoreNameMatcher.match("Poston Joo", "Poston Jou")).isEqualTo(Match.SIMILAR_SPELLING);
    }

    @Test
    void doesNotMarkShortNamesDigitsOrBranchNamesAsSimilarSpelling() {
        // 3글자 이하는 우연 일치
        assertThat(SameStoreNameMatcher.match("카페온", "카페인")).isEqualTo(Match.NONE);
        // 숫자 차이는 다른 가게
        assertThat(SameStoreNameMatcher.match("카페 1호", "카페 2호")).isEqualTo(Match.NONE);
        assertThat(SameStoreNameMatcher.match("망원동 포차1", "망원동 포차2")).isEqualTo(Match.NONE);
        // 지점명이 붙은 이름끼리는 다른 지점
        assertThat(SameStoreNameMatcher.match("스타벅스 성수점", "스타벅스 성동점")).isEqualTo(Match.NONE);
        // 두 글자 이상 다름
        assertThat(SameStoreNameMatcher.match("포스톤주", "포스튼즈")).isEqualTo(Match.NONE);
        // 길이가 다름
        assertThat(SameStoreNameMatcher.match("포스톤주", "포스톤주스")).isEqualTo(Match.NONE);
    }
}
