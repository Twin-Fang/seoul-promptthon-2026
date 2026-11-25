package kr.twinfang.seoulit.common;

/**
 * 두 좌표 사이 거리 계산 (하버사인, 미터)
 */
public final class GeoDistanceCalculator {

    private static final double EARTH_RADIUS_METERS = 6_371_000.0;

    private GeoDistanceCalculator() {
    }

    public static double calculateDistanceMeters(
            double startLatitude, double startLongitude, double endLatitude, double endLongitude) {
        double latitudeDeltaRadians = Math.toRadians(endLatitude - startLatitude);
        double longitudeDeltaRadians = Math.toRadians(endLongitude - startLongitude);
        double haversine = Math.pow(Math.sin(latitudeDeltaRadians / 2), 2)
                + Math.cos(Math.toRadians(startLatitude))
                        * Math.cos(Math.toRadians(endLatitude))
                        * Math.pow(Math.sin(longitudeDeltaRadians / 2), 2);
        return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine));
    }
}
