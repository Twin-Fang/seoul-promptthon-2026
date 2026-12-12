package kr.twinfang.seoulit.common;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 동네 이름 > 한국어 이름 (관리자 화면 표시용 단일 원본, 저장된 값은 바꾸지 않음)
 * 우선순위 3단계: 분석 때 저장한 한국어 이름 > 낱말 표 > 원래 값 그대로
 */
public final class NeighborhoodKoreanNames {

    // 낱말 표의 한국어 이름 뒤에 붙이는 행정 구역 접미사 (비교용 이름에서 뗌)
    private static final String ADMINISTRATIVE_SUFFIX_PATTERN = "(dong|gu)$";

    // 서울 법정동·행정동 (구별 한 줄씩, "한국어이름 영문표기" 를 | 로 구분, 영문 -dong 은 뗀 표기)
    private static final String SEOUL_DONG_TABLE = """
            # 종로구
            효자동 hyoja|신교동 singyo|궁정동 gungjeong|통의동 tongui|적선동 jeokseon|체부동 chebu|필운동 pilun|내자동 naeja|도렴동 doryeom|당주동 dangju|내수동 naesu|신문로 sinmunno|청진동 cheongjin|서린동 seorin|수송동 susong|중학동 junghak|공평동 gongpyeong|관훈동 gwanhun|견지동 gyeonji|권농동 gwonnong|운니동 unni|경운동 gyeongun|관철동 gwancheol|낙원동 nakwon|재동 jae|계동 gye|원서동 wonseo|훈정동 hunjeong|묘동 myo|봉익동 bongik|돈의동 donui|장사동 jangsa|관수동 gwansu|인의동 inui|예지동 yeji|원남동 wonnam|연지동 yeonji|충신동 chungsin|동숭동 dongsung|혜화동 hyehwa|명륜동 myeongnyun|창신동 changsin|숭인동 sungin|교남동 gyonam|평동 pyeong|송월동 songwol|홍파동 hongpa|교북동 gyobuk|행촌동 haengchon|구기동 gugi|평창동 pyeongchang|부암동 buam|홍지동 hongji|신영동 sinyeong|무악동 muak|가회동 gahoe|이화동 ihwa|누상동 nusang|누하동 nuha|창성동 changseong|사간동 sagan|팔판동 palpan|소격동 sogyeok|화동 hwa|송현동 songhyeon
            # 중구
            회현동 hoehyeon|필동 pil|장충동 jangchung|광희동 gwanghui|신당동 sindang|다산동 dasan|약수동 yaksu|청구동 cheonggu|동화동 donghwa|황학동 hwanghak|중림동 jungnim|남대문로 namdaemunno|태평로 taepyeongno|무교동 mugyo|다동 da|북창동 bukchang|남창동 namchang|충무로 chungmuro|예장동 yejang|주자동 juja|저동 jeo|입정동 ipjeong|산림동 sallim|오장동 ojang|방산동 bangsan|인현동 inhyeon|초동 cho|흥인동 heungin|쌍림동 ssangnim|묵정동 mukjeong|만리동 malli|순화동 sunhwa|의주로 uijuro|봉래동 bongnae|서소문동 seosomun|충정로 chungjeongno
            # 용산구
            후암동 huam|남영동 namyeong|청파동 cheongpa|원효로 wonhyoro|효창동 hyochang|용문동 yongmun|이촌동 ichon|서빙고동 seobinggo|보광동 bogwang|갈월동 galwol|동자동 dongja|문배동 munbae|신창동 sinchang|산천동 sancheon|도원동 dowon|서계동 seogye|신계동 singye
            # 성동구
            왕십리 wangsimni|마장동 majang|사근동 sagun|행당동 haengdang|응봉동 eungbong|금호동 geumho|옥수동 oksu|송정동 songjeong|용답동 yongdap|하왕십리동 hawangsimni|상왕십리동 sangwangsimni|도선동 doseon
            # 광진구
            중곡동 junggok|능동 neung|구의동 guui|자양동 jayang|화양동 hwayang|군자동 gunja|노유동 noyu
            # 동대문구
            용신동 yongsin|제기동 jegi|전농동 jeonnong|답십리동 dapsimni|장안동 jangan|청량리동 cheongnyangni|회기동 hoegi|이문동 imun|신설동 sinseol|용두동 yongdu
            # 중랑구
            면목동 myeonmok|상봉동 sangbong|중화동 junghwa|묵동 muk|망우동 mangu|신내동 sinnae
            # 성북구
            삼선동 samseon|동선동 dongseon|돈암동 donam|안암동 anam|보문동 bomun|정릉동 jeongneung|길음동 gireum|종암동 jongam|석관동 seokgwan|장위동 jangwi|하월곡동 hawolgok|상월곡동 sangwolgok|월곡동 wolgok|동소문동 dongsomun
            # 강북구
            미아동 mia|번동 beon|수유동 suyu|우이동 ui|삼양동 samyang|송중동 songjung|송천동 songcheon|인수동 insu|삼각산동 samgaksan
            # 도봉구
            쌍문동 ssangmun|방학동 banghak|창동 chang
            # 노원구
            월계동 wolgye|공릉동 gongneung|하계동 hagye|중계동 junggye|상계동 sanggye
            # 은평구
            녹번동 nokbeon|불광동 bulgwang|갈현동 galhyeon|구산동 gusan|대조동 daejo|응암동 eungam|역촌동 yeokchon|증산동 jeungsan|수색동 susaek|진관동 jingwan
            # 서대문구
            충현동 chunghyeon|천연동 cheonyeon|북아현동 bugahyeon|연희동 yeonhui|홍은동 hongeun|남가좌동 namgajwa|북가좌동 bukgajwa|영천동 yeongcheon|냉천동 naengcheon|대현동 daehyeon|창천동 changcheon|대신동 daesin|미근동 migeun|봉원동 bongwon|합동 hap|현저동 hyeonjeo|옥천동 okcheon
            # 마포구
            공덕동 gongdeok|도화동 dohwa|용강동 yonggang|대흥동 daeheung|염리동 yeomni|신수동 sinsu|서강동 seogang|성산동 seongsan|상암동 sangam|동교동 donggyo|노고산동 nogosan|창전동 changjeon|하중동 hajung|현석동 hyeonseok|구수동 gusu|당인동 dangin|토정동 tojeong
            # 양천구
            목동 mok|신월동 sinwol|신정동 sinjeong
            # 강서구
            염창동 yeomchang|등촌동 deungchon|화곡동 hwagok|발산동 balsan|공항동 gonghang|방화동 banghwa|개화동 gaehwa|외발산동 oebalsan|내발산동 naebalsan|우장산동 ujangsan
            # 구로구
            신도림동 sindorim|가리봉동 garibong|고척동 gocheok|개봉동 gaebong|오류동 oryu|항동 hang|천왕동 cheonwang|온수동 onsu|수궁동 sugung
            # 금천구
            가산동 gasan|독산동 doksan|시흥동 siheung
            # 영등포구
            당산동 dangsan|도림동 dorim|양평동 yangpyeong|신길동 singil|대림동 daerim
            # 동작구
            상도동 sangdo|흑석동 heukseok|사당동 sadang|대방동 daebang|신대방동 sindaebang|본동 bon
            # 관악구
            보라매동 boramae|청림동 cheongnim|행운동 haengun|낙성대동 nakseongdae|중앙동 jungang|인헌동 inheon|남현동 namhyeon|서원동 seowon|신원동 sinwon|서림동 seorim|신림동 sillim|난향동 nanhyang|조원동 jowon|대학동 daehak|은천동 euncheon|성현동 seonghyeon|청룡동 cheongnyong|난곡동 nangok|미성동 miseong
            # 서초구
            잠원동 jamwon|방배동 bangbae|양재동 yangjae|내곡동 naegok|우면동 umyeon|염곡동 yeomgok|원지동 wonji
            # 강남구
            역삼동 yeoksam|개포동 gaepo|대치동 daechi|논현동 nonhyeon|세곡동 segok|자곡동 jagok|율현동 yulhyeon|일원동 irwon|수서동 suseo|도곡동 dogok|선릉 seolleung
            # 송파구
            풍납동 pungnap|거여동 geoyeo|마천동 macheon|방이동 bangi|오금동 ogeum|삼전동 samjeon|가락동 garak|문정동 munjeong|장지동 jangji|위례동 wirye|신천동 sincheon|오륜동 oryun
            # 강동구
            강일동 gangil|상일동 sangil|명일동 myeongil|고덕동 godeok|암사동 amsa|천호동 cheonho|성내동 seongnae|길동 gil|둔촌동 dunchon
            """;

    // 번호 붙은 행정동 비교용 이름: 이름 + 숫자 + dong
    private static final Pattern NUMBERED_DONG_PATTERN = Pattern.compile("^([a-z]+)(\\d+)dong$");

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
        if (koreanName == null) {
            koreanName = toNumberedDongName(key);
        }
        return koreanName == null ? trimmedName : koreanName;
    }

    // "Dunchon 1-dong" > 둔촌1동 (이름 뒤 숫자 + dong, 표에 있는 이름만)
    private static String toNumberedDongName(String key) {
        Matcher matcher = NUMBERED_DONG_PATTERN.matcher(key);
        if (!matcher.matches()) {
            return null;
        }
        String baseKoreanName = KOREAN_NAME_BY_KEY.get(matcher.group(1));
        if (baseKoreanName == null || baseKoreanName.endsWith("구")) {
            return null;
        }
        String baseWithoutDong = baseKoreanName.endsWith("동")
                ? baseKoreanName.substring(0, baseKoreanName.length() - 1)
                : baseKoreanName;
        return baseWithoutDong + matcher.group(2) + "동";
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
        putSeoulDongTable(koreanNameByKey);
        return Map.copyOf(koreanNameByKey);
    }

    // 동 표 > 낱말 표 (이미 있는 키는 그대로 두고, 같은 영문 표기에 다른 한국어가 겹치면 시작 때 실패)
    private static void putSeoulDongTable(Map<String, String> koreanNameByKey) {
        Map<String, String> dongNameByKey = new HashMap<>();
        for (String line : SEOUL_DONG_TABLE.split("\\R")) {
            if (line.isBlank() || line.startsWith("#")) {
                continue;
            }
            for (String entry : line.split("\\|")) {
                String[] koreanAndRoman = entry.strip().split("\\s+");
                String key = toKey(koreanAndRoman[1]);
                String previous = dongNameByKey.put(key, koreanAndRoman[0]);
                if (previous != null && !previous.equals(koreanAndRoman[0])) {
                    throw new IllegalStateException("[neighborhood names] ambiguous romanization : " + key);
                }
            }
        }
        dongNameByKey.forEach(koreanNameByKey::putIfAbsent);
    }

    private static void put(Map<String, String> koreanNameByKey, String koreanName, String... keys) {
        for (String key : keys) {
            koreanNameByKey.put(key, koreanName);
        }
    }
}
