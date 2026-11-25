package kr.twinfang.seoulit.citydata;

/**
 * 좌표에서 가장 가까운 지역과 그 거리
 */
public record NearestCityArea(CityArea cityArea, int distanceMeters) {
}
