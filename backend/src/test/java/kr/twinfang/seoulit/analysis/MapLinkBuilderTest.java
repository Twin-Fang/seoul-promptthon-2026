package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import kr.twinfang.seoulit.analysis.MapLinkBuilder.Coordinate;
import kr.twinfang.seoulit.analysis.MapLinkBuilder.MapLinks;
import org.junit.jupiter.api.Test;

class MapLinkBuilderTest {

    @Test
    void buildsThreeLinksWithEncodedTitles() {
        MapLinks mapLinks = MapLinkBuilder.buildPlaceLinks("익선동 한옥거리", "Ikseon-dong Hanok Village", 37.5742, 126.9895);

        assertThat(mapLinks.googleMaps()).isEqualTo("https://www.google.com/maps/search/?api=1&query=37.5742,126.9895");
        assertThat(mapLinks.naverMap()).isEqualTo(
                "https://map.naver.com/p/search/%EC%9D%B5%EC%84%A0%EB%8F%99%20%ED%95%9C%EC%98%A5%EA%B1%B0%EB%A6%AC");
        assertThat(mapLinks.kakaoMap())
                .isEqualTo("https://map.kakao.com/link/map/Ikseon-dong%20Hanok%20Village,37.5742,126.9895");
    }

    @Test
    void encodesReservedCharactersAndFallsBackWhenKoreanTitleIsMissing() {
        MapLinks mapLinks = MapLinkBuilder.buildPlaceLinks(null, "Cafe A/B, Seoul & Co?", 37.5, 127.0);

        assertThat(mapLinks.naverMap()).isEqualTo("https://map.naver.com/p/search/Cafe%20A%2FB%2C%20Seoul%20%26%20Co%3F");
        assertThat(mapLinks.kakaoMap()).isEqualTo("https://map.kakao.com/link/map/Cafe%20A%2FB%20%20Seoul%20%26%20Co%3F,37.5,127.0");
    }

    @Test
    void returnsNullWithoutCoordinatesOrTitle() {
        assertThat(MapLinkBuilder.buildPlaceLinks("경복궁", "Gyeongbokgung", null, 126.9)).isNull();
        assertThat(MapLinkBuilder.buildPlaceLinks(null, " ", 37.5, 126.9)).isNull();
    }

    @Test
    void buildsTransitDirectionsWithWaypointsInVisitOrder() {
        String directionsUrl = MapLinkBuilder.buildDirectionsUrl(List.of(
                new Coordinate(37.57, 126.99), new Coordinate(37.58, 126.98), new Coordinate(37.56, 127.0),
                new Coordinate(37.55, 127.01)));

        assertThat(directionsUrl).isEqualTo("https://www.google.com/maps/dir/?api=1&origin=37.57%2C126.99"
                + "&destination=37.55%2C127.01&waypoints=37.58%2C126.98%7C37.56%2C127.0&travelmode=transit");
    }

    @Test
    void omitsWaypointsForTwoStopsAndReturnsNullForOne() {
        assertThat(MapLinkBuilder.buildDirectionsUrl(List.of(new Coordinate(37.57, 126.99), new Coordinate(37.55, 127.01))))
                .isEqualTo("https://www.google.com/maps/dir/?api=1&origin=37.57%2C126.99&destination=37.55%2C127.01"
                        + "&travelmode=transit");
        assertThat(MapLinkBuilder.buildDirectionsUrl(List.of(new Coordinate(37.57, 126.99)))).isNull();
    }

    @Test
    void generatesUrlSafeUniqueShareIds() {
        Set<String> shareIds = new HashSet<>();
        for (int generationCount = 0; generationCount < 5000; generationCount++) {
            String shareId = ShareIdGenerator.generateShareId();
            assertThat(shareId).hasSize(ShareIdGenerator.SHARE_ID_LENGTH).matches("[A-Za-z0-9_-]+");
            assertThat(ShareIdGenerator.isValidShareId(shareId)).isTrue();
            shareIds.add(shareId);
        }
        assertThat(shareIds).hasSize(5000);
        assertThat(ShareIdGenerator.isValidShareId("12")).isFalse();
        assertThat(ShareIdGenerator.isValidShareId("../../etc/passwd!")).isFalse();
        assertThat(ShareIdGenerator.isValidShareId(null)).isFalse();
    }
}
