package kr.twinfang.seoulit.placelanguage;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class SubwayInfoStationNamesTest {

    // 노선 괄호와 거리를 뺀 역 이름만, 역 이름 안 괄호는 유지
    @Test
    void findsKoreanStationNamesWithoutLineBracketAndDistance() {
        String subwayInfo = "수유(강북구청) 146 m\n서울숲 (분당선) 264m\n뚝섬 (2호선, 경의중앙선) 671m\n화계 (Ui-Sinseol Line) 700m";

        assertThat(SubwayInfoStationNames.findKoreanStationNames(subwayInfo))
                .containsExactly("수유(강북구청)", "서울숲", "뚝섬", "화계");
    }

    @Test
    void ignoresAlreadyTranslatedStationNames() {
        assertThat(SubwayInfoStationNames.findKoreanStationNames("Seoul Forest (Bundang Line) 264m")).isEmpty();
        assertThat(SubwayInfoStationNames.findKoreanStationNames(null)).isEmpty();
    }

    // 번역한 역 이름만 바꾸고 노선 괄호·거리는 그대로, 번역이 없는 역은 원문
    @Test
    void replacesOnlyStationNames() {
        String subwayInfo = "서울숲 (Bundang Line) 264m\n수유(강북구청) 146 m\n뚝섬 671m";

        String replaced = SubwayInfoStationNames.replaceStationNames(
                subwayInfo, Map.of("서울숲", "Seoul Forest", "수유(강북구청)", "Suyu (Gangbuk-gu Office)"));

        assertThat(replaced).isEqualTo(
                "Seoul Forest (Bundang Line) 264m\nSuyu (Gangbuk-gu Office) 146 m\n뚝섬 671m");
    }

    @Test
    void keepsTextWhenNothingIsTranslated() {
        assertThat(SubwayInfoStationNames.replaceStationNames("서울숲 264m", Map.of())).isEqualTo("서울숲 264m");
    }
}
