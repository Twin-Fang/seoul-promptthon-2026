package kr.twinfang.seoulit.analysis;

import java.util.Objects;
import java.util.stream.Stream;

/**
 * 집계 키 생성: 대조 성공 official:{base_id}, 실패 name:{소문자·공백·기호 제거한 이름}
 */
public final class PlaceKeyBuilder {

    public static final String OFFICIAL_KEY_PREFIX = "official:";
    public static final String NAME_KEY_PREFIX = "name:";

    private PlaceKeyBuilder() {
    }

    public static String buildOfficialKey(String baseId) {
        return OFFICIAL_KEY_PREFIX + baseId;
    }

    /**
     * 이름 후보 중 값이 있는 첫 이름으로 키 생성 (영어 이름 우선: 언어가 달라도 같은 키로 모이게)
     */
    public static String buildNameKey(String... nameCandidates) {
        String normalizedName = Stream.of(nameCandidates)
                .filter(Objects::nonNull)
                .map(PlaceKeyBuilder::normalizeName)
                .filter(name -> !name.isEmpty())
                .findFirst()
                .orElse("unknown");
        return NAME_KEY_PREFIX + normalizedName;
    }

    public static boolean isOfficialKey(String placeKey) {
        return placeKey != null && placeKey.startsWith(OFFICIAL_KEY_PREFIX);
    }

    /**
     * 이름 정리: 소문자, 글자·숫자만 (null이면 빈 문자열)
     */
    public static String normalizeName(String name) {
        return name == null ? "" : name.toLowerCase().replaceAll("[^\\p{L}\\p{N}]", "");
    }
}
