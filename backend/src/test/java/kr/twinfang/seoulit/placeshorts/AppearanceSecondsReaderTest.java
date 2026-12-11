package kr.twinfang.seoulit.placeshorts;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class AppearanceSecondsReaderTest {

    private final AppearanceSecondsReader reader = new AppearanceSecondsReader(new ObjectMapper());

    // 같은 장소의 등장 구간 중 가장 이른 시작 초 (소수점 버림)
    @Test
    void readsEarliestStartSecondsOfRequestedPlace() {
        String responseJson = """
                {"timeline":{"places":[
                  {"placeMentionId":1,"appearances":[{"startSeconds":30.9,"endSeconds":40},{"startSeconds":12.5,"endSeconds":20}]},
                  {"placeMentionId":2,"appearances":[{"startSeconds":3,"endSeconds":8}]}]}}
                """;

        assertThat(reader.readFirstAppearanceSeconds(responseJson, 1L)).hasValue(12);
    }

    @Test
    void returnsEmptyWhenTimelineOrAppearanceIsMissing() {
        assertThat(reader.readFirstAppearanceSeconds("{\"places\":[]}", 1L)).isEmpty();
        assertThat(reader.readFirstAppearanceSeconds(
                "{\"timeline\":{\"places\":[{\"placeMentionId\":1,\"appearances\":[]}]}}", 1L)).isEmpty();
        assertThat(reader.readFirstAppearanceSeconds(
                "{\"timeline\":{\"places\":[{\"placeMentionId\":2,\"appearances\":[{\"startSeconds\":5}]}]}}", 1L))
                .isEmpty();
    }

    @Test
    void returnsEmptyForBrokenJson() {
        assertThat(reader.readFirstAppearanceSeconds("not json", 1L)).isEmpty();
    }
}
