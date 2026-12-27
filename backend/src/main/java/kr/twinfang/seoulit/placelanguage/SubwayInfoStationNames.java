package kr.twinfang.seoulit.placelanguage;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 지하철 안내(여러 줄)의 역 이름 처리: 한글 역 이름 추출, 번역한 역 이름으로 교체
 * 줄 형식 "역 이름 (노선, 노선) 거리" (예: "서울숲 (분당선) 264m", "수유(강북구청) 146 m")
 */
public final class SubwayInfoStationNames {

    // 줄 끝 거리 (예: " 264m", " 1.2km")
    private static final Pattern TRAILING_DISTANCE_PATTERN = Pattern.compile("\\s*[\\d.,]+\\s*(?:km|m)\\s*$", Pattern.CASE_INSENSITIVE);
    // 줄 끝 노선 괄호: 안의 항목이 모두 노선 이름(한국어·번역된 이름)이어야 노선 괄호 ("(강북구청)"은 역 이름의 일부)
    private static final Pattern TRAILING_BRACKET_PATTERN = Pattern.compile("\\s*\\(([^()]*)\\)\\s*$");
    private static final Pattern LINE_NAME_PATTERN = Pattern.compile(
            "[1-9]호선|.*선|공항철도|.*경전철|.*골드라인|.*(?:Line|Linie|Ligne|Línea|Линия|AREX|LRT|Goldline|線|线).*");
    private static final Pattern LEADING_LINE_PATTERN = Pattern.compile("^지하철\\s*[1-9]호선\\s*");
    private static final String LINE_DELIMITER = ",";

    private SubwayInfoStationNames() {
    }

    /**
     * 지하철 안내 > 한글이 있는 역 이름 목록 (중복 제외, 줄 순서)
     */
    public static List<String> findKoreanStationNames(String subwayInfo) {
        List<String> stationNames = new ArrayList<>();
        if (subwayInfo == null) {
            return stationNames;
        }
        for (String line : subwayInfo.split("\n")) {
            String stationName = findStationName(line);
            if (ScreenLanguageText.containsHangul(stationName) && !stationNames.contains(stationName)) {
                stationNames.add(stationName);
            }
        }
        return stationNames;
    }

    /**
     * 지하철 안내 > 역 이름만 번역한 이름으로 바꾼 안내 (번역 없는 역·노선 괄호·거리는 그대로)
     */
    public static String replaceStationNames(String subwayInfo, Map<String, String> translatedNameByKoreanName) {
        if (subwayInfo == null || translatedNameByKoreanName.isEmpty()) {
            return subwayInfo;
        }
        List<String> lines = new ArrayList<>();
        for (String line : subwayInfo.split("\n", -1)) {
            String stationName = findStationName(line);
            String translatedName = translatedNameByKoreanName.get(stationName);
            int nameStartIndex = line.indexOf(stationName);
            lines.add(translatedName == null || stationName.isEmpty() || nameStartIndex < 0
                    ? line
                    : line.substring(0, nameStartIndex) + translatedName + line.substring(nameStartIndex + stationName.length()));
        }
        return String.join("\n", lines);
    }

    // 줄 > 역 이름 (앞 "지하철 N호선", 끝 거리, 끝 노선 괄호를 뺀 나머지)
    private static String findStationName(String line) {
        String stationName = LEADING_LINE_PATTERN.matcher(line.strip()).replaceFirst("");
        stationName = TRAILING_DISTANCE_PATTERN.matcher(stationName).replaceFirst("");
        Matcher bracketMatcher = TRAILING_BRACKET_PATTERN.matcher(stationName);
        if (bracketMatcher.find() && isLineNameList(bracketMatcher.group(1))) {
            stationName = stationName.substring(0, bracketMatcher.start());
        }
        return stationName.strip();
    }

    private static boolean isLineNameList(String bracketText) {
        return Arrays.stream(bracketText.split(LINE_DELIMITER))
                .map(String::strip)
                .allMatch(item -> LINE_NAME_PATTERN.matcher(item).matches());
    }
}
