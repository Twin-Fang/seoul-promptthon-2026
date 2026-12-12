package kr.twinfang.seoulit.officialinfo;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.function.Function;
import kr.twinfang.seoulit.placelanguage.NameWithOriginal;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 재단 정보를 화면 언어로 맞춤: 화면 언어 글이면 그대로, 아니면 원문(재단 한국어 > 재단 영어) 묶음 번역
 * 번역에 실패한 칸은 원문 유지, 사진·좌표·URL 같은 구조화 값은 그대로
 */
@Component
@RequiredArgsConstructor
public class OfficialInfoLocalizer {

    // 번역할 글 칸 (칸 이름 > 값을 읽고 바꾸는 방법)
    private static final List<TextField> TEXT_FIELDS = List.of(
            new TextField("title", OfficialInfoResponse.Info::title),
            new TextField("summary", OfficialInfoResponse.Info::summary),
            new TextField("description", OfficialInfoResponse.Info::description),
            new TextField("hours", OfficialInfoResponse.Info::hours),
            new TextField("closedDays", OfficialInfoResponse.Info::closedDays),
            new TextField("usageFee", OfficialInfoResponse.Info::usageFee),
            new TextField("address", OfficialInfoResponse.Info::address),
            new TextField("subwayInfo", OfficialInfoResponse.Info::subwayInfo),
            new TextField("categoryPath", OfficialInfoResponse.Info::categoryPath),
            new TextField("businessDays", OfficialInfoResponse.Info::businessDays));

    private final PlaceTextTranslator placeTextTranslator;

    /**
     * 요청 언어판 > 화면 언어판: 화면 언어와 같으면 그대로, 아니면 번역 (koreanInfo는 번역 원문 우선 후보, 없으면 null)
     */
    OfficialInfoResponse.Info localize(
            String contentId, String language, OfficialInfoResponse.Info requestedInfo,
            OfficialInfoResponse.Info koreanInfo) {
        if (language.equals(requestedInfo.language())) {
            return requestedInfo;
        }
        // 번역 원문: 재단 한국어 > 재단 영어(요청 언어판)
        OfficialInfoResponse.Info sourceInfo = koreanInfo != null ? koreanInfo : requestedInfo;
        Map<String, String> sourceTextByField = new LinkedHashMap<>();
        for (TextField textField : TEXT_FIELDS) {
            String text = textField.read().apply(sourceInfo);
            if (text != null && !text.isBlank()) {
                sourceTextByField.put(textField.name(), text);
            }
        }
        Map<String, String> translatedTextByField =
                placeTextTranslator.translate(contentId, language, sourceTextByField);
        if (translatedTextByField.isEmpty()) {
            return requestedInfo;
        }
        return applyTranslations(requestedInfo, sourceInfo, translatedTextByField, language);
    }

    // 번역한 칸은 번역문, 나머지는 원문 (이름은 "번역 (한국어 이름)")
    private static OfficialInfoResponse.Info applyTranslations(
            OfficialInfoResponse.Info requestedInfo, OfficialInfoResponse.Info sourceInfo,
            Map<String, String> translatedTextByField, String language) {
        BiFunction<String, String, String> pick = (fieldName, original) ->
                translatedTextByField.getOrDefault(fieldName, original);
        String translatedTitle = translatedTextByField.get("title");
        String title = translatedTitle == null
                ? requestedInfo.title()
                : NameWithOriginal.format(translatedTitle, findKoreanTitle(sourceInfo, requestedInfo), language);
        return new OfficialInfoResponse.Info(
                language, title,
                pick.apply("summary", sourceInfo.summary()),
                pick.apply("hours", sourceInfo.hours()),
                pick.apply("closedDays", sourceInfo.closedDays()),
                pick.apply("usageFee", sourceInfo.usageFee()),
                pick.apply("address", sourceInfo.address()),
                requestedInfo.phone() != null ? requestedInfo.phone() : sourceInfo.phone(),
                requestedInfo.homepage() != null ? requestedInfo.homepage() : sourceInfo.homepage(),
                requestedInfo.officialPageUrl() != null ? requestedInfo.officialPageUrl() : sourceInfo.officialPageUrl(),
                pick.apply("subwayInfo", sourceInfo.subwayInfo()),
                requestedInfo.images(),
                pick.apply("description", sourceInfo.description()),
                pick.apply("categoryPath", sourceInfo.categoryPath()),
                pick.apply("businessDays", sourceInfo.businessDays()),
                // 태그는 번역하지 않음 (다른 언어 태그를 섞어 보이지 않게 비움)
                List.of(),
                true,
                requestedInfo.raw());
    }

    // 한국어 원래 이름: 원문이 한국어판일 때만
    private static String findKoreanTitle(OfficialInfoResponse.Info sourceInfo, OfficialInfoResponse.Info requestedInfo) {
        return VisitSeoulLanguages.KOREAN.equals(sourceInfo.language()) ? sourceInfo.title() : null;
    }

    private record TextField(String name, Function<OfficialInfoResponse.Info, String> read) {
    }
}
