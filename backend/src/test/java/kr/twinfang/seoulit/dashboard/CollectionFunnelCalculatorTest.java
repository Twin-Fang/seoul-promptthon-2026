package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Set;
import kr.twinfang.seoulit.dashboard.CollectionFunnelCalculator.FunnelMention;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.CollectionFunnel;
import org.junit.jupiter.api.Test;

class CollectionFunnelCalculatorTest {

    @Test
    void countsCollectedVideosAndDistinctPlaces() {
        Set<String> collectedVideoKeys = Set.of("video-1", "video-2", "video-3");
        List<FunnelMention> mentions = List.of(
                new FunnelMention("video-1", "official:000072", true),
                new FunnelMention("video-1", "name:saltbread", false),
                // 같은 장소가 다른 영상에도 나옴 > 장소 수는 1
                new FunnelMention("video-2", "official:000072", true),
                // 수집 영상이 아닌 것(샘플·여행자 제출)은 제외
                new FunnelMention("sample-01", "official:000286", true));

        CollectionFunnel collectionFunnel = CollectionFunnelCalculator.calculate(collectedVideoKeys, mentions);

        assertThat(collectionFunnel).isEqualTo(new CollectionFunnel(3, 2, 2, 1));
    }

    @Test
    void returnsZerosWhenNothingWasCollected() {
        assertThat(CollectionFunnelCalculator.calculate(Set.of(), List.of()))
                .isEqualTo(new CollectionFunnel(0, 0, 0, 0));
    }
}
