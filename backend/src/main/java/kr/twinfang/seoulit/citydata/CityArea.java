package kr.twinfang.seoulit.citydata;

/**
 * 도시데이터 지역 1곳: 공식 지역명과 중심 좌표(수기 근사값)
 */
public record CityArea(String areaName, double latitude, double longitude) {
}
