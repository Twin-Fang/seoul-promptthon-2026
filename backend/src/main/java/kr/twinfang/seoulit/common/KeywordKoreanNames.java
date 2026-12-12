package kr.twinfang.seoulit.common;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * 주제·음식 이름 > 한국어 이름 하나 (같은 뜻의 영어·한국어 표기를 집계 때 합치기 위함, 저장된 값은 바꾸지 않음)
 * 정해진 낱말 표만 사용: 대소문자·공백 무시, 표에 없는 낱말은 소문자·앞뒤 공백 정리만 하고 그대로 (주제·음식 한국어 표시의 단일 원본)
 */
public final class KeywordKoreanNames {

    // 낱말(소문자, 공백 없음) > 한국어 이름
    private static final Map<String, String> KOREAN_NAME_BY_KEYWORD = createKoreanNameByKeyword();

    private KeywordKoreanNames() {
    }

    /**
     * 이름 1개 > 집계에 쓸 이름 (표에 있으면 한국어 이름, 없으면 소문자·앞뒤 공백 정리한 원문)
     */
    public static String toAggregationName(String name) {
        String cleanedName = name.strip().toLowerCase(Locale.ROOT);
        return KOREAN_NAME_BY_KEYWORD.getOrDefault(removeWhitespace(cleanedName), cleanedName);
    }

    private static String removeWhitespace(String text) {
        return text.replaceAll("\\s+", "");
    }

    private static Map<String, String> createKoreanNameByKeyword() {
        Map<String, String> koreanNameByKeyword = new LinkedHashMap<>();
        // 한국어 이름 > 같은 뜻의 낱말들 (한국어 이름 자신 포함)
        putSynonyms(koreanNameByKeyword, "카페 투어", "cafe", "cafes", "cafe hopping", "cafe tour", "카페투어");
        putSynonyms(koreanNameByKeyword, "음식", "food", "foods", "음식");
        putSynonyms(koreanNameByKeyword, "쇼핑", "shopping", "쇼핑");
        putSynonyms(koreanNameByKeyword, "궁궐", "palace", "palaces", "궁궐");
        putSynonyms(koreanNameByKeyword, "길거리 음식", "street food", "streetfood", "길거리음식");
        putSynonyms(koreanNameByKeyword, "야경", "night view", "nightview", "야경");
        putSynonyms(koreanNameByKeyword, "전통시장", "traditional market", "전통시장");
        putSynonyms(koreanNameByKeyword, "한옥", "hanok", "한옥");
        putSynonyms(koreanNameByKeyword, "K-팝", "k-pop", "kpop", "k팝", "케이팝");
        putSynonyms(koreanNameByKeyword, "에그타르트", "egg tart", "에그타르트");
        putSynonyms(koreanNameByKeyword, "빈대떡", "bindaetteok", "빈대떡");
        putSynonyms(koreanNameByKeyword, "떡볶이", "tteokbokki", "떡볶이");
        putSynonyms(koreanNameByKeyword, "호떡", "hotteok", "호떡");
        putSynonyms(koreanNameByKeyword, "김밥", "gimbap", "kimbap", "김밥");
        putSynonyms(koreanNameByKeyword, "마약김밥", "mayak gimbap", "마약김밥");
        putSynonyms(koreanNameByKeyword, "소금빵", "salt bread", "소금빵");
        putSynonyms(koreanNameByKeyword, "김치", "kimchi", "김치");
        putSynonyms(koreanNameByKeyword, "비빔밥", "bibimbap", "비빔밥");
        putSynonyms(koreanNameByKeyword, "치킨", "fried chicken", "치킨");
        putSynonyms(koreanNameByKeyword, "라면", "ramyeon", "ramen", "라면");
        // 주제: 여행 방식·장소 유형
        putSynonyms(koreanNameByKeyword, "카페 투어", "cafe culture", "specialty coffee", "dessert cafe", "bakery cafe");
        putSynonyms(koreanNameByKeyword, "관광", "sightseeing", "city sightseeing", "seoul sightseeing", "tourist spots", "travel spots", "seoul highlights", "top 5 spots", "hot places", "city landmarks");
        putSynonyms(koreanNameByKeyword, "시장", "market", "market visit", "market visits", "local markets");
        putSynonyms(koreanNameByKeyword, "시장 음식", "market food");
        putSynonyms(koreanNameByKeyword, "한식", "korean food", "seoul food", "seoul gourmet", "korean food tour", "chinese food");
        putSynonyms(koreanNameByKeyword, "혼자 여행", "solo travel");
        putSynonyms(koreanNameByKeyword, "당일치기 여행", "day trip", "short trip", "short trip itinerary", "half-day route");
        putSynonyms(koreanNameByKeyword, "여행 일정", "seoul itinerary", "itinerary", "korea trip", "seoul travel", "city travel", "city trip", "student trip", "girls trip");
        putSynonyms(koreanNameByKeyword, "알뜰 여행", "budget tips", "budget travel", "free attractions", "free date course");
        putSynonyms(koreanNameByKeyword, "한옥마을", "hanok village", "traditional village", "hanok alley");
        putSynonyms(koreanNameByKeyword, "한옥 도서관", "hanok library");
        putSynonyms(koreanNameByKeyword, "한옥", "hanok experience");
        putSynonyms(koreanNameByKeyword, "한복 체험", "hanbok experience");
        putSynonyms(koreanNameByKeyword, "베이글", "bagel", "bagels");
        putSynonyms(koreanNameByKeyword, "디저트", "dessert", "desserts");
        putSynonyms(koreanNameByKeyword, "베이커리", "bakery");
        putSynonyms(koreanNameByKeyword, "박물관", "museum");
        putSynonyms(koreanNameByKeyword, "서울숲", "seoul forest");
        putSynonyms(koreanNameByKeyword, "수족관", "aquarium");
        putSynonyms(koreanNameByKeyword, "뷰티 시술", "beauty treatment");
        putSynonyms(koreanNameByKeyword, "K-뷰티 쇼핑", "k-beauty shopping", "cosmetics");
        putSynonyms(koreanNameByKeyword, "크리스마스", "christmas", "christmas lights", "holiday decorations");
        putSynonyms(koreanNameByKeyword, "바비큐", "korean bbq");
        putSynonyms(koreanNameByKeyword, "전망대", "observation deck", "observatory", "namsan tower");
        putSynonyms(koreanNameByKeyword, "팝업스토어", "pop-up stores", "pop-up", "new openings");
        putSynonyms(koreanNameByKeyword, "산책", "street walk", "city walk", "walking course", "walking tour", "riverside walk", "history walk");
        putSynonyms(koreanNameByKeyword, "쇼핑몰", "shopping mall");
        putSynonyms(koreanNameByKeyword, "쇼핑", "shopping street", "sneaker shopping", "vintage shopping", "myeongdong shopping");
        putSynonyms(koreanNameByKeyword, "건축", "architecture");
        putSynonyms(koreanNameByKeyword, "예술 공간", "art space");
        putSynonyms(koreanNameByKeyword, "서점", "bookstore");
        putSynonyms(koreanNameByKeyword, "도서관", "library", "library visit");
        putSynonyms(koreanNameByKeyword, "식물원", "botanical garden");
        putSynonyms(koreanNameByKeyword, "아침 식사", "breakfast");
        putSynonyms(koreanNameByKeyword, "점심", "lunch");
        putSynonyms(koreanNameByKeyword, "다리", "bridges");
        putSynonyms(koreanNameByKeyword, "데이트 코스", "date course");
        putSynonyms(koreanNameByKeyword, "촬영지", "filming locations", "k-drama locations");
        putSynonyms(koreanNameByKeyword, "맛집 탐방", "foodie", "food tour", "food trip", "myeongdong dining", "luxury dining");
        putSynonyms(koreanNameByKeyword, "한양도성길", "fortress wall trail");
        putSynonyms(koreanNameByKeyword, "치킨", "fried chicken");
        putSynonyms(koreanNameByKeyword, "젤라또", "gelato");
        putSynonyms(koreanNameByKeyword, "한강공원", "hangang park");
        putSynonyms(koreanNameByKeyword, "숨은 명소", "hidden gems", "off the beaten path", "local neighborhood", "neighborhood guide", "neighborhood hopping", "trendy districts");
        putSynonyms(koreanNameByKeyword, "등산", "hiking", "hiking trail");
        putSynonyms(koreanNameByKeyword, "근대 산업 유산", "industrial heritage");
        putSynonyms(koreanNameByKeyword, "동네 역사", "neighborhood history");
        putSynonyms(koreanNameByKeyword, "한국어", "korean language");
        putSynonyms(koreanNameByKeyword, "빛 쇼", "light show");
        putSynonyms(koreanNameByKeyword, "자연", "nature");
        putSynonyms(koreanNameByKeyword, "포토 스팟", "photo spots");
        putSynonyms(koreanNameByKeyword, "줄 서기 피하기", "queue avoidance");
        putSynonyms(koreanNameByKeyword, "강변 풍경", "river view");
        putSynonyms(koreanNameByKeyword, "궁궐", "royal palace");
        putSynonyms(koreanNameByKeyword, "해산물", "seafood");
        putSynonyms(koreanNameByKeyword, "서울", "seoul");
        putSynonyms(koreanNameByKeyword, "수제화", "shoemaking");
        putSynonyms(koreanNameByKeyword, "사찰 방문", "temple visit");
        putSynonyms(koreanNameByKeyword, "브이로그", "vlog");
        putSynonyms(koreanNameByKeyword, "야경", "night views");
        putSynonyms(koreanNameByKeyword, "커피", "coffee", "hand-drip coffee");
        putSynonyms(koreanNameByKeyword, "스무디", "smoothie");
        putSynonyms(koreanNameByKeyword, "성수동", "seongsu");
        putSynonyms(koreanNameByKeyword, "명동", "myeongdong");
        putSynonyms(koreanNameByKeyword, "홍대", "hongdae");
        putSynonyms(koreanNameByKeyword, "안국", "anguk");
        putSynonyms(koreanNameByKeyword, "북촌", "bukchon");
        putSynonyms(koreanNameByKeyword, "한강", "han river");
        // 음식
        putSynonyms(koreanNameByKeyword, "국수", "noodles");
        putSynonyms(koreanNameByKeyword, "칼국수", "kalguksu");
        putSynonyms(koreanNameByKeyword, "전복죽", "abalone porridge");
        putSynonyms(koreanNameByKeyword, "카늘레 칩", "canele chips");
        putSynonyms(koreanNameByKeyword, "샹티이 크림", "chantilly cream");
        putSynonyms(koreanNameByKeyword, "카레", "curry");
        putSynonyms(koreanNameByKeyword, "닭한마리", "dakhanmari");
        putSynonyms(koreanNameByKeyword, "얼그레이 케이크", "earl grey cake");
        putSynonyms(koreanNameByKeyword, "장어", "eel");
        putSynonyms(koreanNameByKeyword, "삼계탕", "ginseng chicken soup", "samgyetang");
        putSynonyms(koreanNameByKeyword, "한우", "korean beef");
        putSynonyms(koreanNameByKeyword, "부침개", "korean pancake");
        putSynonyms(koreanNameByKeyword, "길거리 음식", "korean street food");
        putSynonyms(koreanNameByKeyword, "막걸리", "makgeolli");
        putSynonyms(koreanNameByKeyword, "판도로", "pandoro");
        putSynonyms(koreanNameByKeyword, "감자전", "potato pancake");
        putSynonyms(koreanNameByKeyword, "스콘", "scone");
        putSynonyms(koreanNameByKeyword, "해산물 뷔페", "seafood buffet");
        putSynonyms(koreanNameByKeyword, "설렁탕", "seolleongtang");
        putSynonyms(koreanNameByKeyword, "시오 버터", "shio butter");
        putSynonyms(koreanNameByKeyword, "시그니처 음료", "signature drinks");
        putSynonyms(koreanNameByKeyword, "간장게장", "soy sauce crab");
        putSynonyms(koreanNameByKeyword, "간장새우장", "soy sauce shrimp");
        putSynonyms(koreanNameByKeyword, "양념게장", "spicy marinated crab");
        putSynonyms(koreanNameByKeyword, "수제비", "sujebi");
        putSynonyms(koreanNameByKeyword, "토스트", "toast");
        putSynonyms(koreanNameByKeyword, "위스키 아이스크림", "whiskey ice cream");
        return Map.copyOf(koreanNameByKeyword);
    }

    private static void putSynonyms(Map<String, String> koreanNameByKeyword, String koreanName, String... keywords) {
        for (String keyword : keywords) {
            koreanNameByKeyword.put(removeWhitespace(keyword.toLowerCase(Locale.ROOT)), koreanName);
        }
    }
}
