package kr.twinfang.seoulit.seoulcard;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 서울 소식 카드로 보여줄 이름: `seoulit.seoul-cards.*` (행사, 가볼 만한 곳 / 목록 순서가 카드 순서)
 * 이름은 데이터 서버 검색어이자 카드 제목, 영어 화면은 nameEn (비면 name)
 */
@ConfigurationProperties(prefix = "seoulit.seoul-cards")
public record SeoulCardProperties(List<CardName> events, List<CardName> attractions) {

    public SeoulCardProperties {
        events = withoutBlankNames(events);
        attractions = withoutBlankNames(attractions);
    }

    // 이름이 빈 항목은 뺌 (빈 이름은 검색 결과를 아무거나 맞는 것으로 만듦)
    private static List<CardName> withoutBlankNames(List<CardName> cardNames) {
        return cardNames == null
                ? List.of()
                : cardNames.stream().filter(cardName -> !cardName.name().isBlank()).toList();
    }

    public record CardName(String name, String nameEn) {

        public CardName {
            name = name == null ? "" : name.strip();
            nameEn = nameEn == null || nameEn.isBlank() ? name : nameEn.strip();
        }
    }
}
