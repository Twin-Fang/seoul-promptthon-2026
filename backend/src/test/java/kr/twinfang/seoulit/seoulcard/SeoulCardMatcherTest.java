package kr.twinfang.seoulit.seoulcard;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.Optional;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

class SeoulCardMatcherTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void picksExactTitleOverLongerTitles() throws JsonProcessingException {
        JsonNode searchResult = searchResultWithTitles("경복궁 건청궁", "경복궁");

        Optional<JsonNode> match = SeoulCardMatcher.pickMatch(searchResult, "경복궁");

        assertThat(match).isPresent();
        assertThat(match.get().path("title").asText()).isEqualTo("경복궁");
    }

    @Test
    void picksShortestTitleContainingNameWhenNoExactTitle() throws JsonProcessingException {
        JsonNode searchResult = searchResultWithTitles(
                "[서울시] 2026 서울라이트 광화문 [윤슬 : 시간의 수면]", "2026 서울라이트 광화문");

        Optional<JsonNode> match = SeoulCardMatcher.pickMatch(searchResult, "서울라이트 광화문");

        assertThat(match).isPresent();
        assertThat(match.get().path("title").asText()).isEqualTo("2026 서울라이트 광화문");
    }

    @Test
    void ignoresUnrelatedResults() throws JsonProcessingException {
        JsonNode searchResult = searchResultWithTitles("서울, 소원을 남겨봐 [Seoul XR Festival]", "서울달(SEOULDAL)");

        Optional<JsonNode> match = SeoulCardMatcher.pickMatch(searchResult, "서울달");

        assertThat(match).isPresent();
        assertThat(match.get().path("title").asText()).isEqualTo("서울달(SEOULDAL)");
        assertThat(SeoulCardMatcher.pickMatch(searchResultWithTitles("서울, 소원을 남겨봐", "다른 행사"), "서울달")).isEmpty();
    }

    @Test
    void matchesIgnoringSpacesAndCase() throws JsonProcessingException {
        assertThat(SeoulCardMatcher.pickMatch(searchResultWithTitles("서울 달"), "서울달")).isPresent();
        assertThat(SeoulCardMatcher.pickMatch(searchResultWithTitles("N Seoul Tower"), "n seoul tower")).isPresent();
    }

    @Test
    void convertsItemToCardWithDisplayNameAndSecureImage() throws JsonProcessingException {
        JsonNode item = objectMapper.readTree("""
                {"title":"2026 서울빛초롱축제","venue":"청계천 일대",
                 "period":{"startsOn":"2026-12-11","endsOn":"2027-01-31"},
                 "imageUrl":"http://culture.seoul.go.kr/a.jpg","summary":null,
                 "homepage":"https://culture.seoul.go.kr/event/1"}""");

        SeoulCard card = SeoulCardMatcher.toCard(item, SeoulCardType.EVENT, "서울빛초롱축제");

        assertThat(card).isEqualTo(new SeoulCard(
                SeoulCardType.EVENT, "서울빛초롱축제", "2026-12-11", "2027-01-31", "청계천 일대", null,
                "https://culture.seoul.go.kr/a.jpg", "https://culture.seoul.go.kr/event/1"));
    }

    @Test
    void convertsAttractionWithoutPeriod() throws JsonProcessingException {
        JsonNode item = objectMapper.readTree("""
                {"title":"경복궁","address":"서울 종로구 사직로 161","summary":"조선의 법궁"}""");

        SeoulCard card = SeoulCardMatcher.toCard(item, SeoulCardType.ATTRACTION, "경복궁");

        assertThat(card).isEqualTo(new SeoulCard(
                SeoulCardType.ATTRACTION, "경복궁", null, null, "서울 종로구 사직로 161", "조선의 법궁", null, null));
    }

    @Test
    void keepsOnlyHttpWebsiteUrl() throws JsonProcessingException {
        JsonNode unsafeItem = objectMapper.readTree("""
                {"title":"행사","homepage":"javascript:alert(1)"}""");
        JsonNode plainItem = objectMapper.readTree("""
                {"title":"행사","url":"http://example.org/e"}""");

        assertThat(SeoulCardMatcher.toCard(unsafeItem, SeoulCardType.EVENT, "행사").websiteUrl()).isNull();
        assertThat(SeoulCardMatcher.toCard(plainItem, SeoulCardType.EVENT, "행사").websiteUrl())
                .isEqualTo("http://example.org/e");
    }

    private JsonNode searchResultWithTitles(String... titles) throws JsonProcessingException {
        String items = Arrays.stream(titles)
                .map(title -> "{\"title\":\"" + title + "\"}")
                .collect(Collectors.joining(","));
        return objectMapper.readTree("{\"items\":[" + items + "]}");
    }
}
