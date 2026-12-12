package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Stream;
import kr.twinfang.seoulit.officialinfo.OfficialInfoService;
import kr.twinfang.seoulit.placelanguage.NameWithOriginal;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.placelanguage.ScreenLanguageText;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 목록의 장소·시설 이름을 화면 언어로: 데이터 서버 titles > 재단 이름(메모리에 있는 것만) > 저장된 번역
 * 그래도 한글이 남은 이름은 묶어서 뒤에서 번역해 저장 (이번 응답은 기다리지 않고 원문, 다음 요청부터 번역)
 */
@Component
@RequiredArgsConstructor
public class NearbyNameLocalizer {

    // 이름 묶음 번역 1회에 담는 최대 이름 수
    private static final int MAXIMUM_BACKGROUND_NAME_COUNT = 40;
    private static final String TOUR_PLACE_ID_PREFIX = "tour-";
    private static final String FACILITY_ID_PREFIX = "facility-";
    // 지하철 역 이름 묶음 칸 접두어 (번역 지시가 역 이름 규칙을 적용하는 기준, PlaceTextTranslator와 같은 값)
    private static final String STATION_ID_PREFIX = "subwayStation-";

    private final OfficialInfoService officialInfoService;
    private final PlaceTextTranslator placeTextTranslator;

    /**
     * 목록 응답 > 이름을 화면 언어로 바꾼 응답 (한국어 화면은 그대로)
     */
    NearbyResponse localize(NearbyResponse response, String language) {
        if (VisitSeoulLanguages.KOREAN.equals(language)) {
            return response;
        }
        Map<String, String> koreanNameByKey = new LinkedHashMap<>();
        Stream.of(response.restaurants(), response.events(), response.attractions(), response.programs())
                .flatMap(List::stream)
                .filter(place -> place.id() != null && ScreenLanguageText.containsHangul(place.title()))
                .forEach(place -> koreanNameByKey.put(place.id(), place.title()));
        response.facilities().stream()
                .filter(facility -> ScreenLanguageText.containsHangul(facility.name()))
                .forEach(facility -> koreanNameByKey.put(toFacilityKey(facility.name()), facility.name()));
        if (koreanNameByKey.isEmpty()) {
            return response;
        }
        Map<String, String> displayNameByKey = findDisplayNames(koreanNameByKey, response, language);
        return new NearbyResponse(
                response.facilities().stream().map(facility -> localizeFacility(facility, displayNameByKey)).toList(),
                localizePlaces(response.restaurants(), displayNameByKey),
                localizePlaces(response.events(), displayNameByKey),
                localizePlaces(response.attractions(), displayNameByKey),
                localizePlaces(response.programs(), displayNameByKey));
    }

    /**
     * 한국어 이름 목록 > 이름 > 화면 언어 표시 이름 "번역 (한국어 이름)" (없는 이름은 최대 대기 시간 안에 번역, 못 한 이름은 빠짐)
     */
    public Map<String, String> localizeNames(Collection<String> koreanNames, String language) {
        Map<String, String> displayNameByKoreanName = new HashMap<>();
        translateNamesPlain(koreanNames, language).forEach((koreanName, translatedName) ->
                displayNameByKoreanName.put(koreanName, NameWithOriginal.format(translatedName, koreanName, language)));
        return displayNameByKoreanName;
    }

    /**
     * 한국어 장소·가게 이름 목록 > 이름 > 화면 언어 이름 (원문 병기 없음, 저장된 번역 + 없는 이름은 최대 대기 시간 안에 번역)
     * 번역하지 못한 이름은 빠짐 (한국어 화면·한글 없는 이름은 대상 아님)
     */
    public Map<String, String> translateNamesPlain(Collection<String> koreanNames, String language) {
        return translateNamesWithKey(koreanNames, language, NearbyNameLocalizer::toFacilityKey);
    }

    /**
     * 지하철 역 이름 > 화면 언어 역 이름 (공식 역명 기준 번역, 번역하지 못한 역은 빠짐)
     */
    public Map<String, String> translateStationNames(Collection<String> koreanStationNames, String language) {
        return translateNamesWithKey(koreanStationNames, language, NearbyNameLocalizer::toStationKey);
    }

    /**
     * 지하철 역 이름 > 화면 언어 역 이름 (저장된 번역만, 없는 역은 뒤에서 번역해 다음 요청부터 사용: 응답을 늦추지 않음)
     */
    public Map<String, String> findStoredStationNamesOrQueue(Collection<String> koreanStationNames, String language) {
        return findStoredPlainOrQueue(koreanStationNames, language, NearbyNameLocalizer::toStationKey);
    }

    /**
     * 한국어 장소·가게 이름 > 화면 언어 이름 (원문 병기 없음, 저장된 번역만, 없는 이름은 뒤에서 번역해 다음 요청부터 사용)
     */
    public Map<String, String> findStoredNamesOrQueue(Collection<String> koreanNames, String language) {
        return findStoredPlainOrQueue(koreanNames, language, NearbyNameLocalizer::toFacilityKey);
    }

    private Map<String, String> findStoredPlainOrQueue(
            Collection<String> koreanNames, String language, Function<String, String> toKey) {
        if (VisitSeoulLanguages.KOREAN.equals(language)) {
            return Map.of();
        }
        Map<String, String> koreanNameByKey = new LinkedHashMap<>();
        koreanNames.stream().filter(ScreenLanguageText::containsHangul).distinct()
                .forEach(koreanName -> koreanNameByKey.put(toKey.apply(koreanName), koreanName));
        Map<String, String> storedNameByKey = placeTextTranslator.findStoredNames(koreanNameByKey, language);
        Map<String, String> translatedNameByKoreanName = new HashMap<>();
        Map<String, String> missingNameByKey = new LinkedHashMap<>();
        koreanNameByKey.forEach((key, koreanName) -> {
            if (storedNameByKey.containsKey(key)) {
                translatedNameByKoreanName.put(koreanName, storedNameByKey.get(key));
            } else if (missingNameByKey.size() < MAXIMUM_BACKGROUND_NAME_COUNT) {
                missingNameByKey.put(key, koreanName);
            }
        });
        placeTextTranslator.translateNamesInBackground(missingNameByKey, language);
        return translatedNameByKoreanName;
    }

    private Map<String, String> translateNamesWithKey(
            Collection<String> koreanNames, String language, Function<String, String> toKey) {
        if (VisitSeoulLanguages.KOREAN.equals(language)) {
            return Map.of();
        }
        List<String> distinctKoreanNames = koreanNames.stream()
                .filter(ScreenLanguageText::containsHangul).distinct().toList();
        Map<String, String> displayNameByKoreanName = new HashMap<>();
        for (int startIndex = 0; startIndex < distinctKoreanNames.size(); startIndex += MAXIMUM_BACKGROUND_NAME_COUNT) {
            List<String> chunk = distinctKoreanNames.subList(
                    startIndex, Math.min(startIndex + MAXIMUM_BACKGROUND_NAME_COUNT, distinctKoreanNames.size()));
            Map<String, String> koreanNameByKey = new LinkedHashMap<>();
            chunk.forEach(koreanName -> koreanNameByKey.put(toKey.apply(koreanName), koreanName));
            Map<String, String> translatedNameByKey = placeTextTranslator.translateNames(koreanNameByKey, language);
            koreanNameByKey.forEach((key, koreanName) -> {
                if (translatedNameByKey.containsKey(key)) {
                    displayNameByKoreanName.put(koreanName, translatedNameByKey.get(key));
                }
            });
        }
        return displayNameByKoreanName;
    }

    // 키 > 표시 이름: 데이터 서버·재단 이름 먼저, 저장된 번역, 없는 것은 뒤에서 번역
    private Map<String, String> findDisplayNames(
            Map<String, String> koreanNameByKey, NearbyResponse response, String language) {
        Map<String, String> displayNameByKey = new HashMap<>();
        Map<String, String> remainingNameByKey = new LinkedHashMap<>();
        Map<String, JsonNode> rawByPlaceId = new HashMap<>();
        Stream.of(response.restaurants(), response.events(), response.attractions(), response.programs())
                .flatMap(List::stream)
                .filter(place -> place.id() != null)
                .forEach(place -> rawByPlaceId.put(place.id(), place.raw()));
        koreanNameByKey.forEach((key, koreanName) -> {
            String screenLanguageName = findScreenLanguageName(key, rawByPlaceId.get(key), language);
            if (screenLanguageName != null) {
                displayNameByKey.put(key, screenLanguageName);
            } else {
                remainingNameByKey.put(key, koreanName);
            }
        });
        displayNameByKey.putAll(findStoredOrQueue(remainingNameByKey, language));
        // 번역이 아직 없는 이름은 영어 이름이 있으면 영어 (화면 언어 > 영어 > 한국어)
        remainingNameByKey.forEach((key, koreanName) -> {
            String englishName = displayNameByKey.containsKey(key) ? null : findEnglishName(rawByPlaceId.get(key));
            if (englishName != null) {
                displayNameByKey.put(key, NameWithOriginal.format(englishName, koreanName, language));
            }
        });
        return displayNameByKey;
    }

    // 데이터 서버 titles의 영어 이름 (한글 없는 것), 없으면 null
    private static String findEnglishName(JsonNode raw) {
        if (raw == null) {
            return null;
        }
        for (JsonNode titleEntry : raw.path("titles")) {
            String title = titleEntry.path("title").asText("");
            if (VisitSeoulLanguages.ENGLISH.equals(titleEntry.path("language").asText()) && !title.isBlank()
                    && !ScreenLanguageText.containsHangul(title)) {
                return title;
            }
        }
        return null;
    }

    // 데이터 서버 titles(한글 없는 화면 언어 이름) > 재단 이름 (둘 다 없으면 null)
    private String findScreenLanguageName(String key, JsonNode raw, String language) {
        if (raw != null) {
            for (JsonNode titleEntry : raw.path("titles")) {
                String title = titleEntry.path("title").asText("");
                if (language.equals(titleEntry.path("language").asText()) && !title.isBlank()
                        && !ScreenLanguageText.containsHangul(title)) {
                    return title;
                }
            }
        }
        if (key.startsWith(TOUR_PLACE_ID_PREFIX)) {
            return officialInfoService.findCachedTitle(key, language).orElse(null);
        }
        return null;
    }

    // 저장된 번역은 "번역 (한국어 이름)"으로, 저장 안 된 이름은 뒤에서 번역 시작
    private Map<String, String> findStoredOrQueue(Map<String, String> koreanNameByKey, String language) {
        Map<String, String> storedNameByKey = placeTextTranslator.findStoredNames(koreanNameByKey, language);
        Map<String, String> displayNameByKey = new HashMap<>();
        Map<String, String> missingNameByKey = new LinkedHashMap<>();
        koreanNameByKey.forEach((key, koreanName) -> {
            if (storedNameByKey.containsKey(key)) {
                displayNameByKey.put(key, NameWithOriginal.format(storedNameByKey.get(key), koreanName, language));
            } else if (missingNameByKey.size() < MAXIMUM_BACKGROUND_NAME_COUNT) {
                missingNameByKey.put(key, koreanName);
            }
        });
        placeTextTranslator.translateNamesInBackground(missingNameByKey, language);
        return displayNameByKey;
    }

    private static NearbyResponse.NearbyFacility localizeFacility(
            NearbyResponse.NearbyFacility facility, Map<String, String> displayNameByKey) {
        String displayName = displayNameByKey.get(toFacilityKey(facility.name()));
        if (displayName == null) {
            return facility;
        }
        return new NearbyResponse.NearbyFacility(
                facility.type(), facility.name(), displayName, facility.walkMinutes(), facility.distanceMeters(),
                facility.address(), facility.phone(), facility.openingHours(), facility.attributes(), facility.raw());
    }

    private static List<NearbyResponse.NearbyPlace> localizePlaces(
            List<NearbyResponse.NearbyPlace> places, Map<String, String> displayNameByKey) {
        return places.stream().map(place -> {
            String displayName = place.id() == null ? null : displayNameByKey.get(place.id());
            return displayName == null ? place : new NearbyResponse.NearbyPlace(
                    place.id(), displayName, place.address(), place.venue(), place.walkMinutes(), place.imageUrl(),
                    place.subcategory(), place.isFree(), place.source(), place.homepage(), place.startsOn(),
                    place.endsOn(), place.priceText(), place.openingHours(), place.summary(), place.raw());
        }).toList();
    }

    static String toStationKey(String koreanName) {
        return STATION_ID_PREFIX + UUID.nameUUIDFromBytes(koreanName.strip().getBytes(StandardCharsets.UTF_8));
    }

    // 시설은 ID가 없어 이름으로 키를 만듦 (같은 이름은 같은 키 > 같은 번역)
    static String toFacilityKey(String koreanName) {
        return FACILITY_ID_PREFIX + UUID.nameUUIDFromBytes(koreanName.strip().getBytes(StandardCharsets.UTF_8));
    }
}
