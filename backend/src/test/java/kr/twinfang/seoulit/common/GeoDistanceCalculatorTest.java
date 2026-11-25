package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

class GeoDistanceCalculatorTest {

    @Test
    void returnsZeroForSamePoint() {
        assertThat(GeoDistanceCalculator.calculateDistanceMeters(37.5796, 126.9770, 37.5796, 126.9770)).isZero();
    }

    @Test
    void calculatesDistanceBetweenGyeongbokgungAndSeoulTower() {
        // 경복궁 > 남산서울타워: 직선 약 3.3km
        double distanceMeters = GeoDistanceCalculator.calculateDistanceMeters(37.5796, 126.9770, 37.5512, 126.9882);

        assertThat(distanceMeters).isCloseTo(3300, within(150.0));
    }

    @Test
    void calculatesOneDegreeOfLatitude() {
        assertThat(GeoDistanceCalculator.calculateDistanceMeters(37.0, 127.0, 38.0, 127.0))
                .isCloseTo(111_195, within(100.0));
    }

    @Test
    void isSymmetric() {
        double forwardMeters = GeoDistanceCalculator.calculateDistanceMeters(37.57, 126.99, 37.51, 127.10);
        double backwardMeters = GeoDistanceCalculator.calculateDistanceMeters(37.51, 127.10, 37.57, 126.99);

        assertThat(forwardMeters).isCloseTo(backwardMeters, within(0.001));
    }
}
