package kr.twinfang.seoulit.common;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * 동네 이름 > 한국어 이름 (관리자 화면 표시용 단일 원본, 저장된 값은 바꾸지 않음)
 * 우선순위 3단계: 분석 때 저장한 한국어 이름 > 낱말 표 > 원래 값 그대로
 */
public final class NeighborhoodKoreanNames {

    // 낱말 표의 한국어 이름 뒤에 붙이는 행정 구역 접미사 (비교용 이름에서 뗌)
    private static final String ADMINISTRATIVE_SUFFIX_PATTERN = "(dong|gu)$";

    // 비교용 이름(소문자, 공백·하이픈 없음, 영문 -dong/-gu 뗌) > 한국어 이름
    private static final Map<String, String> KOREAN_NAME_BY_KEY = createKoreanNameByKey();

    private NeighborhoodKoreanNames() {
    }

    /**
     * 표시용 동네 이름: 저장된 한국어 이름이 있으면 그것, 없으면 낱말 표, 표에도 없으면 원래 값 (비어 있으면 null)
     */
    public static String toDisplayName(String areaHint, String storedKoreanName) {
        if (storedKoreanName != null && !storedKoreanName.isBlank()) {
            return storedKoreanName.strip();
        }
        if (areaHint == null || areaHint.isBlank()) {
            return null;
        }
        String trimmedName = areaHint.strip();
        String key = toKey(trimmedName);
        String koreanName = KOREAN_NAME_BY_KEY.get(key);
        if (koreanName == null) {
            koreanName = KOREAN_NAME_BY_KEY.get(key.replaceAll(ADMINISTRATIVE_SUFFIX_PATTERN, ""));
        }
        return koreanName == null ? trimmedName : koreanName;
    }

    private static String toKey(String name) {
        return name.toLowerCase(Locale.ROOT).replaceAll("[\\s-]+", "");
    }

    private static Map<String, String> createKoreanNameByKey() {
        Map<String, String> koreanNameByKey = new HashMap<>();
        put(koreanNameByKey, "익선동", "ikseon");
        put(koreanNameByKey, "성수동", "seongsu");
        put(koreanNameByKey, "명동", "myeongdong");
        put(koreanNameByKey, "안국", "anguk");
        put(koreanNameByKey, "홍대", "hongdae", "hongik");
        put(koreanNameByKey, "이태원", "itaewon");
        put(koreanNameByKey, "해방촌", "haebangchon");
        put(koreanNameByKey, "경리단길", "gyeongnidan");
        put(koreanNameByKey, "강남", "gangnam");
        put(koreanNameByKey, "종로", "jongno");
        put(koreanNameByKey, "인사동", "insadong");
        put(koreanNameByKey, "삼청동", "samcheong");
        put(koreanNameByKey, "북촌", "bukchon");
        put(koreanNameByKey, "서촌", "seochon");
        put(koreanNameByKey, "연남동", "yeonnam");
        put(koreanNameByKey, "망원동", "mangwon");
        put(koreanNameByKey, "합정", "hapjeong");
        put(koreanNameByKey, "신촌", "sinchon");
        put(koreanNameByKey, "이대", "ewha");
        put(koreanNameByKey, "한남동", "hannam");
        put(koreanNameByKey, "을지로", "euljiro");
        put(koreanNameByKey, "동대문", "dongdaemun");
        put(koreanNameByKey, "남대문", "namdaemun");
        put(koreanNameByKey, "여의도", "yeouido");
        put(koreanNameByKey, "영등포", "yeongdeungpo");
        put(koreanNameByKey, "잠실", "jamsil", "chamsil");
        put(koreanNameByKey, "압구정", "apgujeong");
        put(koreanNameByKey, "청담동", "cheongdam");
        put(koreanNameByKey, "신사동", "sinsa");
        put(koreanNameByKey, "가로수길", "garosugil");
        put(koreanNameByKey, "건대", "konkuk", "kondae");
        put(koreanNameByKey, "광화문", "gwanghwamun");
        put(koreanNameByKey, "서울로", "seoullo");
        put(koreanNameByKey, "남산", "namsan");
        put(koreanNameByKey, "반포", "banpo");
        put(koreanNameByKey, "송파", "songpa");
        put(koreanNameByKey, "석촌", "seokchon");
        put(koreanNameByKey, "용산", "yongsan");
        put(koreanNameByKey, "대학로", "daehakro", "daehangno");
        put(koreanNameByKey, "경복궁", "gyeongbokgung");
        put(koreanNameByKey, "서울숲", "seoulforest");
        put(koreanNameByKey, "뚝섬", "ttukseom");
        put(koreanNameByKey, "중구", "jung", "junggu");
        put(koreanNameByKey, "마포", "mapo");
        put(koreanNameByKey, "서대문", "seodaemun");
        put(koreanNameByKey, "성북", "seongbuk");
        // 서울 자치구 중 위에 없는 것
        put(koreanNameByKey, "강동", "gangdong");
        put(koreanNameByKey, "강북", "gangbuk");
        put(koreanNameByKey, "강서", "gangseo");
        put(koreanNameByKey, "관악", "gwanak");
        put(koreanNameByKey, "광진", "gwangjin");
        put(koreanNameByKey, "구로", "guro");
        put(koreanNameByKey, "금천", "geumcheon");
        put(koreanNameByKey, "노원", "nowon");
        put(koreanNameByKey, "도봉", "dobong");
        put(koreanNameByKey, "동작", "dongjak");
        put(koreanNameByKey, "서초", "seocho");
        put(koreanNameByKey, "성동", "seongdong");
        put(koreanNameByKey, "양천", "yangcheon");
        put(koreanNameByKey, "은평", "eunpyeong");
        put(koreanNameByKey, "중랑", "jungnang");
        // 운영 DB에서 확인된 값 (분석 때 저장한 한국어 이름과 대조)
        put(koreanNameByKey, "삼성", "samseong");
        put(koreanNameByKey, "상수", "sangsu");
        put(koreanNameByKey, "서교", "seogyo");
        put(koreanNameByKey, "사직", "sajik");
        put(koreanNameByKey, "홍제", "hongje");
        put(koreanNameByKey, "용마산", "yongmasan");
        put(koreanNameByKey, "김포공항", "gimpoairport");
        put(koreanNameByKey, "김포", "gimpo");
        put(koreanNameByKey, "와룡동", "waryong");
        put(koreanNameByKey, "가양", "gayang");
        put(koreanNameByKey, "경동", "gyeongdong");
        put(koreanNameByKey, "정동", "jeong", "jeongdong");
        put(koreanNameByKey, "청운", "cheongun");
        put(koreanNameByKey, "서울역", "seoulstation");
        put(koreanNameByKey, "문래", "mullae");
        put(koreanNameByKey, "마곡", "magok");
        put(koreanNameByKey, "광장", "gwangjang");
        put(koreanNameByKey, "광장시장", "gwangjangmarket");
        put(koreanNameByKey, "종각", "jonggak");
        put(koreanNameByKey, "아현", "ahyeon");
        put(koreanNameByKey, "노량진", "noryangjin");
        put(koreanNameByKey, "소공", "sogong");
        put(koreanNameByKey, "휘경", "hwigyeong");
        put(koreanNameByKey, "옥인", "ogin");
        put(koreanNameByKey, "한강로", "hangangno");
        put(koreanNameByKey, "세종로", "sejongno", "sejongro");
        put(koreanNameByKey, "양화", "yanghwa");
        put(koreanNameByKey, "대전", "daejeon");
        put(koreanNameByKey, "운서", "unseo");
        put(koreanNameByKey, "녹사평", "noksapyeong");
        return Map.copyOf(koreanNameByKey);
    }

    private static void put(Map<String, String> koreanNameByKey, String koreanName, String... keys) {
        for (String key : keys) {
            koreanNameByKey.put(key, koreanName);
        }
    }
}
