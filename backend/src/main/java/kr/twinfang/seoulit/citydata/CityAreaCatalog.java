package kr.twinfang.seoulit.citydata;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.common.GeoDistanceCalculator;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 도시데이터 지역 목록: citydata/city-areas.json 읽기, 가장 가까운 지역 찾기
 */
@Component
public class CityAreaCatalog {

    private static final String CITY_AREAS_RESOURCE_PATH = "citydata/city-areas.json";

    private final List<CityArea> cityAreas;

    public CityAreaCatalog(ObjectMapper objectMapper) {
        try (InputStream inputStream = new ClassPathResource(CITY_AREAS_RESOURCE_PATH).getInputStream()) {
            this.cityAreas = List.copyOf(objectMapper.readValue(inputStream, new TypeReference<List<CityArea>>() {}));
        } catch (IOException exception) {
            throw new UncheckedIOException("Failed to read " + CITY_AREAS_RESOURCE_PATH, exception);
        }
    }

    public List<CityArea> findAll() {
        return cityAreas;
    }

    /**
     * 좌표 > 가장 가까운 지역 (목록이 비었으면 빈 값)
     */
    public Optional<NearestCityArea> findNearestArea(double latitude, double longitude) {
        return cityAreas.stream()
                .map(cityArea -> new NearestCityArea(
                        cityArea,
                        (int) Math.round(GeoDistanceCalculator.calculateDistanceMeters(
                                latitude, longitude, cityArea.latitude(), cityArea.longitude()))))
                .min(Comparator.comparingInt(NearestCityArea::distanceMeters));
    }
}
